# ADR-003: Honest Partial-Scan Reporting for Truncated GitHub Trees

- **Status:** Accepted
- **Date:** 2026-12-31

## Context

GitHub's `GET /repos/{owner}/{repo}/git/trees/{branch}?recursive=1` endpoint caps large responses (around 100,000 entries or ~7 MB) and signals truncation via `truncated: true`. Extreme repositories can also exceed response payload or timeout limits.

## Decision

When `truncated: true` is returned, CloneCheck:
1. Sets `report.scanStatus = 'partial'` and populates `truncationWarning`.
2. Maps every OS summary status to an explicit `incomplete-*` state (`incomplete-clear`, `incomplete-conditional`, or `incomplete-incompatible`) so an incomplete scan is **never** displayed with a green "No path issues" / verified badge.
3. Surfaces a prominent warning banner in the UI and embeds the warning into both JSON and Markdown exports.
4. Does **not** attempt recursive subtree crawling across hundreds of nested `git/trees/{sha}` requests in the browser.

## Alternatives Considered

1. **Client-side breadth-first subtree walking when truncated:** Would inspect more paths, but a repository large enough to trigger truncation typically has thousands of subdirectories—immediately exhausting the 60 req/hr unauthenticated GitHub rate limit mid-scan and leaving the user rate-limited for an hour.
2. **Hard-failing truncated trees with an error:** Honest, but throws away genuinely useful findings already detected in the returned prefix (as observed on `elastic/elasticsearch`, where 6 Windows `MAX_PATH` risks were surfaced from 48,771 scanned entries).

## Reasoning

Preserving partial findings while visibly refusing to mark the scan "complete" or "clear" maximizes utility without misleading developers or burning their GitHub API quota.

## Trade-offs

- Paths omitted after GitHub's truncation cutoff (such as `include/` and `net/` in `torvalds/linux`) are not analyzed in browser mode.

## Conditions for Revisiting

Revisit if CloneCheck introduces a local CLI companion that inspects local or bare Git trees directly without GitHub REST API payload caps.
