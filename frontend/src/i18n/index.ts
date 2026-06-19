/**
 * i18n scaffold.
 *
 * Currently English-only. New locales drop into `./locales/<lang>.json` and
 * get registered in the `resources` map below — no code changes elsewhere.
 *
 * Components should use `useTranslation()` instead of hard-coding strings:
 *
 *   const { t } = useTranslation();
 *   <h1>{t("jobs.title")}</h1>
 *
 * Strings inside `.tsx` literals that aren't yet wrapped in `t()` are still
 * fine — they just won't be translatable until they are. Migrate progressively.
 */
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

import en from "./locales/en.json";

export const SUPPORTED_LANGUAGES = ["en"] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: "en",
    supportedLngs: SUPPORTED_LANGUAGES,
    resources: {
      en: { translation: en },
    },
    interpolation: { escapeValue: false }, // React already escapes
    detection: {
      // Persist the user's pick so a switcher in the navbar (future) works
      // across reloads without server round-trips.
      order: ["localStorage", "navigator"],
      caches: ["localStorage"],
    },
  });

export default i18n;
