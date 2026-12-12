import { getLocaleDefinition } from "./catalogs";
import type { LocaleDir } from "./types";

const RTL_CONTENT_LANGS = new Set(["ar", "he", "fa", "ur"]);

export function dirForUiLocale(locale: string): LocaleDir {
    return getLocaleDefinition(locale)?.dir ?? "ltr";
}

export function dirForContentLanguage(language: string | null | undefined): LocaleDir {
    if (!language) {
        return "ltr";
    }
    const base = language.trim().toLowerCase().split("-")[0] ?? "";
    return RTL_CONTENT_LANGS.has(base) ? "rtl" : "ltr";
}

export function isRtlContentLanguage(language: string | null | undefined): boolean {
    return dirForContentLanguage(language) === "rtl";
}
