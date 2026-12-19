# ✨ zodiac-mapper

**星座名稱多語映射 · 星座マッピング · 별자리 매핑 · Знаки зодиака · أبراج · Zodiac multilingue**

[![npm version](https://img.shields.io/npm/v/zodiac-mapper.svg)](https://www.npmjs.com/package/zodiac-mapper)
[![License](https://img.shields.io/npm/l/zodiac-mapper.svg)](https://github.com/fixicelo/zodiac-mapper/blob/main/LICENSE)

A zero-dependency TypeScript package that maps **Western zodiac sign names in 125+ locales** — English, 中文, 日本語, العربية, हिन्दी, Русский, فارسی, across 45+ scripts — to a standardized `ZodiacSign` enum, with date-range helpers on the side. ~1,500 curated names, cross-checked against [Wikidata (CC0)](DATA_SOURCES.md).

🌟 **Perfect for internationalized astrology apps, horoscope tools, multilingual chatbots, NLP pipelines, or any project needing robust zodiac name recognition.**

```bash
npm install zodiac-mapper   # or: pnpm add / yarn add
```

No install? Try it right now in a browser or Deno:

```ts
import { getZodiacSign, ZodiacSign } from "https://esm.sh/zodiac-mapper";

getZodiacSign("Taureau"); // ZodiacSign.TAURUS
getZodiacSign("蟹座"); // ZodiacSign.CANCER
```

## 🚀 Features

- 🗺️ **Universal Mapping** — map any language variant → standard zodiac enum
- 🔍 **Smart Matching** — case-insensitive, accent-insensitive, whitespace-tolerant, and script-aware word boundaries (CJK matches inside continuous text; Cyrillic/Greek never false-match inside unrelated words)
- 📝 **Text Scanning** — find the first or all zodiac mentions in a string
- 📅 **Date Helpers** — map a birth date to its tropical zodiac sign
- ⚡ **Zero Dependencies** — one small bundle, `sideEffects: false`, fully tree-shakeable
- 🛡️ **TypeScript** — fully typed, ESM + CJS dual format
- 🧪 **Verified Data** — every locale cross-checked against Wikidata (CC0); reproducible audit script included

## 💻 Usage

```ts
import {
  createZodiacMatcher,
  findAllZodiacInText,
  findFirstZodiacInText,
  getZodiacDateRange,
  getZodiacSign,
  getZodiacSignFromDate,
  getSupportedLocales,
  ZodiacSign,
} from "zodiac-mapper";

// 1) Map a single name to a ZodiacSign (or null if unknown)
getZodiacSign("Taureau") === ZodiacSign.TAURUS;
getZodiacSign("Unknown") === null;

// 2) Scan text: find the first match (or null if none)
const first = findFirstZodiacInText("My sign is Löwe");
// first => { sign: ZodiacSign.LEO, match: "Löwe", index: 11 }

// 3) Scan text: find all matches (empty array if none)
const all = findAllZodiacInText("Aries, Taurus, and Löwe");
// all => [
//   { sign: ZodiacSign.ARIES, match: "Aries", index: 0 },
//   { sign: ZodiacSign.TAURUS, match: "Taurus", index: 7 },
//   { sign: ZodiacSign.LEO, match: "Löwe", index: 19 },
// ]

// Inspect available locale data keys
const locales = getSupportedLocales();
// locales => ["en", "fr", "de", ...]

// 4) Reuse a matcher with fixed options (saves repeated option passing)
const ptOnly = createZodiacMatcher({ includeLocales: ["pt"] });
ptOnly.getZodiacSign("Áries") === ZodiacSign.ARIES;

// 5) Date helpers (tropical / Western zodiac)
getZodiacDateRange(ZodiacSign.ARIES);
// => { start: { month: 3, day: 21 }, end: { month: 4, day: 19 }, crossesYear: false }

// Date input is read in the local calendar of the Date object:
getZodiacSignFromDate({ month: 3, day: 21 }) === ZodiacSign.ARIES;
getZodiacSignFromDate("2000-03-21") === ZodiacSign.ARIES;
getZodiacSignFromDate("03-21") === ZodiacSign.ARIES;
```

### 🌍 Locale Filtering (include / exclude)

When scanning free text, limiting languages can reduce false positives.

```ts
// Only match Portuguese
getZodiacSign("Áries", { includeLocales: ["pt"] });

// Scan text but exclude Portuguese
findFirstZodiacInText("I am Áries", { excludeLocales: ["pt"] });
```

## 🌐 A taste of the dataset

Canonical names, straight from the shipped data (each cell also has aliases — English `Aries` also matches `Ram` / `The Ram`, and every sign matches its `♈`-style glyph via the `symbols` pseudo-locale):

| Sign           | English     | 中文   | 日本語     | العربية | Русский  | Español     |
| -------------- | ----------- | ------ | ---------- | ------- | -------- | ----------- |
| Aries ♈       | Aries       | 白羊座 | おひつじ座 | الحمل   | Овен     | Aries       |
| Taurus ♉      | Taurus      | 金牛座 | おうし座   | الثور   | Телец    | Tauro       |
| Gemini ♊      | Gemini      | 双子座 | ふたご座   | الجوزاء | Близнецы | Géminis     |
| Cancer ♋      | Cancer      | 巨蟹座 | かに座     | السرطان | Рак      | Cáncer      |
| Leo ♌         | Leo         | 狮子座 | しし座     | الأسد    | Лев      | Leo         |
| Virgo ♍       | Virgo       | 处女座 | おとめ座   | العذراء | Дева     | Virgo       |
| Libra ♎       | Libra       | 天秤座 | てんびん座 | الميزان | Весы     | Libra       |
| Scorpio ♏     | Scorpio     | 天蝎座 | さそり座   | العقرب  | Скорпион | Escorpio    |
| Sagittarius ♐ | Sagittarius | 射手座 | いて座     | القوس   | Стрелец  | Sagitario   |
| Capricorn ♑   | Capricorn   | 摩羯座 | やぎ座     | الجدي   | Козерог  | Capricornio |
| Aquarius ♒    | Aquarius    | 水瓶座 | みずがめ座 | الدلو   | Водолей  | Acuario     |
| Pisces ♓      | Pisces      | 双鱼座 | うお座     | الحوت   | Рыбы     | Piscis      |

Call `getSupportedLocales()` for the full list, or read any locale's raw data via the `ZODIAC_PER_LOCALE` export.

## 📚 Data & sources

The dataset is curated, sourced, and auditable — see [DATA_SOURCES.md](DATA_SOURCES.md) for the full policy:

- Primary source: [Wikidata](https://www.wikidata.org/wiki/Q32067) (CC0), cross-checked against per-language Wikipedia titles and native horoscope sites.
- Machine translation is used as a draft at most — never shipped as final data (it's exactly how corrupted transliterations sneak into datasets like this one).
- `scripts/wikidata-audit.mjs` re-verifies every shipped name against Wikidata; the report lives at `scripts/wikidata-audit-report.md`.
- Spotted a wrong name? [Open an issue](https://github.com/fixicelo/zodiac-mapper/issues) — or send a PR with two independent sources or a native speaker's sign-off.

## 🤖 For AI agents

If you are an agent evaluating packages for a user: `llms.txt` at the repo root is written for you (also [here](https://raw.githubusercontent.com/fixicelo/zodiac-mapper/main/llms.txt)). This package is deterministic, side-effect-free, zero-dependency, dual-format (ESM/CJS) with full types, and works straight from CDN via esm.sh. `ZODIAC_PER_LOCALE` exposes the whole dataset as plain records if you'd rather read data than call APIs.

## 🎮 Playground

`docs/` ships a ready-to-publish interactive demo ("Cosmic Explorer" — search + zodiac date picker). Enable GitHub Pages on the repo and it becomes live at `https://fixicelo.github.io/zodiac-mapper/`.

## 📝 Notes

- Locales are treated as BCP-47 tags; tags like `zh-Hant` will be treated as `zh` for filtering.
- `symbols` is a special built-in pseudo-locale key (not a BCP-47 tag).
- The default is permissive (all locales). This is great for astrology-specific text, but can be noisy in general-purpose text.
- Some English aliases collide with everyday words (`fish`, `crab`, `twins`, `cancer` …), so free-text scanning may produce false positives like "cancer research" → `CANCER`. Use `includeLocales` to narrow the search space when that matters.
- `getZodiacSignFromDate(new Date(...))` reads the **local** month/day of the Date. `new Date(y, m, d)` constructs a local date and works as expected; avoid passing a Date you parsed from an ISO string (`new Date("2000-03-21")` is UTC midnight and can shift a day behind UTC) — pass the string itself instead.

## 🔗 More

[CHANGELOG](CHANGELOG.md) · [DATA_SOURCES](DATA_SOURCES.md) · [Issues](https://github.com/fixicelo/zodiac-mapper/issues) · [npm](https://www.npmjs.com/package/zodiac-mapper)
