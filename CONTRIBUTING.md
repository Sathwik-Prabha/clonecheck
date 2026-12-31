# Contributing to CloneCheck

Thank you for your interest in contributing to CloneCheck.

## Principles

1. **Keep the scanning engine decoupled from the UI.** Code inside `src/engine/` must remain pure TypeScript with zero React or browser-DOM dependencies so it can be tested and reused cleanly.
2. **Be accurate about filesystem semantics.** Clearly distinguish **confirmed** OS filename violations from **conditional** configuration-dependent risks. Avoid false guarantees that passing path checks means a repository will build or run.
3. **Never silently ignore incomplete scans.** Any partial or truncated Git tree must surface prominently to the user and in exported reports.
4. **No embedded credentials or file content downloads.** CloneCheck only queries repository metadata and Git tree listings from the public GitHub REST API.

## Development Workflow

1. Fork the repository and create a topic branch:
   ```bash
   git checkout -b feat/your-change
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Make your changes and add or update unit tests under `tests/`.
4. Verify all checks pass before opening a pull request:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```

## Adding a Compatibility Rule

1. Create a new rule file under `src/engine/rules/` implementing the `CompatibilityRule` interface from `src/engine/types.ts`.
2. Add the rule's identifier to `RuleId` in `src/engine/types.ts` and register it in `src/engine/rules/index.ts`.
3. Write synthetic repository tree tests in `tests/engine/<rule-name>.test.ts` covering:
   - True positives (including nested directories and deduplication behavior).
   - True negatives (safe lookalike names).
   - Accurate `certainty`, `severity`, and `platforms` classification.
4. Update `README.md` if the rule introduces new user-facing behavior or caveats.

## Pull Request Checklist

- [ ] Strict TypeScript check passes (`npm run typecheck`)
- [ ] All automated Vitest tests pass (`npm test`)
- [ ] Production static build succeeds (`npm run build`)
- [ ] New rules or edge cases include synthetic tree unit tests
- [ ] Documentation reflects any behavioral changes
