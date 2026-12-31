import { CompatibilityRule } from '../types';
import { caseCollisionsRule } from './caseCollisions';
import { forbiddenCharactersRule } from './forbiddenCharacters';
import { pathLengthRule } from './pathLength';
import { trailingSpacesPeriodsRule } from './trailingSpacesPeriods';
import { unicodeNormalizationRule } from './unicodeNormalization';
import { windowsReservedNamesRule } from './windowsReservedNames';

/**
 * Default ordered registry of filesystem compatibility rules.
 * Additional custom rules can be passed to `analyzeTree` via `options.rules`.
 */
export const DEFAULT_RULES: readonly CompatibilityRule[] = [
  windowsReservedNamesRule,
  forbiddenCharactersRule,
  trailingSpacesPeriodsRule,
  caseCollisionsRule,
  pathLengthRule,
  unicodeNormalizationRule,
];

export {
  windowsReservedNamesRule,
  forbiddenCharactersRule,
  trailingSpacesPeriodsRule,
  caseCollisionsRule,
  pathLengthRule,
  unicodeNormalizationRule,
};
