import { describe, expect, it } from 'vitest';
import { unicodeNormalizationRule } from '../../src/engine/rules/unicodeNormalization';
import { GitTreeEntry } from '../../src/engine/types';

describe('unicodeNormalizationRule', () => {
  it('detects direct NFC/NFD normalization collisions and non-NFC segments', () => {
    const nfcPath = 'docs/caf\u00e9.md';
    const nfdPath = 'docs/cafe\u0301.md';

    const entries: GitTreeEntry[] = [
      { path: nfcPath, type: 'blob' },
      { path: nfdPath, type: 'blob' },
    ];

    const issues = unicodeNormalizationRule.analyze(entries);

    const collision = issues.find((i) => i.id.startsWith('unicode-normalization:collision:'));
    expect(collision).toBeDefined();
    expect(collision?.certainty).toBe('conditional');
    expect(collision?.severity).toBe('error');
    expect(collision?.platforms).toEqual(['macos']);
    expect(collision?.relatedPaths).toHaveLength(2);

    const nonNfc = issues.find((i) => i.id.startsWith('unicode-normalization:non-nfc:'));
    expect(nonNfc).toBeDefined();
    expect(nonNfc?.path).toBe(nfdPath);
    expect(nonNfc?.severity).toBe('warning');
  });

  it('detects combined case + Unicode normalization collisions', () => {
    const entries: GitTreeEntry[] = [
      { path: 'notes/Caf\u00e9.txt', type: 'blob' },
      { path: 'notes/cafe\u0301.txt', type: 'blob' },
    ];

    const issues = unicodeNormalizationRule.analyze(entries);
    const combined = issues.find((i) =>
      i.id.startsWith('unicode-normalization:case-collision:')
    );
    expect(combined).toBeDefined();
    expect(combined?.platforms).toEqual(['macos']);
    expect(combined?.severity).toBe('error');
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
