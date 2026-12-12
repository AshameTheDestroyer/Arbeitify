import { defaultLocale, localeCatalogs, localeManifest } from "./catalogs";
import type { CatalogTree } from "./types";

export function interpolate(template: string, vars?: Record<string, string | number>) {
    if (!vars) {
        return template;
    }
    return template.replace(/\{(\w+)\}/g, (_, name: string) => {
        const value = vars[name];
        return value === undefined ? `{${name}}` : String(value);
    });
}

export function resolveFromTrees(locale: string, namespace: string, key: string, catalogs: Record<string, CatalogTree> = localeCatalogs): string {
    const language = localeManifest.languages.find((item) => item.code === locale);
    const chain = [locale, ...(language?.fallbacks ?? []), defaultLocale].filter((code, index, all) => all.indexOf(code) === index);
    for (const code of chain) {
        const value = catalogs[code]?.[namespace]?.[key];
        if (value) {
            return value;
        }
    }
    return `${namespace}.${key}`;
}

export function resolveErrorMessage(code: string, locale: string, fallback?: string): string {
    const localized = resolveFromTrees(locale, "errors", code);
    if (localized !== `errors.${code}`) {
        return localized;
    }
    const unknown = resolveFromTrees(locale, "errors", "UNKNOWN");
    if (unknown !== "errors.UNKNOWN") {
        return fallback?.trim() ? fallback : unknown;
    }
    return fallback?.trim() || code;
}
