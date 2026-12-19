# Data sources & verification policy

This package ships ~1,500 zodiac sign names across 125+ locales. Data quality
is the product, so every name has a story. This document explains where the
names come from, how they are verified, and what a new contribution needs to
be accepted.

## Source hierarchy

We treat sources in this order of trust:

1. **Wikidata** (primary, CC0) — the 12 zodiac sign entities
   ([Aries Q32067](https://www.wikidata.org/wiki/Q32067) …
   [Pisces Q1254190](https://www.wikidata.org/wiki/Q1254190)) carry
   human-curated labels and aliases in 100+ languages. CC0 means the data can
   be incorporated without licensing contamination.
2. **Per-language Wikipedia article titles** — the encyclopedic canonical name
   (e.g. `ru` → «Овен», `ja` → 「牡羊座」). Used as a cross-check for #1.
3. **Native horoscope / astrology sites per locale** — the de facto ground
   truth for what users actually type: colloquial short forms (`Рак`,
   `برج الحمل`, `X burcu`, `मेष राशि`). Verify against them; never copy their
   tables verbatim.
4. **Machine translation (DeepL, Google, LLMs)** — **draft-only**. MT is fine
   for bootstrapping a missing locale, but it is never accepted as final data
   because:
   - the disease/sign ambiguity (`Cancer` → 症状 vs 巨蟹座),
   - the sign/constellation split (`ja` sign is 牡羊座, constellation is
     おひつじ座 — a naive translation silently picks one),
   - MT of transliterations produces exactly the corrupted strings that were
     removed from this package (`"Ĥoniny ord"`-style junk).

A new locale PR needs either a native speaker's sign-off or agreement of at
least two independent sources from tiers 1–3. MT-only PRs are closed.

## Verification tooling

`scripts/wikidata-audit.mjs` compares every shipped name against the Wikidata
labels/aliases of the 12 sign entities:

```bash
pnpm build && node scripts/wikidata-audit.mjs
```

It writes `scripts/wikidata-audit-report.md` with three buckets: matched
names, label mismatches (Wikidata has a name we do not list), and
possible missing variants (Wikidata aliases we do not list).

**A mismatch is a review candidate, not an automatic fix.** Wikidata
sometimes prefers encyclopedic over colloquial forms, and occasionally its
label is simply worse than ours (e.g. it labels Ukrainian Capricorn
«Козоріг» while the standard spelling is «Козеріг», which we already ship).

## Current data status

- 126 locales (incl. the `symbols` pseudo-locale).
- High-traffic locales (en, zh, ja, ru, de, fr, es, pt, it …) are
  double-sourced and stable.
- 2026-12 audit round: ~130 names adopted from Wikidata after review —
  standard full forms for Arabic (برج X), Hebrew (מזל X), Turkish (X burcu),
  Persian (برج X), Hindi (X राशि), Russian (знак X), Thai variant spellings,
  and native-script names for Gujarati, Tamil and Georgian, which previously
  listed only Latin transliterations.
- Known removed data: the `mn` locale (all 12 entries were corrupted machine
  transliterations) and six broken Thai transliterations. Mongolian data is
  welcome back once sourced from native Cyrillic Mongolian.
- Pending review (deferred on purpose, see the audit report): the `X राशि`
  pattern for ne/bn/or/si/te/mr; native-script additions for ur/ps/ckb/sd;
  dialect variants (cy, fy, lb, ga); Wikidata forms that still carry
  disambiguation parentheses (`Virgo (astrologi)`) or belong to dead
  languages (la, sa).

## Why some locales have no Wikidata cross-check

42 of our locales have no Wikidata labels at all (see the audit report for
the list) — our data is the richer source there. That is fine, but it means
those locales should ideally get native-speaker review before being
advertised as verified.
