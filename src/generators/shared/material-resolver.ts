import { findAssetConditionDescriptor, type AssetConditionId } from '../../model/conditions/contract';
import type {
  AssetRecipe,
  PartMaterialSpec,
} from '../../model/assets/contract';
import type {
  DesignStyleId,
  MaterialSlotOverride,
} from '../../model/design-styles/contract';

export function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function applyConditionToMaterial(
  material: PartMaterialSpec,
  condition: AssetConditionId,
): PartMaterialSpec {
  const descriptor = findAssetConditionDescriptor(condition);
  if (!descriptor || condition === 'factory-new') {
    return material;
  }

  // Combine condition baseline with user wear without harsh double-stacking.
  const nextWear = clampUnit(Math.max(material.wear, descriptor.wearDelta) + material.wear * 0.25);
  const nextRust = clampUnit(
    material.metalness > 0.2
      ? Math.max(material.rust, descriptor.rustDelta)
      : material.rust + descriptor.rustDelta * 0.25,
  );
  const nextRoughness = clampUnit(material.roughness + descriptor.roughnessDelta);

  return {
    ...material,
    wear: nextWear,
    rust: nextRust,
    roughness: nextRoughness,
  };
}

export function applyMaterialSlotOverride(
  material: PartMaterialSpec,
  override?: MaterialSlotOverride,
): PartMaterialSpec {
  if (!override) {
    return material;
  }
  return {
    ...material,
    ...(override.baseColor !== undefined ? { baseColor: override.baseColor } : {}),
    ...(override.roughness !== undefined ? { roughness: clampUnit(override.roughness) } : {}),
    ...(override.metalness !== undefined ? { metalness: clampUnit(override.metalness) } : {}),
    ...(override.wear !== undefined ? { wear: clampUnit(override.wear) } : {}),
    ...(override.rust !== undefined ? { rust: clampUnit(override.rust) } : {}),
    ...(override.finish !== undefined ? { finish: override.finish } : {}),
  };
}

export interface MaterialHarmonizeOptions {
  readonly defaultBaseColor?: string | undefined;
  readonly defaultWear?: number | undefined;
  readonly defaultRoughness?: number | undefined;
  readonly defaultRust?: number | undefined;
  readonly condition?: AssetConditionId | undefined;
  readonly slotOverride?: MaterialSlotOverride | undefined;
}

/**
 * Merges a design-style role material with user edits on `baseMaterial`, plus `condition` and explicit `slotOverride`.
 * Guarantees precedence: family/design default < user parameter override < condition < explicit slot override.
 */
export function mergeDesignRoleWithUserOverrides(
  designMaterial: PartMaterialSpec,
  baseMaterial: PartMaterialSpec,
  options?: MaterialHarmonizeOptions,
): PartMaterialSpec {
  const userEditedColor =
    options?.defaultBaseColor !== undefined
      ? baseMaterial.baseColor.toLowerCase() !== options.defaultBaseColor.toLowerCase()
      : false;
  const userEditedWear =
    options?.defaultWear !== undefined
      ? Math.abs(baseMaterial.wear - options.defaultWear) > 1e-4
      : baseMaterial.wear > 0.001 && designMaterial.wear === 0;
  const userEditedRoughness =
    options?.defaultRoughness !== undefined
      ? Math.abs(baseMaterial.roughness - options.defaultRoughness) > 1e-4
      : false;
  const userEditedRust =
    options?.defaultRust !== undefined
      ? Math.abs(baseMaterial.rust - options.defaultRust) > 1e-4
      : baseMaterial.rust > 0.001 && designMaterial.rust === 0;

  let resolved: PartMaterialSpec = {
    ...designMaterial,
    ...(userEditedColor ? { baseColor: baseMaterial.baseColor } : {}),
    ...(userEditedWear ? { wear: clampUnit(baseMaterial.wear) } : {}),
    ...(userEditedRoughness ? { roughness: clampUnit(baseMaterial.roughness) } : {}),
    ...(userEditedRust ? { rust: clampUnit(baseMaterial.rust) } : {}),
  };

  if (options?.condition) {
    resolved = applyConditionToMaterial(resolved, options.condition);
  }
  if (options?.slotOverride) {
    resolved = applyMaterialSlotOverride(resolved, options.slotOverride);
  }
  return resolved;
}

export function isComponentInstanceEnabled(
  recipe: AssetRecipe,
  instanceId: string,
  defaultWhenMissing = false,
): boolean {
  const instances = recipe.componentInstances;
  if (!instances || instances.length === 0) {
    return defaultWhenMissing;
  }
  const found = instances.find((entry) => entry.id === instanceId);
  if (!found) {
    return defaultWhenMissing;
  }
  return found.enabled;
}

export function readComponentParamNumber(
  recipe: AssetRecipe,
  instanceId: string,
  key: string,
  fallback: number,
): number {
  const block = recipe.componentParameters?.[instanceId];
  const raw = block?.[key];
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : fallback;
}

export function readComponentParamString(
  recipe: AssetRecipe,
  instanceId: string,
  key: string,
  fallback: string,
): string {
  const block = recipe.componentParameters?.[instanceId];
  const raw = block?.[key];
  return typeof raw === 'string' && raw.length > 0 ? raw : fallback;
}

export function readDesignParamString(
  recipe: AssetRecipe,
  key: string,
  fallback: string,
): string {
  const raw = recipe.designParameters?.[key];
  return typeof raw === 'string' && raw.length > 0 ? raw : fallback;
}

export function resolveDesignSlotOverride(
  recipe: AssetRecipe,
  slotId: string,
): MaterialSlotOverride | undefined {
  return recipe.materialOverrides?.[slotId];
}

export function isDesignStyle(recipe: AssetRecipe, target: DesignStyleId): boolean {
  return recipe.designStyle === target;
}
