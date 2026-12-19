# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.0] - 2026-12-19

### Fixed

- Word-boundary detection is now script-aware. Previously the matcher only
  handled Latin-script boundaries, so Cyrillic/Greek inputs matched inside
  unrelated words (`ракета` → Cancer, `левый` → Leo). Scripts written without
  spaces (Han, Hiragana, Katakana, Bopomofo, Thai, Lao, Khmer, Myanmar) now
  match without requiring word boundaries.
- `getZodiacSignFromDate` now reads the local calendar of a `Date` instead of
  `getUTCMonth`/`getUTCDate`, so locally constructed dates no longer drift a
  day in time zones behind UTC. See the README note before passing a
  UTC-parsed `Date`.

### Added

- ~130 additional Wikidata-verified sign names: `знак X` forms (ru), `برج X`
  forms and dialect variants (ar, fa), `מזל X` (he), `X burcu` (tr), `X राशि`
  (hi), Thai spelling variants, and native-script names for Gujarati, Tamil
  and Georgian, which previously listed only Latin transliterations.
- `ZODIAC_PER_LOCALE` and `ZodiacLocaleData` exports for reading the full
  dataset directly (also handy for AI agents).
- `DATA_SOURCES.md` — data provenance and verification policy.
- `scripts/wikidata-audit.mjs` — reproducible audit of every shipped name
  against Wikidata (CC0) labels and aliases.
- `llms.txt` for AI agents and README discovery sections (esm.sh quick try,
  sample names table).

### Removed

- Dead internal alias dataset (`src/data/aliases.ts`) — never read at runtime.
- The `mn` (Mongolian) locale: all 12 entries were corrupted machine
  transliterations. Mongolian data is welcome back once sourced from native
  Cyrillic Mongolian.

### Changed

- `package.json`: `sideEffects: false`, `./package.json` export, expanded
  keywords and description, shipped files now include `llms.txt`,
  `DATA_SOURCES.md` and `CHANGELOG.md`.
- Upgraded all dev dependencies: `@biomejs/biome` 2.6.11,
  `vitest` + `@vitest/coverage-v8` 5.1.2, `tsdown` 0.23.11,
  `typescript` 7.1.2. New Biome rules surfaced fixes in the docs demo;
  tsdown now also emits source maps next to the bundles.
- Updated the pinned package manager from pnpm 10.25.0 to pnpm 12.30.1.
  The lockfile now records the manager itself, and `pnpm-workspace.yaml`
  migrates to `allowBuilds` for esbuild. pnpm 12's default fresh-publish
  gate is left untouched: fresh installs pass once this morning's toolchain
  updates (tsdown 0.23.11 and friends) are 24h old — from 2026-12-20 09:06
  (HK) onward.

## [0.2.1]

- Initial curated dataset: 127 locales, name/date mapping, text scanning,
  locale filtering.

## [0.1.0]

- First release.
