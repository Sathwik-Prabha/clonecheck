# Changelog

All notable changes to CloneCheck will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-31

### Added

- Decoupled TypeScript filesystem compatibility scanning engine (`src/engine/`) with zero React/DOM dependencies.
- Public GitHub REST API client (`repos` and recursive `git/trees` endpoints) with strict runtime validation, `credentials: 'omit'`, `referrerPolicy: 'no-referrer'`, `html_url` origin sanitization, and explicit handling for invalid URLs, private/missing repositories (404), primary and secondary rate limits (403/429 + `Retry-After`), empty repositories (409), malformed responses, network failures, `AbortSignal` cancellation, and truncated Git trees.
- Six modular compatibility rules:
  - Windows reserved device filenames (`windows-reserved-names`, including `COM¹`–`COM³` and `LPT¹`–`LPT³`)
  - Forbidden filename characters (`forbidden-characters`)
  - Case-insensitive file and directory collisions (`case-collisions`)
  - Trailing spaces and periods (`trailing-spaces-periods`)
  - Excessive path and segment lengths (`path-length`)
  - Unicode NFC/NFD normalization conflicts (`unicode-normalization`)
- Per-OS compatibility summaries for Windows, macOS, and Linux distinguishing confirmed problems from conditional risks and marking incomplete scans honestly.
- JSON and injection-escaped Markdown report exporters with download and clipboard copy support.
- Minimalist React + Tailwind CSS v4 interface with CloneCheck palette (`#111318`, `#F7F7F2`, `#10B981`, `#F59E0B`, `#EF4444`), original geometric logo mark, dark and light modes, synced `package.json` version display, expandable technical explanations, multi-dimensional issue filtering, keyboard navigation, and build-time CSP injection.
- Automated Vitest test suite (10 test files, 48 tests) covering synthetic repository trees, security regressions, GitHub API errors, and report exports.
- Persistent engineering documentation: `AGENTS.md`, `PROJECT_STATUS.md`, `docs/traceability.md`, ADRs in `docs/decisions/`, threat model in `SECURITY.md`, GitHub issue templates, and GitHub Actions CI workflow.
