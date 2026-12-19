import type { ZodiacLocaleData } from "./data/languages";
import { ZODIAC_PER_LOCALE } from "./data/languages";
import { normalizeName } from "./utils/normalization";
import type { ZodiacSign } from "./ZodiacSign";

export interface ZodiacMatcherOptions {
  /**
   * Locales to include (generally BCP-47 tags). If omitted, all locales are included.
   * Note: `symbols` is a special built-in pseudo-locale key (not a BCP-47 tag).
   * Examples: ["en"], ["ja"], ["zh"], ["fil"], ["symbols"].
   */
  includeLocales?: string[];
  /**
   * Locales to exclude (generally BCP-47 tags). Applied after includeLocales.
   * Note: `symbols` is a special built-in pseudo-locale key (not a BCP-47 tag).
   */
  excludeLocales?: string[];
}

// Cache for the reverse map(s) (Normalized Alias -> ZodiacSign)
const reverseMapCache = new Map<string, Map<string, ZodiacSign>>();

// Cache for the search regex(es)
const searchRegexCache = new Map<string, RegExp>();

/**
 * A fully resolved locale filter: the data subset plus the cache key shared by
 * the reverse-map and regex caches. Resolving once up front lets
 * `createZodiacMatcher` skip repeated locale canonicalization on every call.
 */
interface ResolvedLocaleFilter {
  cacheKey: string;
  localeData: Record<string, ZodiacLocaleData>;
}

function resolveLocaleFilter(
  options?: ZodiacMatcherOptions,
): ResolvedLocaleFilter {
  return {
    cacheKey: getLocaleFilterCacheKey(options),
    localeData: getLocaleDataForOptions(options),
  };
}

/**
 * Builds the reverse map for O(1) lookup.
 * Maps normalized aliases to ZodiacSign.
 */
function getReverseMap(filter: ResolvedLocaleFilter): Map<string, ZodiacSign> {
  const cached = reverseMapCache.get(filter.cacheKey);
  if (cached) return cached;

  const map = new Map<string, ZodiacSign>();
  for (const signMap of Object.values(filter.localeData)) {
    for (const [sign, aliases] of Object.entries(signMap)) {
      for (const alias of aliases) {
        const normalized = normalizeName(alias);
        if (normalized) {
          map.set(normalized, sign as ZodiacSign);
        }
      }
    }
  }

  reverseMapCache.set(filter.cacheKey, map);
  return map;
}

/**
 * Builds the regex for searching zodiac signs in text.
 * Includes both original and normalized forms to support accent-insensitive matching.
 */
function getSearchRegex(filter: ResolvedLocaleFilter): RegExp {
  const cached = searchRegexCache.get(filter.cacheKey);
  if (cached) return cached;

  const terms = new Set<string>();
  const addAliases = (aliases: string[]) => {
    for (const alias of aliases) {
      if (!alias) continue;
      terms.add(alias.trim());
      terms.add(normalizeName(alias));
    }
  };

  for (const signMap of Object.values(filter.localeData)) {
    for (const aliases of Object.values(signMap)) {
      addAliases(aliases);
    }
  }

  // Sort by length descending to match longest terms first
  const sortedTerms = Array.from(terms).sort((a, b) => b.length - a.length);

  // Escape regex special characters
  const escapedTerms = sortedTerms.map((term) =>
    term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  );

  // Note: keep the regex permissive, then apply a boundary check for Latin-like
  // matches after the fact (to avoid partial matches like "Leo" in "Leopard").

  const pattern = escapedTerms.join("|");
  // We use 'i' flag for case insensitivity.
  const regex = new RegExp(pattern, "gi");
  searchRegexCache.set(filter.cacheKey, regex);
  return regex;
}

/**
 * Returns the ZodiacSign for a given name (case-insensitive, accent-insensitive).
 * @param name The name to look up (e.g. "Aries", "Bélier", "白羊座")
 * @returns The ZodiacSign enum or null if not found.
 */
export function getZodiacSign(
  name: string,
  options?: ZodiacMatcherOptions,
): ZodiacSign | null {
  if (!name) return null;
  const normalized = normalizeName(name);
  const map = getReverseMap(resolveLocaleFilter(options));
  return map.get(normalized) ?? null;
}

export interface ZodiacMatcher {
  getZodiacSign(name: string): ZodiacSign | null;
  findFirstZodiacInText(text: string): ZodiacMatch | null;
  findAllZodiacInText(text: string): ZodiacMatch[];
}

/**
 * Creates a matcher bound to a specific set of options.
 * Useful when you repeatedly scan text with the same locale filtering configuration.
 */
export function createZodiacMatcher(
  options?: ZodiacMatcherOptions,
): ZodiacMatcher {
  // Resolve the locale filter once so repeated calls skip re-canonicalizing,
  // re-sorting, and re-building the cache key on every invocation.
  const filter = resolveLocaleFilter(options);
  return {
    getZodiacSign: (name) => {
      if (!name) return null;
      const normalized = normalizeName(name);
      return getReverseMap(filter).get(normalized) ?? null;
    },
    findFirstZodiacInText: (text) =>
      findZodiacMatchesInText(text, filter, 1)[0] ?? null,
    findAllZodiacInText: (text) => findZodiacMatchesInText(text, filter),
  };
}

/** Returns all locale keys supported by the built-in data (including `symbols`). */
export function getSupportedLocales(): string[] {
  return Object.keys(ZODIAC_PER_LOCALE).slice().sort();
}

export interface ZodiacMatch {
  sign: ZodiacSign;
  match: string;
  index: number;
}

function findZodiacMatchesInText(
  text: string,
  filter: ResolvedLocaleFilter,
  limit?: number,
): ZodiacMatch[] {
  if (!text) return [];
  const regex = getSearchRegex(filter);

  const results: ZodiacMatch[] = [];
  const matches = text.matchAll(regex);

  for (const match of matches) {
    const matchedString = match[0];
    const index = match.index;

    // Check word boundaries for scripts that separate words with spaces
    // (Latin, Cyrillic, Greek, Arabic, etc.). Scripts without space
    // separation (Han, Kana, Thai, ...) are exempt: adjacent characters
    // of the same script are not a boundary violation there.
    if (needsBoundaryCheck(matchedString)) {
      const charBefore = index > 0 ? text[index - 1] : " ";
      const charAfter =
        index + matchedString.length < text.length
          ? text[index + matchedString.length]
          : " ";
      if (isWordChar(charBefore) || isWordChar(charAfter)) {
        continue; // Skip partial matches like "Leo" in "Leopard"
      }
    }

    const sign =
      getReverseMap(filter).get(normalizeName(matchedString)) ?? null;
    if (sign) {
      results.push({ sign, match: matchedString, index });
      if (limit !== undefined && results.length >= limit) break;
    }
  }

  return results;
}

/**
 * Finds the first occurrence of a zodiac sign in the given text.
 * @param text The text to search.
 * @returns The first match or null.
 */
export function findFirstZodiacInText(
  text: string,
  options?: ZodiacMatcherOptions,
): ZodiacMatch | null {
  return (
    findZodiacMatchesInText(text, resolveLocaleFilter(options), 1)[0] ?? null
  );
}

/**
 * Finds all occurrences of zodiac signs in the given text.
 * @param text The text to search.
 * @returns An array of matches.
 */
export function findAllZodiacInText(
  text: string,
  options?: ZodiacMatcherOptions,
): ZodiacMatch[] {
  return findZodiacMatchesInText(text, resolveLocaleFilter(options));
}

/**
 * Returns the list of names/aliases for a given zodiac sign in a specific locale.
 * @param sign The zodiac sign.
 * @param locale The locale code (e.g. "en", "zh", "es").
 * @returns An array of names, or empty array if locale/sign not found.
 */
export function getZodiacNames(sign: ZodiacSign, locale: string): string[] {
  const canonical = canonicalizeLocale(locale);
  const base = getBaseLanguage(locale);

  // Try exact match (canonical)
  if (ZODIAC_PER_LOCALE[canonical]?.[sign]) {
    return ZODIAC_PER_LOCALE[canonical][sign];
  }
  // Try base language
  if (ZODIAC_PER_LOCALE[base]?.[sign]) {
    return ZODIAC_PER_LOCALE[base][sign];
  }

  return [];
}

// Scripts whose writing systems do NOT separate words with spaces.
// Matches made of these characters are exempt from boundary checking.
const NO_SPACE_SEPARATION =
  /\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}|\p{Script=Bopomofo}|\p{Script=Thai}|\p{Script=Lao}|\p{Script=Khmer}|\p{Script=Myanmar}/u;

// Letters, combining marks, digits, and underscore count as word characters
// for boundary purposes (Unicode-aware, unlike the former ASCII-only check).
const WORD_CHAR = /[\p{L}\p{M}\p{N}_]/u;

/**
 * Returns true when the match should be rejected unless it sits on word
 * boundaries. Space-separating scripts (Latin, Cyrillic, Greek, Arabic,
 * Hebrew, Hangul, Devanagari, ...) need this check so that e.g. "рак" does
 * not match inside "ракета"; scripts without space separation are exempt.
 */
function needsBoundaryCheck(matched: string): boolean {
  return !NO_SPACE_SEPARATION.test(matched);
}

function isWordChar(char: string): boolean {
  return WORD_CHAR.test(char);
}

function canonicalizeLocale(tag: string): string {
  const trimmed = tag.trim();
  if (!trimmed) return "";
  if (trimmed.toLowerCase() === "symbols") return "symbols";
  try {
    const canonical = Intl.getCanonicalLocales(trimmed)[0] ?? trimmed;
    return canonical.toLowerCase();
  } catch {
    // If runtime can't canonicalize it, treat it as an opaque key.
    return trimmed.toLowerCase();
  }
}

function getBaseLanguage(tag: string): string {
  const canonical = canonicalizeLocale(tag);
  if (!canonical) return "";
  const base = canonical.split("-")[0] ?? canonical;
  return base.toLowerCase();
}

function normalizeLocaleList(locales?: string[]): string[] {
  const list = locales ?? [];
  const normalized = new Set<string>();
  for (const locale of list) {
    const canonical = canonicalizeLocale(locale);
    if (canonical) normalized.add(canonical);
    const base = getBaseLanguage(locale);
    if (base) normalized.add(base);
  }
  return [...normalized];
}

function getLocaleFilterCacheKey(options?: ZodiacMatcherOptions): string {
  const include = normalizeLocaleList(options?.includeLocales).sort();
  const exclude = normalizeLocaleList(options?.excludeLocales).sort();
  if (include.length === 0 && exclude.length === 0) {
    return "__all__";
  }
  return `inc:${include.join(",")}|exc:${exclude.join(",")}`;
}

function getLocaleDataForOptions(
  options?: ZodiacMatcherOptions,
): Record<string, ZodiacLocaleData> {
  const allLocaleKeys = Object.keys(ZODIAC_PER_LOCALE);

  const includeSet = new Set(normalizeLocaleList(options?.includeLocales));
  const excludeSet = new Set(normalizeLocaleList(options?.excludeLocales));

  // Our data keys are lowercase; compare in lowercase.
  const chosen = new Set<string>();
  if (includeSet.size > 0) {
    for (const key of allLocaleKeys) {
      const canonKey = canonicalizeLocale(key);
      const baseKey = getBaseLanguage(key);
      if (includeSet.has(canonKey) || includeSet.has(baseKey)) chosen.add(key);
    }
  } else {
    for (const key of allLocaleKeys) chosen.add(key);
  }

  for (const key of [...chosen]) {
    const canonKey = canonicalizeLocale(key);
    const baseKey = getBaseLanguage(key);
    if (excludeSet.has(canonKey) || excludeSet.has(baseKey)) chosen.delete(key);
  }

  const result: Record<string, ZodiacLocaleData> = {};
  for (const key of chosen) {
    result[key] = ZODIAC_PER_LOCALE[key];
  }
  return result;
}
