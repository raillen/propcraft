import type { Diagnostic } from './contract';

export const MIN_SEED_LENGTH = 1;
export const MAX_SEED_LENGTH = 128;
export const DEFAULT_SEED = 'propcraft-alpha-01';

export const REGRESSION_SEEDS: readonly string[] = [
  'alpha',
  'beta',
  'gamma',
  'delta',
  'epsilon',
] as const;

export function validateSeed(seed: unknown, path = 'seed'): Diagnostic | null {
  if (typeof seed !== 'string') {
    return {
      code: 'SEED_INVALID_TYPE',
      severity: 'error',
      path,
      message: 'Seed must be a non-empty string.',
    };
  }
  const trimmed = seed.trim();
  if (trimmed.length < MIN_SEED_LENGTH || trimmed.length > MAX_SEED_LENGTH) {
    return {
      code: 'SEED_INVALID_LENGTH',
      severity: 'error',
      path,
      message: `Seed length must be between ${MIN_SEED_LENGTH} and ${MAX_SEED_LENGTH} characters.`,
    };
  }
  if (trimmed !== seed) {
    return {
      code: 'SEED_WHITESPACE_PADDING',
      severity: 'error',
      path,
      message: 'Seed must not start or end with whitespace.',
    };
  }
  return null;
}

export function normalizeSeed(seed: string): string {
  const trimmed = seed.trim();
  if (trimmed.length === 0) {
    return DEFAULT_SEED;
  }
  return trimmed.slice(0, MAX_SEED_LENGTH);
}
