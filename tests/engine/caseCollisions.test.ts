import { describe, expect, it } from 'vitest';
import { caseCollisionsRule } from '../../src/engine/rules/caseCollisions';
import { GitTreeEntry } from '../../src/engine/types';

describe('caseCollisionsRule', () => {
  it('detects file-to-file and 3-way case collisions on Windows and macOS', () => {
    const entries: GitTreeEntry[] = [
      { path: 'README.md', type: 'blob' },
      { path: 'readme.md', type: 'blob' },
      { path: 'Readme.md', type: 'blob' },
      { path: 'src/index.ts', type: 'blob' },
    ];

    const issues = caseCollisionsRule.analyze(entries);
    expect(issues).toHaveLength(1);
    expect(issues[0]?.certainty).toBe('conditional');
    expect(issues[0]?.severity).toBe('error');
    expect(issues[0]?.platforms).toEqual(['windows', 'macos']);
    expect(issues[0]?.relatedPaths).toEqual(['readme.md', 'Readme.md', 'README.md']);
  });

  it('detects directory-to-directory case collisions without duplicating non-colliding children', () => {
    const entries: GitTreeEntry[] = [
      { path: 'src/Utils/alpha.ts', type: 'blob' },
      { path: 'src/utils/beta.ts', type: 'blob' },
    ];

    const issues = caseCollisionsRule.analyze(entries);
    expect(issues).toHaveLength(1);
    expect(issues[0]?.severity).toBe('warning');
    expect(issues[0]?.relatedPaths).toEqual(['src/utils', 'src/Utils']);
  });

  it('detects both directory merge and nested file collision when nested filenames also collide', () => {
    const entries: GitTreeEntry[] = [
      { path: 'src/Utils/Helper.ts', type: 'blob' },
      { path: 'src/utils/helper.ts', type: 'blob' },
    ];

    const issues = caseCollisionsRule.analyze(entries);
    expect(issues).toHaveLength(2);
    expect(issues.some((i) => i.id === 'case-collisions:dir:src/utils')).toBe(true);
    expect(issues.some((i) => i.id === 'case-collisions:file:src/utils/helper.ts')).toBe(true);
  });

  it('detects file-to-directory case collisions as conditional errors (including explicit tree entries)', () => {
    const entries: GitTreeEntry[] = [
      { path: 'docs/Guide', type: 'blob' },
      { path: 'docs/guide', type: 'tree' },
      { path: 'docs/guide/intro.md', type: 'blob' },
    ];

    const issues = caseCollisionsRule.analyze(entries);
    expect(issues).toHaveLength(1);
    expect(issues[0]?.certainty).toBe('conditional');
    expect(issues[0]?.severity).toBe('error');
    expect(issues[0]?.summary).toContain('file/directory');
    expect(issues[0]?.relatedPaths).toEqual(['docs/guide', 'docs/Guide']);
  });

  it('returns zero issues when all paths are case-distinct', () => {
    const entries: GitTreeEntry[] = [
      { path: 'src/App.tsx', type: 'blob' },
      { path: 'src/main.tsx', type: 'blob' },
      { path: 'tests/app.test.ts', type: 'blob' },
    ];

    expect(caseCollisionsRule.analyze(entries)).toHaveLength(0);
  });
});
