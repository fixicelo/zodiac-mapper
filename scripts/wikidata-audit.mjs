#!/usr/bin/env node
/**
 * Audits the zodiac name data in src/data/languages.ts against Wikidata.
 *
 * Wikidata is the primary reference source for this package: it is CC0
 * (safe to incorporate), human-curated, and its 12 zodiac-sign entities
 * carry labels and aliases in 100+ languages.
 *
 * Sign entities are resolved via the English Wikipedia REST API
 * (`Aries (astrology)` → wikibase item), then all labels/aliases are
 * fetched in one call. For every (locale, sign) pair we ship, the script
 * checks whether Wikidata has a label for that language and, if so,
 * whether one of our names matches it. Mismatches are candidates for
 * review — not automatic fixes, since Wikidata sometimes prefers
 * encyclopedic names over the colloquial forms users actually type
 * (see DATA_SOURCES.md).
 *
 * Usage: pnpm build && node scripts/wikidata-audit.mjs
 * Output: scripts/wikidata-audit-report.md + console summary.
 */
import { writeFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { ZODIAC_PER_LOCALE, ZodiacSign } from "../dist/index.mjs";

const API = "https://www.wikidata.org/w/api.php";
const REST = "https://en.wikipedia.org/api/rest_v1/page/summary";
const HEADERS = {
  "User-Agent":
    "zodiac-mapper-data-audit/0.1 (github.com/fixicelo/zodiac-mapper)",
};
const EN_NAMES = {
  [ZodiacSign.ARIES]: "Aries",
  [ZodiacSign.TAURUS]: "Taurus",
  [ZodiacSign.GEMINI]: "Gemini",
  [ZodiacSign.CANCER]: "Cancer",
  [ZodiacSign.LEO]: "Leo",
  [ZodiacSign.VIRGO]: "Virgo",
  [ZodiacSign.LIBRA]: "Libra",
  [ZodiacSign.SCORPIO]: "Scorpio",
  [ZodiacSign.SAGITTARIUS]: "Sagittarius",
  [ZodiacSign.CAPRICORN]: "Capricorn",
  [ZodiacSign.AQUARIUS]: "Aquarius",
  [ZodiacSign.PISCES]: "Pisces",
};
const SIGNS = Object.values(ZodiacSign);

// Same spirit as normalizeName(): case- and diacritic-insensitive comparison.
const norm = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/\s+/g, " ")
    .trim();

const fetchJson = async (url, attempt = 0) => {
  const res = await fetch(url, { headers: HEADERS });
  if (res.status === 429 && attempt < 3) {
    const wait = 2000 * (attempt + 1);
    console.log(`  (rate limited; waiting ${wait}ms)`);
    await sleep(wait);
    return fetchJson(url, attempt + 1);
  }
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
};

// --- 1. Resolve the 12 sign entities via English Wikipedia sitelinks ------
console.log("Resolving zodiac sign entities via en.wikipedia REST API…\n");
const ids = {};
for (const sign of SIGNS) {
  const title = `${EN_NAMES[sign]}_(astrology)`;
  const data = await fetchJson(`${REST}/${title}`);
  if (data.type === "https://mediawiki.org/wiki/HyperSwitch/errors/not_found") {
    console.error(`${sign}: article "${title}" not found`);
    continue;
  }
  console.log(
    `${sign.padEnd(12)} ${data.wikibase_item}  "${data.title}" — ${data.description ?? ""}`,
  );
  ids[sign] = data.wikibase_item;
  await sleep(250);
}
const uniqueIds = new Set(Object.values(ids));
if (ids.ARIES == null || uniqueIds.size !== SIGNS.length) {
  console.error(
    "\nEntity resolution incomplete (missing or duplicate ids) — aborting so the report cannot be built on wrong entities.",
  );
  process.exit(1);
}

// --- 2. Fetch all labels + aliases for the 12 entities -------------------
console.log("\nFetching labels and aliases…");
const entitiesData = await fetchJson(
  `${API}?${new URLSearchParams({
    action: "wbgetentities",
    ids: [...uniqueIds].join("|"),
    props: "labels|aliases",
    format: "json",
  }).toString()}`,
);
const bySign = {};
for (const [sign, id] of Object.entries(ids)) {
  const ent = entitiesData.entities[id];
  if (!ent) continue;
  bySign[sign] = { labels: ent.labels ?? {}, aliases: ent.aliases ?? {} };
}

// --- 3. Compare against our data ------------------------------------------
const ourLocales = Object.keys(ZODIAC_PER_LOCALE).filter(
  (k) => k !== "symbols",
);
const mismatchRows = [];
const aliasOnlyRows = [];
let checked = 0;
let matched = 0;
const noWdCoverage = [];

for (const locale of ourLocales) {
  const wdKey = locale.toLowerCase();
  let localeHasAnyLabel = false;
  for (const sign of SIGNS) {
    const { labels, aliases } = bySign[sign];
    const label = labels[wdKey]?.value;
    const wdAliases = aliases[wdKey]?.map((a) => a.value) ?? [];
    if (label == null) continue;
    localeHasAnyLabel = true;
    checked += 1;

    const ourNames = ZODIAC_PER_LOCALE[locale][sign] ?? [];
    const ourNorms = new Set(ourNames.map(norm));
    if (ourNorms.has(norm(label))) {
      matched += 1;
    } else {
      mismatchRows.push({
        locale,
        sign,
        wd: label,
        ours: ourNames.join(" | ") || "(none)",
        wdAliases: wdAliases.join(", "),
      });
    }
    for (const alias of wdAliases) {
      if (!ourNorms.has(norm(alias))) {
        aliasOnlyRows.push({ locale, sign, alias });
      }
    }
  }
  if (!localeHasAnyLabel) noWdCoverage.push(locale);
}

// --- 4. Report -------------------------------------------------------------
const report = [
  "# Wikidata audit report",
  "",
  `Generated: ${new Date().toISOString()}`,
  `Entities: ${SIGNS.map((s) => `${EN_NAMES[s]}=${ids[s]}`).join(", ")}`,
  "",
  "Comparison is case- and diacritic-insensitive. A mismatch means Wikidata",
  "has a label we do not list — a candidate for human review, not an",
  "automatic fix (Wikidata may prefer encyclopedic names; see DATA_SOURCES.md).",
  "",
  `Locales audited: ${ourLocales.length} (symbols pseudo-locale excluded)`,
  `Labels compared: ${checked} · matched: ${matched} · mismatched: ${mismatchRows.length}`,
  `Locales with no Wikidata label coverage: ${noWdCoverage.length ? noWdCoverage.join(", ") : "none"}`,
  "",
  "## Label mismatches",
  "",
  "| Locale | Sign | Wikidata label | Our names | Wikidata aliases |",
  "| --- | --- | --- | --- | --- |",
  ...mismatchRows.map(
    (r) => `| ${r.locale} | ${r.sign} | ${r.wd} | ${r.ours} | ${r.wdAliases} |`,
  ),
  "",
  "## Wikidata aliases we do not list (possible missing variants)",
  "",
  "| Locale | Sign | Alias |",
  "| --- | --- | --- |",
  ...aliasOnlyRows.map((r) => `| ${r.locale} | ${r.sign} | ${r.alias} |`),
  "",
].join("\n");

await writeFile(new URL("./wikidata-audit-report.md", import.meta.url), report);

console.log(`\nLocales audited: ${ourLocales.length}`);
console.log(
  `Labels compared: ${checked} · matched: ${matched} · MISMATCHED: ${mismatchRows.length}`,
);
console.log(`Alias-only candidates: ${aliasOnlyRows.length}`);
console.log(
  `Locales richer than Wikidata (no label coverage there): ${noWdCoverage.length}`,
);
console.log("\nTop label mismatches:");
for (const r of mismatchRows.slice(0, 25)) {
  console.log(
    `  ${r.locale} ${r.sign.padEnd(12)} wd="${r.wd}"  ours=[${r.ours}]`,
  );
}
if (mismatchRows.length > 25) {
  console.log(
    `  … and ${mismatchRows.length - 25} more (full table in scripts/wikidata-audit-report.md)`,
  );
}
console.log("\nFull report: scripts/wikidata-audit-report.md");
