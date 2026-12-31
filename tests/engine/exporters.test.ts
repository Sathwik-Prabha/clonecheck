import { describe, expect, it } from 'vitest';
import { analyzeTree } from '../../src/engine/analyzeTree';
import {
  buildReportFilename,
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

    expect(md).toContain('# CloneCheck Compatibility Report: acme/demo-app');
    expect(md).toContain('Partial (Truncated Git Tree)');
    expect(md).toContain('Warning — Incomplete Scan');
    expect(md).toContain('| Windows |');
    expect(md).toContain('| macOS |');
    expect(md).toContain('| Linux |');
    expect(md).toContain('**Suggested fix:**');
    expect(md).toContain('## Notes & Limitations');
  });

  it('generates safe report filenames', () => {
    const report = analyzeTree({
      repository: REPO,
      entries: [],
      truncated: false,
    });

    expect(buildReportFilename(report, 'json')).toBe('clonecheck-acme-demo-app-report.json');
    expect(buildReportFilename(report, 'md')).toBe('clonecheck-acme-demo-app-report.md');
  });
});
