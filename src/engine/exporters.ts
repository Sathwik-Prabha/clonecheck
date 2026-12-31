import { sanitizeGitHubHtmlUrl } from './githubClient';
import { CompatibilityReport, OperatingSystem, OsCompatibilityStatus } from './types';

function formatOsStatusLabel(status: OsCompatibilityStatus): string {
  switch (status) {
    case 'clear':
      return 'No path issues detected';
    case 'conditional':
      return 'Conditional risks';
    case 'incompatible':
      return 'Confirmed issues';
    case 'incomplete-clear':
      return 'Incomplete scan (no issues in scanned portion)';
    case 'incomplete-conditional':
      return 'Incomplete scan (conditional risks found)';
    case 'incomplete-incompatible':
      return 'Incomplete scan (confirmed issues found)';
  }
}

/**
 * Replaces ASCII control characters (0x00–0x1F and 0x7F) with visible escape sequences
 * so untrusted repository filenames cannot break Markdown headings, lists, or code spans.
 */
function sanitizeControlChars(value: string): string {
  let result = '';
  for (const ch of value) {
    const code = ch.charCodeAt(0);
    if (code === 0x0a) {
      result += '\\n';
    } else if (code === 0x0d) {
      result += '\\r';
    } else if (code === 0x09) {
      result += '\\t';
    } else if (code <= 0x1f || code === 0x7f) {
      result += `\\x${code.toString(16).toUpperCase().padStart(2, '0')}`;
    } else {
      result += ch;
    }
  }
  return result;
}

/**
 * Safely wraps any string in a CommonMark inline code span using a backtick fence
 * longer than any contiguous backtick run inside the content.
 */
export function escapeMarkdownCode(value: string): string {
  const safe = sanitizeControlChars(value);
  let maxRun = 0;
  let currentRun = 0;

  for (const ch of safe) {
    if (ch === '`') {
      currentRun += 1;
      if (currentRun > maxRun) {
        maxRun = currentRun;
      }
    } else {
      currentRun = 0;
    }
  }

  const fence = '`'.repeat(maxRun + 1);
  const needsPadding =
    safe.startsWith('`') ||
    safe.endsWith('`') ||
    (safe.startsWith(' ') && safe.endsWith(' ') && safe.trim().length > 0);

  return needsPadding ? `${fence} ${safe} ${fence}` : `${fence}${safe}${fence}`;
}

/**
 * Escapes untrusted text for safe inline Markdown rendering, preventing raw HTML tags,
 * forged links/images, table cell breakouts, and heading/list injection.
 */
export function escapeMarkdownText(value: string): string {
  const safe = sanitizeControlChars(value);
  return safe.replace(/[\\`*_{}[\]()#+\-.!|<>]/g, (match) => `\\${match}`);
}

export function buildReportFilename(
  report: CompatibilityReport,
  extension: 'json' | 'md'
): string {
  const safeOwner = report.repository.owner.replace(/[^A-Za-z0-9._-]/g, '_') || 'owner';
  const safeRepo = report.repository.repo.replace(/[^A-Za-z0-9._-]/g, '_') || 'repo';
  return `clonecheck-${safeOwner}-${safeRepo}-report.${extension}`;
}

export function exportReportToJson(report: CompatibilityReport): string {
  return `${JSON.stringify(report, null, 2)}\n`;
}

export function exportReportToMarkdown(report: CompatibilityReport): string {
  const lines: string[] = [];
  const safeHtmlUrl = sanitizeGitHubHtmlUrl(
    report.repository.htmlUrl,
    report.repository.owner,
    report.repository.repo
  );

  lines.push(`# CloneCheck Compatibility Report: ${escapeMarkdownText(report.repository.fullName)}`);
  lines.push('');
  lines.push(`- **Repository:** <${safeHtmlUrl}>`);
  lines.push(`- **Default branch:** ${escapeMarkdownCode(report.repository.defaultBranch)}`);
  lines.push(
    `- **Scan status:** ${
      report.scanStatus === 'complete' ? 'Complete' : 'Partial (Truncated Git Tree)'
    }`
  );
  lines.push(
    `- **Entries analyzed:** ${report.stats.totalEntries} (${report.stats.fileCount} ${
      report.stats.fileCount === 1 ? 'file' : 'files'
    }, ${report.stats.directoryCount} ${
      report.stats.directoryCount === 1 ? 'directory' : 'directories'
    }${
      report.stats.submoduleCount > 0
        ? `, ${report.stats.submoduleCount} ${
            report.stats.submoduleCount === 1 ? 'submodule' : 'submodules'
          }`
        : ''
    })`
  );
  lines.push(`- **Analyzed at:** ${escapeMarkdownCode(report.stats.analyzedAt)}`);
  lines.push('');

  if (report.truncated && report.truncationWarning) {
    lines.push(`> **Warning — Incomplete Scan:** ${report.truncationWarning}`);
    lines.push('');
  }

  lines.push('## Operating System Summary');
  lines.push('');
  lines.push('| Operating System | Status | Confirmed Issues | Conditional Risks |');
  lines.push('| --- | --- | ---: | ---: |');

  const osOrder: readonly OperatingSystem[] = ['windows', 'macos', 'linux'];
  for (const os of osOrder) {
    const summary = report.summaries[os];
    lines.push(
      `| ${summary.label} | ${formatOsStatusLabel(summary.status)} | ${summary.confirmedCount} | ${summary.conditionalCount} |`
    );
  }
  lines.push('');

  lines.push(`## Detected Issues (${report.issues.length})`);
  lines.push('');

  if (report.issues.length === 0) {
    if (report.truncated) {
      lines.push(
        'No path compatibility issues were detected in the scanned portion of the repository, **but the Git tree was truncated by GitHub and this scan is incomplete**.'
      );
    } else {
      lines.push('No cross-platform filename or path compatibility issues were detected.');
    }
    lines.push('');
  } else {
    for (let i = 0; i < report.issues.length; i += 1) {
      const issue = report.issues[i];
      if (!issue) continue;

      const certaintyLabel =
        issue.certainty === 'confirmed' ? 'Confirmed problem' : 'Conditional risk';
      const platformsLabel = issue.platforms
        .map((p) => report.summaries[p].label)
        .join(', ');

      lines.push(
        `### ${i + 1}. [${certaintyLabel} / ${issue.severity.toUpperCase()}] ${escapeMarkdownText(issue.summary)}`
      );
      lines.push('');
      lines.push(`- **Rule:** ${escapeMarkdownText(issue.ruleName)} (${escapeMarkdownCode(issue.ruleId)})`);
      lines.push(`- **Affected OS:** ${platformsLabel}`);
      lines.push(`- **Path:** ${escapeMarkdownCode(issue.path)}`);

      if (issue.relatedPaths && issue.relatedPaths.length > 1) {
        lines.push(
          `- **Colliding paths:** ${issue.relatedPaths.map(escapeMarkdownCode).join(', ')}`
        );
      }

      lines.push(`- **Explanation:** ${escapeMarkdownText(issue.explanation)}`);
      lines.push(`- **Suggested fix:** ${escapeMarkdownText(issue.suggestedFix)}`);
      lines.push('');
    }
  }

  lines.push('## Notes & Limitations');
  lines.push('');
  lines.push(report.disclaimer);
  lines.push('');
  lines.push(`_Generated by CloneCheck (schema v${report.schemaVersion})._`);
  lines.push('');

  return lines.join('\n');
}
