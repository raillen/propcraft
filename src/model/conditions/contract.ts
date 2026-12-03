export type AssetConditionId =
  | 'factory-new'
  | 'used'
  | 'worn'
  | 'corroded'
  | 'abandoned'
  | 'damaged'
  | 'ruined'
  | 'overgrown'
  | 'repaired'
  | 'ancient';

export interface AssetConditionDescriptor {
  readonly id: AssetConditionId;
  readonly label: string;
  readonly description: string;
  readonly isImplemented: boolean;
  readonly wearDelta: number;
  readonly rustDelta: number;
  readonly roughnessDelta: number;
  readonly colorVariationDelta: number;
}

export const ASSET_CONDITIONS: readonly AssetConditionDescriptor[] = [
  {
    id: 'factory-new',
    label: 'Novo de fábrica',
    description: 'Superfície limpa e conservada, preservando os níveis autorais de desgaste.',
    isImplemented: true,
    wearDelta: 0.0,
    rustDelta: 0.0,
    roughnessDelta: 0.0,
    colorVariationDelta: 0.0,
  },
  {
    id: 'used',
    label: 'Usado',
    description: 'Marcas leves de uso cotidiano e variação sutil de brilho e cor.',
    isImplemented: true,
    wearDelta: 0.18,
    rustDelta: 0.04,
    roughnessDelta: 0.06,
    colorVariationDelta: 0.05,
  },
  {
    id: 'worn',
    label: 'Desgastado',
    description: 'Desgaste acentuado em bordas de contato, pátina visível e acabamento mais fosco.',
    isImplemented: true,
    wearDelta: 0.42,
    rustDelta: 0.14,
    roughnessDelta: 0.14,
    colorVariationDelta: 0.1,
  },
  {
    id: 'corroded',
    label: 'Corroído',
    description: 'Oxidação e corrosão intensas em superfícies metálicas e envelhecimento geral.',
    isImplemented: true,
    wearDelta: 0.52,
    rustDelta: 0.58,
    roughnessDelta: 0.18,
    colorVariationDelta: 0.14,
  },
  {
    id: 'abandoned',
    label: 'Abandonado',
    description: 'Planejado: acúmulo direcional de poeira, sujeira e marcas prolongadas.',
    isImplemented: false,
    wearDelta: 0.6,
    rustDelta: 0.3,
    roughnessDelta: 0.22,
    colorVariationDelta: 0.16,
  },
  {
    id: 'damaged',
    label: 'Danificado',
    description: 'Planejado: amassados, rachaduras e componentes parcialmente quebrados.',
    isImplemented: false,
    wearDelta: 0.65,
    rustDelta: 0.25,
    roughnessDelta: 0.2,
    colorVariationDelta: 0.15,
  },
  {
    id: 'ruined',
    label: 'Em ruínas',
    description: 'Planejado: perdas estruturais declaradas com atualização de colisores e apoios.',
    isImplemented: false,
    wearDelta: 0.8,
    rustDelta: 0.45,
    roughnessDelta: 0.26,
    colorVariationDelta: 0.2,
  },
  {
    id: 'overgrown',
    label: 'Tomado por vegetação',
    description: 'Planejado: musgo, raízes e vegetação integrados em encaixes externos.',
    isImplemented: false,
    wearDelta: 0.55,
    rustDelta: 0.22,
    roughnessDelta: 0.2,
    colorVariationDelta: 0.18,
  },
  {
    id: 'repaired',
    label: 'Remendado',
    description: 'Planejado: placas de reparo, peças substituídas e emendas aparentes.',
    isImplemented: false,
    wearDelta: 0.48,
    rustDelta: 0.18,
    roughnessDelta: 0.14,
    colorVariationDelta: 0.12,
  },
  {
    id: 'ancient',
    label: 'Antigo / Erodido',
    description: 'Planejado: erosão profunda e envelhecimento histórico prolongado.',
    isImplemented: false,
    wearDelta: 0.72,
    rustDelta: 0.4,
    roughnessDelta: 0.24,
    colorVariationDelta: 0.18,
  },
] as const;

export function isValidAssetConditionId(value: unknown): value is AssetConditionId {
  return typeof value === 'string' && ASSET_CONDITIONS.some((entry) => entry.id === value);
}

export function findAssetConditionDescriptor(
  conditionId: unknown,
): AssetConditionDescriptor | undefined {
  if (typeof conditionId !== 'string') return undefined;
  return ASSET_CONDITIONS.find((entry) => entry.id === conditionId);
}

export function getAssetConditionDescriptor(conditionId: AssetConditionId): AssetConditionDescriptor {
  const found = findAssetConditionDescriptor(conditionId);
  if (!found) {
    throw new Error(`Unknown asset condition: ${conditionId}`);
  }
  return found;
}
