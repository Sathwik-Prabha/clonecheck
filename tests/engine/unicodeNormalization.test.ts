import { describe, expect, it } from 'vitest';
import { unicodeNormalizationRule } from '../../src/engine/rules/unicodeNormalization';
import { GitTreeEntry } from '../../src/engine/types';

describe('unicodeNormalizationRule', () => {
  it('detects direct NFC/NFD normalization collisions deterministically regardless of input order', () => {
    const nfcPath = 'docs/caf\u00e9.md';
    const nfdPath = 'docs/cafe\u0301.md';

    const forward = unicodeNormalizationRule.analyze([
      { path: nfcPath, type: 'blob' },
      { path: nfdPath, type: 'blob' },
    ]);
    const reversed = unicodeNormalizationRule.analyze([
      { path: nfdPath, type: 'blob' },
      { path: nfcPath, type: 'blob' },
    ]);

    const forwardCollision = forward.find((i) => i.id.startsWith('unicode-normalization:collision:'));
    const reversedCollision = reversed.find((i) =>
      i.id.startsWith('unicode-normalization:collision:')
    );

    expect(forwardCollision).toBeDefined();
    expect(forwardCollision?.certainty).toBe('conditional');
    expect(forwardCollision?.severity).toBe('error');
    expect(forwardCollision?.platforms).toEqual(['macos']);
    expect(forwardCollision?.relatedPaths).toEqual(reversedCollision?.relatedPaths);
    expect(forwardCollision?.path).toBe(reversedCollision?.path);

    const nonNfc = forward.find((i) => i.id.startsWith('unicode-normalization:non-nfc:'));
    expect(nonNfc?.path).toBe(nfdPath);
    expect(nonNfc?.severity).toBe('warning');
  });

  it('detects combined case + Unicode normalization collisions without duplicating pure ASCII case collisions', () => {
    const entries: GitTreeEntry[] = [
      { path: 'notes/Caf\u00e9.txt', type: 'blob' },
      { path: 'notes/cafe\u0301.txt', type: 'blob' },
      { path: 'README.md', type: 'blob' },
      { path: 'readme.md', type: 'blob' },
    ];

    const issues = unicodeNormalizationRule.analyze(entries);
    const combined = issues.find((i) =>
      i.id.startsWith('unicode-normalization:case-collision:')
    );
    expect(combined).toBeDefined();
    expect(combined?.platforms).toEqual(['macos']);
    expect(combined?.severity).toBe('error');

    // Pure ASCII README.md vs readme.md belongs to caseCollisionsRule, not unicodeNormalizationRule
    expect(issues.some((i) => i.path.toLowerCase() === 'readme.md')).toBe(false);
  });

  it('detects nested directory NFC/NFD normalization collisions', () => {
    const entries: GitTreeEntry[] = [
      { path: 'caf\u00e9/menu.md', type: 'blob' },
      { path: 'cafe\u0301/prices.md', type: 'blob' },
    ];

    const issues = unicodeNormalizationRule.analyze(entries);
    expect(
      issues.some((i) => i.id.startsWith('unicode-normalization:collision:caf\u00e9'))
    ).toBe(true);
  });

  it('does not flag clean NFC Unicode or ASCII paths without collisions', () => {
    const entries: GitTreeEntry[] = [
      { path: 'docs/caf\u00e9.md', type: 'blob' },
      { path: 'docs/r\u00e9sum\u00e9.md', type: 'blob' },
      { path: 'src/index.ts', type: 'blob' },
    ];

    expect(unicodeNormalizationRule.analyze(entries)).toHaveLength(0);
  });
});
