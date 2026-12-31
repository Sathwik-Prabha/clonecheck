import { describe, expect, it } from 'vitest';
import { analyzeTree } from '../../src/engine/analyzeTree';
import { CompatibilityRule, GitTreeEntry, RepositoryInfo } from '../../src/engine/types';

const SAMPLE_REPO: RepositoryInfo = {
  owner: 'acme',
  repo: 'synthetic-repo',
  fullName: 'acme/synthetic-repo',
  htmlUrl: 'https://github.com/acme/synthetic-repo',
  defaultBranch: 'main',
  description: 'Synthetic repository for testing',
  treeSha: 'abc123',
};

describe('analyzeTree', () => {
  it('marks all platforms clear on a clean, complete synthetic tree', () => {
    const entries: GitTreeEntry[] = [
      { path: 'src', type: 'tree' },
      { path: 'src/index.ts', type: 'blob' },
      { path: 'README.md', type: 'blob' },
      { path: 'vendor/lib', type: 'commit' },
    ];

    const report = analyzeTree({
      repository: SAMPLE_REPO,
      entries,
      truncated: false,
      analyzedAt: '2026-01-01T00:00:00.000Z',
    });

    expect(report.scanStatus).toBe('complete');
    expect(report.truncated).toBe(false);
    expect(report.truncationWarning).toBeNull();
    expect(report.issues).toHaveLength(0);
    expect(report.stats.fileCount).toBe(2);
    expect(report.stats.directoryCount).toBe(1);
    expect(report.stats.submoduleCount).toBe(1);
    expect(report.summaries.windows.status).toBe('clear');
    expect(report.summaries.macos.status).toBe('clear');
    expect(report.summaries.linux.status).toBe('clear');
    expect(report.disclaimer).toContain('does not guarantee');
  });

  it('never reports a truncated repository tree as clear or complete across all status tiers', () => {
    const clearTruncated = analyzeTree({
      repository: SAMPLE_REPO,
      entries: [{ path: 'README.md', type: 'blob' }],
      truncated: true,
    });
    expect(clearTruncated.scanStatus).toBe('partial');
    expect(clearTruncated.truncated).toBe(true);
    expect(clearTruncated.truncationWarning).toContain('truncated');
    expect(clearTruncated.summaries.windows.status).toBe('incomplete-clear');
    expect(clearTruncated.summaries.macos.status).toBe('incomplete-clear');
    expect(clearTruncated.summaries.linux.status).toBe('incomplete-clear');

    const mixedTruncated = analyzeTree({
      repository: SAMPLE_REPO,
      entries: [
        { path: 'CON.txt', type: 'blob' }, // confirmed Windows
        { path: 'README.md', type: 'blob' },
        { path: 'readme.md', type: 'blob' }, // conditional Windows + macOS
      ],
      truncated: true,
    });
    expect(mixedTruncated.summaries.windows.status).toBe('incomplete-incompatible');
    expect(mixedTruncated.summaries.macos.status).toBe('incomplete-conditional');
    expect(mixedTruncated.summaries.linux.status).toBe('incomplete-clear');
  });

  it('distinguishes confirmed problems from conditional risks and sorts deterministically by certainty, severity, path, ruleId, and id', () => {
    const entries: GitTreeEntry[] = [
      { path: 'logs/a:\t.log', type: 'blob' }, // confirmed win + conditional macos-colon + conditional posix-ctrl
      { path: 'CON.txt', type: 'blob' },
      { path: 'README.md', type: 'blob' },
      { path: 'readme.md', type: 'blob' },
    ];

    const report = analyzeTree({
      repository: SAMPLE_REPO,
      entries,
      truncated: false,
    });

    expect(report.summaries.windows.status).toBe('incompatible');
    expect(report.summaries.windows.confirmedCount).toBe(2);
    expect(report.summaries.windows.conditionalCount).toBe(1);

    expect(report.summaries.macos.status).toBe('conditional');
    expect(report.summaries.linux.status).toBe('conditional');

    // Confirmed issues sort ahead of conditional issues
    expect(report.issues[0]?.certainty).toBe('confirmed');
    expect(report.issues[1]?.certainty).toBe('confirmed');
    expect(report.issues[2]?.certainty).toBe('conditional');

    // Same-path conditional warnings tie-break deterministically by id
    const samePathWarnings = report.issues.filter(
      (i) => i.path === 'logs/a:\t.log' && i.certainty === 'conditional'
    );
    expect(samePathWarnings.map((i) => i.id)).toEqual([
      'forbidden-characters:macos-colon:logs/a:\t.log',
      'forbidden-characters:posix-ctrl:logs/a:\t.log',
    ]);
  });

  it('supports modular custom rules via options.rules', () => {
    const customRule: CompatibilityRule = {
      id: 'forbidden-characters',
      name: 'Custom Synthetic Rule',
      description: 'Test extensibility',
      analyze(entries) {
        return entries
          .filter((e) => e.path.endsWith('.tmp'))
          .map((e) => ({
            id: `custom:${e.path}`,
            ruleId: 'forbidden-characters',
            ruleName: 'Custom Synthetic Rule',
            certainty: 'conditional',
            severity: 'warning',
            platforms: ['linux'],
            path: e.path,
            summary: 'Temporary file detected',
            explanation: 'Synthetic test rule',
            suggestedFix: 'Remove temporary file',
          }));
      },
    };

    const report = analyzeTree({
      repository: SAMPLE_REPO,
      entries: [{ path: 'cache.tmp', type: 'blob' }],
      truncated: false,
      rules: [customRule],
    });

    expect(report.issues).toHaveLength(1);
    expect(report.summaries.linux.status).toBe('conditional');
  });
});
