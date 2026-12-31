# CloneCheck

**Check cross-platform Git repository compatibility before cloning.**

**[Try the live demo](https://sathwik-prabha.github.io/clonecheck/)**

A repository that works on one operating system can fail to check out on another because of reserved filenames, forbidden characters, case-insensitive collisions, trailing spaces or periods, excessive path lengths, or Unicode normalization conflicts. CloneCheck helps you spot those path problems before you clone.

**How it works:** paste a public GitHub repository reference, scan its default-branch file tree, and review the per-OS findings for Windows, macOS, and Linux.

CloneCheck is a lightweight, client-side open-source developer tool that analyzes public GitHub repositories for cross-platform filesystem compatibility problems **before** you clone them.

Using only the public GitHub REST API (`repos` and recursive `git/trees` endpoints), CloneCheck inspects every file and directory path on a repository's default branch without cloning the repository, downloading file contents, executing code, or requiring API credentials.

## Why CloneCheck Exists

Repositories authored on Linux or macOS frequently contain paths that silently break or fail to check out on Windows (or vice versa): reserved Win32 device names like `CON` or `nul.txt`, forbidden characters like `:` or `?`, trailing dots or spaces, case-insensitive collisions (`README.md` vs. `readme.md`), paths exceeding legacy `MAX_PATH` limits, and NFC/NFD Unicode normalization conflicts.

CloneCheck surfaces these issues upfront, clearly separating **confirmed filename violations** from **conditional filesystem-configuration risks**, explains why each problem happens, suggests concrete fixes, and exports structured reports in JSON and Markdown.

## Features

- **Zero-download inspection:** Fetches only the repository's default branch metadata and recursive Git tree (`credentials: 'omit'`, `referrerPolicy: 'no-referrer'`).
- **Six modular compatibility rules:**
  1. **Windows Reserved Filenames** (`CON`, `PRN`, `AUX`, `NUL`, `COM1`–`COM9`/`COM¹`–`COM³`, `LPT1`–`LPT9`/`LPT¹`–`LPT³`, with or without extensions, case-insensitively).
  2. **Forbidden Filename Characters** (`< > : " \ | ? *` and ASCII control characters `0x00`–`0x1F` on Windows; `:` Finder/HFS+ translation risk on macOS; control characters on POSIX; NUL bytes across all platforms).
  3. **Case-Insensitive Collisions** (file-to-file, directory-to-directory, and file-to-directory collisions on default case-insensitive Windows NTFS and macOS APFS).
  4. **Trailing Spaces & Periods** (path segments ending with spaces or `.` that Windows Win32 APIs strip or reject).
  5. **Excessive Path Lengths** (hard 255-byte / 255-UTF-16-unit single-segment limits; conditional Windows `MAX_PATH` 260-char risks; macOS 1024-byte and Linux 4096-byte `PATH_MAX` thresholds).
  6. **Unicode Normalization Conflicts** (direct NFC/NFD canonical collisions, combined case+normalization collisions, and non-NFC decomposed path segments).
- **Confirmed vs. Conditional distinction:** Every finding specifies whether it violates a hard OS filename rule (`confirmed`) or depends on local filesystem / Git configuration (`conditional`).
- **Honest failure & truncation handling:** Handles invalid URLs, private or missing repositories (HTTP 404), primary and secondary GitHub API rate limits (HTTP 403/429 with `Retry-After` / reset time), empty repositories (HTTP 409), malformed responses, scan cancellation, network failures, and truncated Git trees (`truncated: true`). Incomplete scans are **never** reported as fully successful.
- **Safe report exports:** Download full reports in JSON (`schemaVersion: 1.0.0`) or injection-escaped Markdown, or copy Markdown directly to the clipboard.
- **Minimalist, accessible static UI:** Dark and light modes, OS summary cards, expandable technical explanations, multi-dimensional issue filtering, keyboard navigation, production CSP hardening, and zero backend infrastructure.

## Installation

### Prerequisites

- Node.js 20+ (tested with Node 22 / 26)
- npm 10+

### Setup

```bash
git clone <your-fork-or-repo-url>
cd clonecheck
npm install
```

### Development & Verification Commands

```bash
# Start local development server
npm run dev

# Run strict TypeScript type check
npm run typecheck

# Run automated Vitest test suite
npm test

# Build static production bundle (outputs to dist/)
npm run build

# Preview production build locally
npm run preview
```

## Usage Examples

### Web Interface

1. Launch the app (`npm run dev` or deploy `dist/` to any static host).
2. Enter a public GitHub repository reference in any of these formats:
   - `https://github.com/owner/repository`
   - `https://github.com/owner/repository.git`
   - `git@github.com:owner/repository.git`
   - `ssh://git@github.com/owner/repository.git`
   - `owner/repository`

   SSH inputs are normalized locally into public HTTPS GitHub REST API metadata requests; CloneCheck never initiates SSH connections or clones repositories.
3. Review per-OS compatibility summaries (**Windows**, **macOS**, **Linux**), filter findings by OS, certainty, rule, or path substring, and export the report as JSON or Markdown.

### Programmatic Engine Usage

The scanning engine in `src/engine/` has zero React or DOM dependencies and can be invoked directly in TypeScript/JavaScript tooling or custom tests:

```ts
import {
  analyzeTree,
  exportReportToMarkdown,
  scanGitHubRepository,
  type GitTreeEntry,
} from './src/engine';

// 1. Scan a live public GitHub repository
const liveReport = await scanGitHubRepository('https://github.com/vitejs/vite');
console.log(liveReport.scanStatus, liveReport.summaries.windows);

// 2. Analyze a synthetic Git tree offline
const syntheticEntries: GitTreeEntry[] = [
  { path: 'docs/con.txt', type: 'blob' },
  { path: 'README.md', type: 'blob' },
  { path: 'readme.md', type: 'blob' },
];

const report = analyzeTree({
  repository: {
    owner: 'example',
    repo: 'sample',
    fullName: 'example/sample',
    htmlUrl: 'https://github.com/example/sample',
    defaultBranch: 'main',
    description: null,
    treeSha: 'synthetic',
  },
  entries: syntheticEntries,
  truncated: false,
});

console.log(exportReportToMarkdown(report));
```

## Architecture

CloneCheck separates its pure analysis engine from the React user interface:

```text
src/
├── engine/                     # Pure TypeScript engine (no React/DOM imports)
│   ├── types.ts                # Strict domain types, error codes, report schema
│   ├── parseRepoUrl.ts         # GitHub URL parser & validator
│   ├── githubClient.ts         # Public GitHub REST API client & error classifier
│   ├── analyzeTree.ts          # Rule runner, OS summary aggregation, truncation handling
│   ├── exporters.ts            # JSON and Markdown report serializers
│   ├── index.ts                # High-level scanGitHubRepository() & public exports
│   └── rules/                  # Modular, extensible compatibility rules
│       ├── index.ts            # Default rule registry
│       ├── pathUtils.ts        # Shared path segmentation & UTF-8 byte-length utilities
│       ├── windowsReservedNames.ts
│       ├── forbiddenCharacters.ts
│       ├── trailingSpacesPeriods.ts
│       ├── caseCollisions.ts
│       ├── pathLength.ts
│       └── unicodeNormalization.ts
├── components/                 # Focused, accessible React UI components
├── hooks/                      # Theme persistence & scanner state hooks
├── App.tsx                     # Top-level layout & filter coordination
└── main.tsx                    # Vite React entrypoint
tests/
└── engine/                     # Automated Vitest suite using synthetic trees & mocked APIs
```

### Extending Compatibility Rules

Every rule implements `CompatibilityRule`:

```ts
export interface CompatibilityRule {
  readonly id: RuleId;
  readonly name: string;
  readonly description: string;
  analyze(entries: readonly GitTreeEntry[]): CompatibilityIssue[];
}
```

Custom rule sets can be passed via `analyzeTree({ ..., rules })` or `scanGitHubRepository(url, { rules })`.

## Limitations

- **Path analysis only:** Passing CloneCheck does **not** guarantee that a repository will build, test, or run on a target operating system. Symlinks, Git submodules, line endings (`CRLF`/`LF`), POSIX file permissions, native binaries, and OS-specific toolchains are outside scope.
- **Public repositories only:** CloneCheck makes unauthenticated browser requests to `https://api.github.com` and embeds no credentials. Private repositories return HTTP 404 and cannot be inspected.
- **GitHub API rate limits:** Unauthenticated GitHub REST API requests are limited to 60 requests per hour per IP address (each scan uses 2 requests).
- **Truncated Git trees:** Very large repositories (such as monorepos or the Linux kernel) exceed GitHub's recursive Git Trees API response cap (`truncated: true`). CloneCheck reports these scans as **partial** and refuses to mark any OS as fully verified.
- **Filesystem configuration variance:** Default OS assumptions (case-insensitive Windows NTFS and macOS APFS, case-sensitive Linux ext4, legacy Windows `MAX_PATH`) can differ on customized volumes (e.g., case-sensitive APFS, NTFS per-directory case sensitivity, Windows `LongPathsEnabled`, or Linux mounts on FAT32/exFAT/WSL).

## Documentation & Governance

- [AGENTS.md](./AGENTS.md) — Durable engineering, security, Git, and verification rules.
- [PROJECT_STATUS.md](./PROJECT_STATUS.md) — Current implementation state, verification evidence, and next actions.
- [docs/traceability.md](./docs/traceability.md) — Requirement-to-implementation and verification traceability matrix.
- [docs/decisions/](./docs/decisions/) — Architecture Decision Records (ADRs).
- [CONTRIBUTING.md](./CONTRIBUTING.md) — Contribution workflow and rule authoring guide.
- [SECURITY.md](./SECURITY.md) — Security model, threat model, and vulnerability reporting.

## License

Released under the [MIT License](./LICENSE).
