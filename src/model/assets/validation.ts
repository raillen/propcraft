import {
  ARTISTIC_STYLES,
  type ArtisticStyleId,
  type AssetLod,
  type AssetRecipe,
  type Diagnostic,
  type ParameterRecord,
  type ParameterValue,
  type SurfaceFinish,
} from './contract';
import {
  ASSET_CONDITIONS,
  findAssetConditionDescriptor,
  isValidAssetConditionId,
  type AssetConditionId,
} from '../conditions/contract';
import { listArchetypesForFamily } from '../design-styles/archetypes';
import { findSharedComponentDescriptor } from '../design-styles/components-catalog';
import type {
  ComponentInstanceDescriptor,
  DesignStyleId,
  MaterialSlotOverride,
} from '../design-styles/contract';
import {
  evaluateDesignCompatibility,
  getDesignStyleDescriptor,
  isValidDesignStyleId,
  resolveDefaultComponentInstances,
  resolveDefaultComponentParameters,
  resolveDefaultDesignParameters,
} from '../design-styles/registry';
import type { ParameterDefinition } from './parameter-schema';
import { migrateRecipePayloadToV2 } from './recipe-migrations';
import { validateSeed } from './seed';

export interface ValidationResult<TParameters extends ParameterRecord = ParameterRecord> {
  readonly isValid: boolean;
  readonly diagnostics: readonly Diagnostic[];
  readonly normalizedRecipe: AssetRecipe<TParameters> | null;
}

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;
const VALID_FINISHES: ReadonlySet<string> = new Set(['matte', 'satin', 'gloss', 'raw']);

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isValidLod(value: unknown): value is AssetLod {
  return value === 0 || value === 1 || value === 2;
}

export function isValidStyleId(value: unknown): value is ArtisticStyleId {
  return typeof value === 'string' && ARTISTIC_STYLES.some((style) => style.id === value);
}

export function validateParameterValue(
  definition: ParameterDefinition,
  rawValue: unknown,
  path: string,
): Diagnostic | null {
  switch (definition.type) {
    case 'float':
    case 'int': {
      const unitSuffix = definition.unit ? ` ${definition.unit}` : '';
      if (typeof rawValue !== 'number' || !Number.isFinite(rawValue)) {
        return {
          code: 'PARAM_INVALID_NUMBER',
          severity: 'error',
          path,
          message: `O campo "${definition.label}" precisa receber um número válido.`,
          hint: `Informe um valor entre ${definition.min}${unitSuffix} e ${definition.max}${unitSuffix}.`,
        };
      }
      if (definition.type === 'int' && !Number.isInteger(rawValue)) {
        return {
          code: 'PARAM_EXPECTED_INTEGER',
          severity: 'error',
          path,
          message: `O campo "${definition.label}" aceita apenas números inteiros (sem casas decimais).`,
          hint: `Escolha um número inteiro entre ${definition.min}${unitSuffix} e ${definition.max}${unitSuffix}.`,
        };
      }
      if (rawValue < definition.min - 1e-9 || rawValue > definition.max + 1e-9) {
        return {
          code: 'PARAM_OUT_OF_RANGE',
          severity: 'error',
          path,
          message: `O valor informado em "${definition.label}" (${rawValue}${unitSuffix}) está fora do limite permitido (${definition.min} a ${definition.max}${unitSuffix}).`,
          hint: `Ajuste "${definition.label}" para um valor dentro de ${definition.min}–${definition.max}${unitSuffix}.`,
        };
      }
      return null;
    }
    case 'bool': {
      if (typeof rawValue !== 'boolean') {
        return {
          code: 'PARAM_INVALID_BOOLEAN',
          severity: 'error',
          path,
          message: `O campo "${definition.label}" aceita apenas ligado ou desligado.`,
          hint: 'Use a chave liga/desliga para alternar essa opção.',
        };
      }
      return null;
    }
    case 'enum':
    case 'material': {
      if (typeof rawValue !== 'string') {
        return {
          code: 'PARAM_INVALID_CHOICE_TYPE',
          severity: 'error',
          path,
          message: `O campo "${definition.label}" precisa selecionar uma das opções disponíveis.`,
          hint: 'Escolha uma opção válida na lista suspensa.',
        };
      }
      const allowed = definition.choices.some((choice) => choice.value === rawValue);
      if (!allowed) {
        const optionLabels = definition.choices.map((c) => c.label).slice(0, 4).join(', ');
        return {
          code: 'PARAM_INVALID_CHOICE',
          severity: 'error',
          path,
          message: `A opção "${rawValue}" não existe para o campo "${definition.label}".`,
          hint: `Selecione uma das opções válidas (ex.: ${optionLabels}).`,
        };
      }
      return null;
    }
    case 'color': {
      if (typeof rawValue !== 'string' || !HEX_COLOR_PATTERN.test(rawValue)) {
        return {
          code: 'PARAM_INVALID_COLOR',
          severity: 'error',
          path,
          message: `A cor informada em "${definition.label}" não está no formato hexadecimal válido.`,
          hint: 'Use uma cor hexadecimal de 6 dígitos (ex.: #c9a273) ou clique em uma amostra da paleta.',
        };
      }
      return null;
    }
  }
}

function validateMaterialOverrides(
  rawOverrides: unknown,
  diagnostics: Diagnostic[],
): Readonly<Record<string, MaterialSlotOverride>> {
  if (rawOverrides === undefined) return {};
  if (!isPlainObject(rawOverrides)) {
    diagnostics.push({
      code: 'RECIPE_INVALID_MATERIAL_OVERRIDES',
      severity: 'error',
      path: 'materialOverrides',
      message: 'O bloco "materialOverrides" precisa ser um mapa de slots de material.',
      hint: 'Forneça um objeto mapeando o nome do slot (ex.: "body") para overrides de cor, rugosidade ou desgaste.',
    });
    return {};
  }

  const normalized: Record<string, MaterialSlotOverride> = {};
  for (const [slotId, rawSlot] of Object.entries(rawOverrides)) {
    if (!isPlainObject(rawSlot)) {
      diagnostics.push({
        code: 'RECIPE_INVALID_MATERIAL_SLOT_OVERRIDE',
        severity: 'error',
        path: `materialOverrides.${slotId}`,
        message: `O override do slot de material "${slotId}" precisa ser um objeto.`,
        hint: 'Informe propriedades como baseColor, roughness, metalness, wear, rust ou finish.',
      });
      continue;
    }

    const entry: {
      baseColor?: string;
      roughness?: number;
      metalness?: number;
      wear?: number;
      rust?: number;
      finish?: SurfaceFinish;
    } = {};

    if (rawSlot['baseColor'] !== undefined) {
      if (typeof rawSlot['baseColor'] !== 'string' || !HEX_COLOR_PATTERN.test(rawSlot['baseColor'])) {
        diagnostics.push({
          code: 'MATERIAL_OVERRIDE_INVALID_COLOR',
          severity: 'error',
          path: `materialOverrides.${slotId}.baseColor`,
          message: `A cor do slot "${slotId}" não está no formato hexadecimal válido.`,
          hint: 'Use uma cor hexadecimal de 6 dígitos (ex.: #d94b28).',
        });
      } else {
        entry.baseColor = rawSlot['baseColor'];
      }
    }

    for (const numericField of ['roughness', 'metalness', 'wear', 'rust'] as const) {
      const val = rawSlot[numericField];
      if (val !== undefined) {
        if (typeof val !== 'number' || !Number.isFinite(val) || val < 0 || val > 1) {
          diagnostics.push({
            code: 'MATERIAL_OVERRIDE_INVALID_UNIT_FLOAT',
            severity: 'error',
            path: `materialOverrides.${slotId}.${numericField}`,
            message: `O valor "${numericField}" do slot "${slotId}" precisa estar entre 0 e 1.`,
            hint: `Ajuste ${numericField} para um número entre 0.0 e 1.0.`,
          });
        } else {
          entry[numericField] = val;
        }
      }
    }

    if (rawSlot['finish'] !== undefined) {
      if (typeof rawSlot['finish'] !== 'string' || !VALID_FINISHES.has(rawSlot['finish'])) {
        diagnostics.push({
          code: 'MATERIAL_OVERRIDE_INVALID_FINISH',
          severity: 'error',
          path: `materialOverrides.${slotId}.finish`,
          message: `O acabamento "${String(rawSlot['finish'])}" não é válido para o slot "${slotId}".`,
          hint: 'Use matte, satin, gloss ou raw.',
        });
      } else {
        entry.finish = rawSlot['finish'] as SurfaceFinish;
      }
    }

    if (Object.keys(entry).length > 0) {
      normalized[slotId] = entry;
    }
  }

  return normalized;
}

export function validateRecipeEnvelope(
  rawRecipe: unknown,
  expectedSchemaVersion: number,
  expectedGeneratorId: string,
  expectedGeneratorVersion: number,
  schema: readonly ParameterDefinition[],
  semanticValidator: (parameters: ParameterRecord) => readonly Diagnostic[],
): ValidationResult {
  const migration = migrateRecipePayloadToV2(rawRecipe);
  if (!migration.ok || !migration.migratedPayload) {
    return {
      isValid: false,
      diagnostics: migration.diagnostics,
      normalizedRecipe: null,
    };
  }

  const diagnostics: Diagnostic[] = [...migration.diagnostics];
  const candidateRecipe = migration.migratedPayload;

  const schemaVersion = candidateRecipe['schemaVersion'];
  if (schemaVersion !== expectedSchemaVersion) {
    diagnostics.push({
      code: 'RECIPE_UNSUPPORTED_SCHEMA_VERSION',
      severity: 'error',
      path: 'schemaVersion',
      message: `A versão do esquema da receita ("${String(schemaVersion)}") não é compatível com esta versão do estúdio.`,
      hint: `Esta versão aceita receitas com schemaVersion = ${expectedSchemaVersion} (ou V1 migrada automaticamente).`,
    });
  }

  const generatorId = candidateRecipe['generatorId'];
  if (generatorId !== expectedGeneratorId) {
    diagnostics.push({
      code: 'RECIPE_GENERATOR_MISMATCH',
      severity: 'error',
      path: 'generatorId',
      message: `A receita pertence à família "${String(generatorId)}", mas o gerador selecionado espera "${expectedGeneratorId}".`,
      hint: 'Use a importação de receita ou selecione a família correspondente antes de aplicar.',
    });
  }

  const generatorVersion = candidateRecipe['generatorVersion'];
  if (generatorVersion !== expectedGeneratorVersion) {
    diagnostics.push({
      code: 'RECIPE_GENERATOR_VERSION_MISMATCH',
      severity: 'error',
      path: 'generatorVersion',
      message: `A versão do gerador na receita ("${String(generatorVersion)}") não corresponde à versão esperada (${expectedGeneratorVersion}).`,
      hint: 'Atualize o campo generatorVersion ou exporte uma nova receita a partir do modelo atual.',
    });
  }

  const seedError = validateSeed(candidateRecipe['seed'], 'seed');
  if (seedError) {
    diagnostics.push(seedError);
  }

  // 1. Validate ArtisticStyle (pure visual representation)
  const artisticStyleRaw = candidateRecipe['artisticStyle'];
  if (!isValidStyleId(artisticStyleRaw)) {
    diagnostics.push({
      code: 'RECIPE_INVALID_STYLE',
      severity: 'error',
      path: 'artisticStyle',
      message: `A representação artística "${String(artisticStyleRaw)}" não existe no catálogo do PropCraft.`,
      hint: 'Selecione uma representação disponível: PBR Estúdio, Estilizado HQ, Cartoon Cozy ou Retrô PS1.',
    });
  } else {
    const styleDescriptor = ARTISTIC_STYLES.find((entry) => entry.id === artisticStyleRaw);
    if (styleDescriptor && !styleDescriptor.isImplemented) {
      diagnostics.push({
        code: 'RECIPE_UNIMPLEMENTED_STYLE',
        severity: 'error',
        path: 'artisticStyle',
        message: `A representação artística "${styleDescriptor.label}" ainda está planejada e não foi ativada nesta versão.`,
        hint: 'Escolha uma das representações implementadas: PBR Estúdio, Estilizado HQ, Cartoon Cozy ou Retrô PS1.',
      });
    }
  }

  // 2. Validate DesignStyle (identity / language)
  const designStyleRaw = candidateRecipe['designStyle'];
  let validDesignStyle: DesignStyleId = 'neutral';
  if (!isValidDesignStyleId(designStyleRaw)) {
    diagnostics.push({
      code: 'RECIPE_INVALID_DESIGN_STYLE',
      severity: 'error',
      path: 'designStyle',
      message: `O estilo de design "${String(designStyleRaw)}" não existe no catálogo do PropCraft.`,
      hint: 'Use um design implementado (neutral, atompunk ou steampunk) ou consulte design.list.',
    });
  } else {
    validDesignStyle = designStyleRaw;
    const compat = evaluateDesignCompatibility(expectedGeneratorId, designStyleRaw);
    if (!compat.isGeneratable) {
      diagnostics.push({
        code: 'RECIPE_UNIMPLEMENTED_DESIGN_STYLE',
        severity: 'error',
        path: 'designStyle',
        message: compat.reason,
        hint: `Escolha um design implementado para esta família: ${compat.suggestedAlternativeDesigns.join(', ')}.`,
      });
    }
  }

  // 3. Validate StructuralArchetype
  const archetypeRaw = candidateRecipe['structuralArchetype'];
  const allowedArchetypes = listArchetypesForFamily(expectedGeneratorId, validDesignStyle);
  let validArchetype = allowedArchetypes[0]?.id ?? 'default';
  if (typeof archetypeRaw !== 'string' || archetypeRaw.trim().length === 0) {
    diagnostics.push({
      code: 'RECIPE_INVALID_ARCHETYPE',
      severity: 'error',
      path: 'structuralArchetype',
      message: 'A receita precisa informar um arquétipo estrutural válido.',
      hint: `Arquétipos compatíveis: ${allowedArchetypes.map((a) => a.id).join(', ')}.`,
    });
  } else if (
    allowedArchetypes.length > 0 &&
    !allowedArchetypes.some((entry) => entry.id === archetypeRaw)
  ) {
    diagnostics.push({
      code: 'RECIPE_INCOMPATIBLE_ARCHETYPE',
      severity: 'error',
      path: 'structuralArchetype',
      relatedPaths: ['designStyle'],
      message: `O arquétipo estrutural "${archetypeRaw}" não é compatível com "${expectedGeneratorId}" no design "${validDesignStyle}".`,
      hint: `Escolha um arquétipo compatível: ${allowedArchetypes.map((a) => a.id).join(', ')}.`,
    });
  } else {
    validArchetype = archetypeRaw;
  }

  // 4. Validate Condition
  const conditionRaw = candidateRecipe['condition'];
  let validCondition: AssetConditionId = 'factory-new';
  if (!isValidAssetConditionId(conditionRaw)) {
    diagnostics.push({
      code: 'RECIPE_INVALID_CONDITION',
      severity: 'error',
      path: 'condition',
      message: `O estado de conservação "${String(conditionRaw)}" não existe no catálogo.`,
      hint: `Use um estado implementado: ${ASSET_CONDITIONS.filter((c) => c.isImplemented).map((c) => c.id).join(', ')}.`,
    });
  } else {
    const condDesc = findAssetConditionDescriptor(conditionRaw);
    if (!condDesc?.isImplemented) {
      diagnostics.push({
        code: 'RECIPE_UNIMPLEMENTED_CONDITION',
        severity: 'error',
        path: 'condition',
        message: `O estado de conservação "${condDesc?.label ?? conditionRaw}" ainda está planejado.`,
        hint: `Use um estado implementado: ${ASSET_CONDITIONS.filter((c) => c.isImplemented).map((c) => c.id).join(', ')}.`,
      });
    } else {
      validCondition = conditionRaw;
    }
  }

  const lodRaw = candidateRecipe['lod'];
  if (!isValidLod(lodRaw)) {
    diagnostics.push({
      code: 'RECIPE_INVALID_LOD',
      severity: 'error',
      path: 'lod',
      message: 'O nível de detalhe (LOD) precisa ser 0 (alto), 1 (médio) ou 2 (baixo).',
      hint: 'Defina o campo lod como 0, 1 ou 2.',
    });
  }

  // 5. Validate designParameters
  const designDescriptor = getDesignStyleDescriptor(validDesignStyle);
  const normalizedDesignParams: Record<string, ParameterValue> = {
    ...resolveDefaultDesignParameters(validDesignStyle),
  };
  const rawDesignParams = candidateRecipe['designParameters'];
  if (rawDesignParams !== undefined) {
    if (!isPlainObject(rawDesignParams)) {
      diagnostics.push({
        code: 'RECIPE_INVALID_DESIGN_PARAMETERS',
        severity: 'error',
        path: 'designParameters',
        message: 'O bloco "designParameters" precisa ser um objeto JSON.',
        hint: 'Informe os parâmetros específicos do estilo de design como chave/valor.',
      });
    } else if (designDescriptor.compositionSelector) {
      const selector = designDescriptor.compositionSelector;
      const provided = rawDesignParams[selector.key];
      if (provided !== undefined) {
        if (typeof provided !== 'string' || !selector.choices.some((c) => c.value === provided)) {
          diagnostics.push({
            code: 'DESIGN_PARAM_INVALID_CHOICE',
            severity: 'error',
            path: `designParameters.${selector.key}`,
            message: `A opção "${String(provided)}" não é válida para "${selector.label}".`,
            hint: `Escolha entre: ${selector.choices.map((c) => c.value).join(', ')}.`,
          });
        } else {
          normalizedDesignParams[selector.key] = provided;
        }
      }
    }
  }

  // 6. Validate componentInstances & componentParameters
  const rawComponents = candidateRecipe['componentInstances'];
  const normalizedComponentInstances: ComponentInstanceDescriptor[] = [];
  if (rawComponents === undefined) {
    normalizedComponentInstances.push(
      ...resolveDefaultComponentInstances(validDesignStyle, expectedGeneratorId),
    );
  } else if (!Array.isArray(rawComponents)) {
    diagnostics.push({
      code: 'RECIPE_INVALID_COMPONENTS',
      severity: 'error',
      path: 'componentInstances',
      message: 'A lista "componentInstances" está mal formatada.',
      hint: 'Forneça uma lista de descritores de componentes ativos.',
    });
  } else {
    const seenIds = new Set<string>();
    for (let index = 0; index < rawComponents.length; index += 1) {
      const item = rawComponents[index];
      if (!isPlainObject(item)) {
        diagnostics.push({
          code: 'COMPONENT_INVALID_ENTRY',
          severity: 'error',
          path: `componentInstances[${index}]`,
          message: 'Cada entrada em "componentInstances" precisa ser um objeto válido.',
          hint: 'Informe id, type, version, attachmentId e enabled.',
        });
        continue;
      }
      const id = item['id'];
      const type = item['type'];
      const version = item['version'];
      const attachmentId = item['attachmentId'];
      const enabled = item['enabled'];
      const isRequired = item['isRequired'];

      if (typeof id !== 'string' || id.trim().length === 0) {
        diagnostics.push({
          code: 'COMPONENT_MISSING_ID',
          severity: 'error',
          path: `componentInstances[${index}].id`,
          message: 'O componente precisa ter um identificador "id" não vazio.',
          hint: 'Defina um identificador único para a instância do componente.',
        });
        continue;
      }
      if (seenIds.has(id)) {
        diagnostics.push({
          code: 'COMPONENT_DUPLICATE_ID',
          severity: 'error',
          path: `componentInstances[${index}].id`,
          message: `O identificador de componente "${id}" está duplicado na receita.`,
          hint: 'Cada instância de componente deve possuir um "id" exclusivo.',
        });
        continue;
      }
      seenIds.add(id);

      const compDesc = typeof type === 'string' ? findSharedComponentDescriptor(type) : undefined;
      if (!compDesc || !compDesc.isImplemented) {
        diagnostics.push({
          code: 'COMPONENT_UNKNOWN_TYPE',
          severity: 'error',
          path: `componentInstances[${index}].type`,
          message: `O tipo de componente "${String(type)}" não existe ou ainda não foi implementado.`,
          hint: 'Use um componente registrado no catálogo (consulte component.list).',
        });
        continue;
      }

      if (typeof enabled !== 'boolean') {
        diagnostics.push({
          code: 'COMPONENT_INVALID_ENABLED',
          severity: 'error',
          path: `componentInstances[${index}].enabled`,
          message: `O estado "enabled" do componente "${id}" deve ser verdadeiro ou falso.`,
          hint: 'Defina enabled como true ou false.',
        });
        continue;
      }

      if (isRequired === true && !enabled) {
        diagnostics.push({
          code: 'COMPONENT_REQUIRED_DISABLED',
          severity: 'error',
          path: `componentInstances[${index}].enabled`,
          message: `O componente obrigatório "${id}" não pode ser desativado.`,
          hint: 'Mantenha enabled = true ou troque o estilo de design/arquétipo.',
        });
        continue;
      }

      normalizedComponentInstances.push({
        id,
        type: compDesc.type,
        version: typeof version === 'number' && Number.isInteger(version) ? version : compDesc.version,
        attachmentId: typeof attachmentId === 'string' && attachmentId.length > 0 ? attachmentId : 'body',
        enabled,
        ...(isRequired === true ? { isRequired: true } : {}),
      });
    }
  }

  const defaultCompParams = resolveDefaultComponentParameters(validDesignStyle, expectedGeneratorId);
  const rawCompParams = candidateRecipe['componentParameters'];
  const normalizedComponentParameters: Record<string, ParameterRecord> = {};

  if (rawCompParams !== undefined && !isPlainObject(rawCompParams)) {
    diagnostics.push({
      code: 'RECIPE_INVALID_COMPONENT_PARAMETERS',
      severity: 'error',
      path: 'componentParameters',
      message: 'O bloco "componentParameters" precisa ser um objeto mapeando cada componente aos seus parâmetros.',
      hint: 'Forneça um objeto indexado pelo id do componente.',
    });
  } else {
    const rawCompParamsMap = isPlainObject(rawCompParams) ? rawCompParams : {};
    for (const instance of normalizedComponentInstances) {
      const compDesc = findSharedComponentDescriptor(instance.type);
      if (!compDesc) continue;
      const providedBlock = isPlainObject(rawCompParamsMap[instance.id])
        ? (rawCompParamsMap[instance.id] as Record<string, unknown>)
        : {};
      const defaultBlock = defaultCompParams[instance.id] ?? {};
      const resolvedBlock: Record<string, ParameterValue> = {};

      for (const def of compDesc.schema) {
        const candidateVal =
          providedBlock[def.key] !== undefined
            ? providedBlock[def.key]
            : defaultBlock[def.key] !== undefined
              ? defaultBlock[def.key]
              : def.defaultValue;
        const compErr = validateParameterValue(
          def,
          candidateVal,
          `componentParameters.${instance.id}.${def.key}`,
        );
        if (compErr) {
          diagnostics.push(compErr);
        } else {
          resolvedBlock[def.key] = candidateVal as ParameterValue;
        }
      }
      normalizedComponentParameters[instance.id] = resolvedBlock;
    }
  }

  // 7. Validate materialOverrides
  const normalizedMaterialOverrides = validateMaterialOverrides(
    candidateRecipe['materialOverrides'],
    diagnostics,
  );

  // 8. Validate lockedParameters (accepts family keys and namespaced V2 keys)
  const lockedRaw = candidateRecipe['lockedParameters'];
  const lockedParameters: string[] = [];
  if (lockedRaw !== undefined) {
    if (!Array.isArray(lockedRaw)) {
      diagnostics.push({
        code: 'RECIPE_INVALID_LOCKS',
        severity: 'error',
        path: 'lockedParameters',
        message: 'A lista de parâmetros travados (lockedParameters) está mal formatada.',
        hint: 'Forneça uma lista de nomes de parâmetros (ex.: ["widthMeters"]).',
      });
    } else {
      const validKeys = new Set(schema.map((item) => item.key));
      for (const entry of lockedRaw) {
        const isNamespacedKey =
          typeof entry === 'string' &&
          (entry.startsWith('design.') ||
            entry.startsWith('components.') ||
            entry.startsWith('materials.'));
        if (typeof entry !== 'string' || (!validKeys.has(entry) && !isNamespacedKey)) {
          diagnostics.push({
            code: 'RECIPE_UNKNOWN_LOCK_KEY',
            severity: 'warning',
            path: 'lockedParameters',
            message: `A trava "${String(entry)}" não corresponde a nenhum parâmetro desta família e foi ignorada.`,
          });
        } else if (!lockedParameters.includes(entry)) {
          lockedParameters.push(entry);
        }
      }
    }
  }

  // 9. Validate family parameters
  const rawParams = candidateRecipe['parameters'];
  const normalizedParams: Record<string, ParameterValue> = {};

  if (!isPlainObject(rawParams)) {
    diagnostics.push({
      code: 'RECIPE_MISSING_PARAMETERS',
      severity: 'error',
      path: 'parameters',
      message: 'A receita não contém o bloco "parameters" com as medidas e opções do objeto.',
      hint: 'Inclua um objeto JSON válido em "parameters" com os valores da família.',
    });
  } else {
    const schemaByKey = new Map<string, ParameterDefinition>(
      schema.map((def) => [def.key, def]),
    );

    for (const unknownKey of Object.keys(rawParams)) {
      if (!schemaByKey.has(unknownKey)) {
        diagnostics.push({
          code: 'PARAM_UNKNOWN_KEY',
          severity: 'warning',
          path: `parameters.${unknownKey}`,
          message: `O parâmetro desconhecido "${unknownKey}" foi ignorado ao carregar a receita.`,
        });
      }
    }

    for (const def of schema) {
      const provided = rawParams[def.key];
      const candidate = provided === undefined ? def.defaultValue : provided;
      const paramError = validateParameterValue(def, candidate, `parameters.${def.key}`);
      if (paramError) {
        diagnostics.push(paramError);
      } else {
        normalizedParams[def.key] = candidate as ParameterValue;
      }
    }
  }

  const hasStructuralErrors = diagnostics.some((diag) => diag.severity === 'error');
  if (!hasStructuralErrors) {
    const semanticDiagnostics = semanticValidator(normalizedParams);
    diagnostics.push(...semanticDiagnostics);
  }

  const isValid = !diagnostics.some((diag) => diag.severity === 'error');
  if (!isValid) {
    return {
      isValid: false,
      diagnostics,
      normalizedRecipe: null,
    };
  }

  const presetId =
    typeof candidateRecipe['presetId'] === 'string' ? candidateRecipe['presetId'] : undefined;
  const designStyleVersion =
    typeof candidateRecipe['designStyleVersion'] === 'number' &&
    Number.isInteger(candidateRecipe['designStyleVersion'])
      ? candidateRecipe['designStyleVersion']
      : designDescriptor.version;

  const baseRecipe: AssetRecipe = {
    schemaVersion: expectedSchemaVersion,
    generatorId: expectedGeneratorId,
    generatorVersion: expectedGeneratorVersion,
    seed: candidateRecipe['seed'] as string,
    designStyle: validDesignStyle,
    designStyleVersion,
    artisticStyle: artisticStyleRaw as ArtisticStyleId,
    structuralArchetype: validArchetype,
    condition: validCondition,
    lod: lodRaw as AssetLod,
    lockedParameters,
    parameters: normalizedParams,
    designParameters: normalizedDesignParams,
    componentInstances: normalizedComponentInstances,
    componentParameters: normalizedComponentParameters,
    materialOverrides: normalizedMaterialOverrides,
    ...(presetId !== undefined ? { presetId } : {}),
  };

  return {
    isValid: true,
    diagnostics,
    normalizedRecipe: baseRecipe,
  };
}
