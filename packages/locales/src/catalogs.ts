import ar from "./catalogs/ar.json";
import en from "./catalogs/en.json";
import manifestJson from "./catalogs/manifest.json";
import type { CatalogTree, LocaleManifest } from "./types";

export const localeManifest = manifestJson as LocaleManifest;

export const localeCatalogs: Record<string, CatalogTree> = {
    en: en as CatalogTree,
    ar: ar as CatalogTree,
};

export const defaultLocale = localeManifest.defaultLanguage;

export function listEnabledLocales() {
    return localeManifest.languages.filter((language) => language.enabled);
}

export function getLocaleDefinition(code: string) {
    return localeManifest.languages.find((language) => language.code === code);
}

export function isLocaleCode(value: string): boolean {
    return localeManifest.languages.some((language) => language.code === value && language.enabled);
}

export function normalizeLocaleHint(value: string | null | undefined): string {
    if (value && isLocaleCode(value)) {
        return value;
    }
    return defaultLocale;
}

export function normalizeLocale(value: string | null | undefined): string {
    return normalizeLocaleHint(value);
}

export const BRAND_NAME = "Arbeitify";
