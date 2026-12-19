export {
  createZodiacMatcher,
  findAllZodiacInText,
  findFirstZodiacInText,
  getSupportedLocales,
  getZodiacNames,
  getZodiacSign,
  type ZodiacMatch,
  type ZodiacMatcher,
  type ZodiacMatcherOptions,
} from "./core";
export {
  ZODIAC_PER_LOCALE,
  type ZodiacLocaleData,
} from "./data/languages";
export {
  getZodiacDateRange,
  getZodiacSignFromDate,
  type MonthDay,
  type ZodiacDateRange,
} from "./date";
export { normalizeName } from "./utils/normalization";
export { ZodiacSign } from "./ZodiacSign";
