import { GitTreeEntry } from '../types';

export interface PathNode {
  /** Full repository-relative path of this node (e.g., `src/utils` or `src/utils/index.ts`). */
  readonly path: string;
  /** Final segment name (e.g., `utils` or `index.ts`). */
  readonly segment: string;
  /** Whether this node represents a directory (explicit `tree` or implied parent of a child path). */
  readonly isDirectory: boolean;
  /** Whether this node represents a file or submodule entry. */
  readonly isFile: boolean;
}

/**
 * Expands a list of Git tree entries into unique cumulative path nodes so every
 * directory segment and file segment is inspected exactly once, even if the input
 * omits explicit parent `tree` entries.
 */
export function extractUniquePathNodes(entries: readonly GitTreeEntry[]): PathNode[] {
  const nodes = new Map<string, { segment: string; isDirectory: boolean; isFile: boolean }>();

  for (const entry of entries) {
    const cleanPath = entry.path.replace(/^\/+/, '');
    if (!cleanPath) {
      continue;
    }

    const parts = cleanPath.split('/');
    let cumulative = '';

    for (let i = 0; i < parts.length; i += 1) {
      const segment = parts[i];
      if (segment === undefined) {
        continue;
      }

      cumulative = i === 0 ? segment : `${cumulative}/${segment}`;
      const isLast = i === parts.length - 1;
      const isDir = !isLast || entry.type === 'tree';
      const isFile = isLast && entry.type !== 'tree';

      const existing = nodes.get(cumulative);
      if (existing) {
        existing.isDirectory = existing.isDirectory || isDir;
        existing.isFile = existing.isFile || isFile;
      } else {
        nodes.set(cumulative, {
          segment,
          isDirectory: isDir,
          isFile,
        });
      }
    }
  }

  return Array.from(nodes.entries()).map(([path, info]) => ({
    path,
    segment: info.segment,
    isDirectory: info.isDirectory,
    isFile: info.isFile,
  }));
}

const utf8Encoder = new TextEncoder();

export function utf8ByteLength(value: string): number {
  return utf8Encoder.encode(value).length;
}

/**
 * Deterministic path comparator pinned to `en-US` with a code-unit tie-breaker
 * so ordering never depends on host locale or input array order (including NFC vs. NFD pairs).
 */
export function comparePaths(a: string, b: string): number {
  const localeDiff = a.localeCompare(b, 'en-US');
  if (localeDiff !== 0) {
    return localeDiff;
  }
  return a < b ? -1 : a > b ? 1 : 0;
}
