import type { ParameterRecord, ParameterValue } from '../assets/contract';
import type { ParameterDefinition } from '../assets/parameter-schema';
import type {
  ComponentInstanceDescriptor,
  DesignStyleId,
  MaterialSlotOverride,
} from './types';

export type { ComponentInstanceDescriptor, DesignStyleId, MaterialSlotOverride };

export type DesignAvailability = 'planned' | 'experimental' | 'implemented' | 'unsupported';

export type ConceptualCompatibilityCode = 'C' | 'A' | 'N';

export type DesignPriorityTier = 'P0' | 'P1' | 'P2' | 'P3';

export interface DesignCompositionSelector {
  readonly key: string;
  readonly label: string;
  readonly description: string;
  readonly defaultValue: string;
  readonly choices: readonly {
    readonly value: string;
    readonly label: string;
    readonly description: string;
  }[];
}

export interface DesignComponentBinding {
  readonly instanceId: string;
  readonly componentType: string;
  readonly version: number;
  readonly label: string;
  readonly attachmentId: string;
  readonly isRequired: boolean;
  readonly defaultEnabled: boolean;
  readonly defaultParameters?: Readonly<Record<string, ParameterValue>>;
}

export interface DesignFamilyProfile {
  readonly familyId: string;
  readonly availability: DesignAvailability;
  readonly conceptualCompatibility: ConceptualCompatibilityCode;
  readonly supportedArchetypes: readonly string[];
  readonly defaultArchetype: string;
  readonly parameterDefaults: Readonly<Record<string, ParameterValue>>;
  readonly optionalComponentTypes: readonly string[];
  readonly requiredComponentTypes: readonly string[];
  readonly componentBindings: readonly DesignComponentBinding[];
  readonly notes?: string;
}

export interface DesignStyleDescriptor {
  readonly id: DesignStyleId;
  readonly version: number;
  readonly catalogNumber: number; // 0 for neutral, 1..34 for canonical design styles
  readonly label: string;
  readonly description: string;
  readonly priority: DesignPriorityTier;
  readonly availability: DesignAvailability;
  readonly referenceSheet?: string;
  readonly defaultPalette: readonly [string, string, string, string];
  readonly compositionSelector?: DesignCompositionSelector;
  readonly compatibleFamilyIds: readonly string[];
  readonly conceptualMatrix: Readonly<Record<string, ConceptualCompatibilityCode>>;
  readonly familyProfiles: readonly DesignFamilyProfile[];
}

export interface StructuralArchetypeDescriptor {
  readonly id: string;
  readonly familyId: string;
  readonly label: string;
  readonly description: string;
  readonly parameterSync?: Readonly<Record<string, ParameterValue>>;
  readonly supportedDesigns?: readonly DesignStyleId[];
}

export interface SharedComponentDescriptor {
  readonly type: string;
  readonly version: number;
  readonly label: string;
  readonly description: string;
  readonly attachmentTypes: readonly string[];
  readonly materialRoles: readonly string[];
  readonly schema: readonly ParameterDefinition[];
  readonly isImplemented: boolean;
}

export interface DesignCompatibilityReport {
  readonly familyId: string;
  readonly designStyle: DesignStyleId;
  readonly availability: DesignAvailability;
  readonly conceptualCompatibility: ConceptualCompatibilityCode;
  readonly isGeneratable: boolean;
  readonly supportedArchetypes: readonly string[];
  readonly defaultArchetype: string;
  readonly reason: string;
  readonly suggestedAlternativeDesigns: readonly DesignStyleId[];
}

export interface DesignSessionMemoryEntry {
  readonly designParameters: ParameterRecord;
  readonly componentInstances: readonly ComponentInstanceDescriptor[];
  readonly componentParameters: Readonly<Record<string, ParameterRecord>>;
  readonly materialOverrides: Readonly<Record<string, MaterialSlotOverride>>;
  readonly structuralArchetype: string;
}
