import { describe, expect, it } from 'vitest';
import { analyzeTree } from '../../src/engine/analyzeTree';
import {
  buildReportFilename,
  escapeMarkdownCode,
  escapeMarkdownText,
  exportReportToJson,
  exportReportToMarkdown,
} from '../../src/engine/exporters';
import { RepositoryInfo } from '../../src/engine/types';

const REPO: RepositoryInfo = {
  owner: 'acme',
  repo: 'demo-app',
  fullName: 'acme/demo-app',
  htmlUrl: 'https://github.com/acme/demo-app',
  defaultBranch: 'main',
  description: null,
  treeSha: 'deadbeef',
};

describe('report exporters', () => {
  it('produces valid JSON preserving schema, scanStatus, and issues', () => {
    const report = analyzeTree({
      repository: REPO,
      entries: [
        { path: 'CON.md', type: 'blob' },
        { path: 'src/App.tsx', type: 'blob' },
      ],
      truncated: false,
      analyzedAt: '2026-06-01T12:00:00.000Z',
    });

    const json = exportReportToJson(report);
    const parsed = JSON.parse(json) as typeof report;

    expect(parsed.schemaVersion).toBe('1.0.0');
    expect(parsed.tool).toBe('CloneCheck');
    expect(parsed.scanStatus).toBe('complete');
    expect(parsed.issues).toHaveLength(1);
    expect(parsed.issues[0]?.path).toBe('CON.md');
  });

  it('produces structured Markdown including OS table, fixes, and truncation warning when partial', () => {
    const report = analyzeTree({
      repository: REPO,
      entries: [
        { path: 'notes/a:b.md', type: 'blob' },
        { path: 'README.md', type: 'blob' },
        { path: 'readme.md', type: 'blob' },
      ],
      truncated: true,
      analyzedAt: '2026-06-01T12:00:00.000Z',
    });

    const md = exportReportToMarkdown(report);

    expect(md).toContain('# CloneCheck Compatibility Report: acme/demo\\-app');
    expect(md).toContain('Partial (Truncated Git Tree)');
    expect(md).toContain('Warning — Incomplete Scan');
    expect(md).toContain('| Windows |');
    expect(md).toContain('| macOS |');
    expect(md).toContain('| Linux |');
    expect(md).toContain('**Suggested fix:**');
    expect(md).toContain('## Notes & Limitations');
  });

  it('prevents Markdown and HTML injection from hostile repository filenames and unsafe htmlUrl', () => {
    const maliciousPath1 = 'assets/a<img src=x onerror=alert(1)>.png';
    const maliciousPath2 = 'docs/x``[phish](https://evil.example)``y?.txt';
    const maliciousPath3 = 'scripts/bad\n\n## Forged Heading\n[click](https://evil.example)';

    const report = analyzeTree({
      repository: {
        ...REPO,
        htmlUrl: 'javascript:alert(1)',
      },
      entries: [
        { path: maliciousPath1, type: 'blob' },
        { path: maliciousPath2, type: 'blob' },
        { path: maliciousPath3, type: 'blob' },
      ],
      truncated: false,
      analyzedAt: '2026-06-01T12:00:00.000Z',
    });

    const md = exportReportToMarkdown(report);

    // Unsafe htmlUrl falls back to canonical https://github.com/...
    expect(md).not.toContain('javascript:alert(1)');
    expect(md).toContain('<https://github.com/acme/demo-app>');

    // Raw HTML tags are escaped everywhere outside inline code spans, and kept inside backtick code spans on Path lines
    const nonPathLines = md
      .split('\n')
      .filter((line) => !line.startsWith('- **Path:**') && !line.startsWith('- **Colliding paths:**'))
      .join('\n');
    expect(nonPathLines).not.toContain('a<img src=x');
    expect(nonPathLines).toContain('a\\<img src=x onerror=alert\\(1\\)\\>');
    expect(md).toContain('- **Path:** `assets/a<img src=x onerror=alert(1)>.png`');
    expect(md).not.toContain('\n## Forged Heading\n');
    expect(md).toContain('\\\\n\\\\n\\#\\# Forged Heading\\\\n');

    // Code-span fence uses 3 backticks when value contains double backticks
    expect(escapeMarkdownCode('a``b')).toBe('```a``b```');
    expect(escapeMarkdownCode('`edge`')).toBe('`` `edge` ``');
    expect(escapeMarkdownText('a|b<c>')).toBe('a\\|b\\<c\\>');
  });

  it('distinguishes clean complete vs clean truncated Markdown zero-issue messages', () => {
    const completeEmpty = exportReportToMarkdown(
      analyzeTree({ repository: REPO, entries: [], truncated: false })
    );
    expect(completeEmpty).toContain('No cross-platform filename or path compatibility issues');

    const partialEmpty = exportReportToMarkdown(
      analyzeTree({ repository: REPO, entries: [], truncated: true })
    );
    expect(partialEmpty).toContain('this scan is incomplete');
  });

  it('formats singular and plural entry counts accurately in Markdown exports', () => {
    const singularReport = analyzeTree({
      repository: REPO,
      entries: [
        { path: 'README.md', type: 'blob' },
        { path: 'src', type: 'tree' },
        { path: 'vendor/sub', type: 'commit' },
      ],
      truncated: false,
      analyzedAt: '2026-06-01T12:00:00.000Z',
    });

    const md = exportReportToMarkdown(singularReport);
    expect(md).toContain('- **Entries analyzed:** 3 (1 file, 1 directory, 1 submodule)');
  });

  it('generates safe report filenames even for unusual characters', () => {
    const report = analyzeTree({
      repository: { ...REPO, owner: '../evil', repo: 'my repo/1' },
      entries: [],
      truncated: false,
    });

    expect(buildReportFilename(report, 'json')).toBe('clonecheck-.._evil-my_repo_1-report.json');
    expect(buildReportFilename(report, 'md')).toBe('clonecheck-.._evil-my_repo_1-report.md');
  });
});
