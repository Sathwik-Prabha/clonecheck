# ADR-002: Two-Dimensional Certainty Model (Confirmed Problems vs. Conditional Risks)

- **Status:** Accepted
- **Date:** 2026-12-31

## Context

Filesystem compatibility across Windows, macOS, and Linux is not binary. Some path patterns violate hard OS/kernel/Win32 rules on virtually every standard installation (e.g., `CON.txt` or trailing periods on Windows, NUL bytes, or >255-byte segments on ext4), whereas other patterns depend on volume formatting or Git configuration (e.g., default case-insensitive NTFS/APFS vs. case-sensitive APFS, Windows `MAX_PATH` 260-char limit vs. `LongPathsEnabled` + `core.longpaths`, or macOS APFS/HFS+ Unicode normalization).

## Decision

Model every `CompatibilityIssue` with two distinct dimensions:
- **`certainty`**: `'confirmed'` (hard OS/Win32/kernel path violation) vs. `'conditional'` (depends on filesystem or Git configuration).
- **`severity`**: `'error'` (high likelihood of broken checkout/data overwrite on default configurations) vs. `'warning'` (merge risk, tooling hazard, or boundary risk).

Per-OS summaries count confirmed problems and conditional risks separately and attach an explicit filesystem assumption note and global scope disclaimer.

## Alternatives Considered

1. **Single flat severity (`error` / `warning` / `info`):** Simpler UI, but blurs the line between impossible Win32 filenames (`NUL.md`) and configuration-dependent risks (`README.md` vs. `readme.md` on case-sensitive vs. case-insensitive volumes).
2. **Configurable target-filesystem matrix in the UI before scanning:** More precise for exotic mounts (e.g., Linux FAT32), but adds form friction for the 95% case of default Windows NTFS, macOS APFS, and Linux ext4.

## Reasoning

Separating `certainty` from `severity` keeps the UI uncluttered while giving developers honest, actionable signal—and avoids false guarantees or crying wolf when a user runs a customized filesystem configuration.

## Trade-offs

- Slightly more nuanced badge and summary semantics to communicate clearly in the UI and Markdown exports.
- Relies on clearly documenting default OS assumptions (NTFS/Win32, default APFS, ext4/XFS/Btrfs) so users on non-default mounts interpret conditional findings accurately.

## Conditions for Revisiting

Revisit if users consistently request custom target filesystem profiles (such as exFAT/FAT32 external drives, WSL drvfs mounts, or case-sensitive APFS presets).
