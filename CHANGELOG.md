# Changelog

All notable changes to CloneCheck will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-31

### Added

- Decoupled TypeScript filesystem compatibility scanning engine (`src/engine/`).
- Public GitHub REST API client (`repos` and recursive `git/trees` endpoints) with explicit handling for invalid URLs, private/missing repositories (404), rate limits (403/429), empty repositories (409), network failures, request cancellation, and truncated Git trees.
- Six modular compatibility rules:
  - Windows reserved device filenames (`windows-reserved-names`)
  - Forbidden filename characters (`forbidden-characters`)
  - Case-insensitive file and directory collisions (`case-collisions`)
  - Trailing spaces and periods (`trailing-spaces-periods`)
  - Excessive path and segment lengths (`path-length`)
  - Unicode NFC/NFD normalization conflicts (`unicode-normalization`)
- Per-OS compatibility summaries for Windows, macOS, and Linux distinguishing confirmed problems from conditional risks and marking incomplete scans honestly.
- JSON and Markdown report exporters with download and clipboard copy support.
- Responsive React + Tailwind CSS interface with dark and light modes, scanning stage progress, and multi-dimensional issue filtering.
- Automated Vitest test suite covering URL parsing, all six rules, tree aggregation, GitHub API error handling, and report exports.
- GitHub Actions CI workflow and open-source project documentation.
