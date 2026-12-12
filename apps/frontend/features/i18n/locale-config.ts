import { BRAND_NAME, defaultLocale, getLocaleDefinition, isLocaleCode, listEnabledLocales, normalizeLocale } from "@arbeitify/locales";

export const LOCALE_COOKIE = "arbeitify-locale";
export const LOCALE_HEADER = "x-arbeitify-locale";

export { BRAND_NAME, defaultLocale, getLocaleDefinition, isLocaleCode, listEnabledLocales, normalizeLocale };

export type LocaleDefinition = NonNullable<ReturnType<typeof getLocaleDefinition>>;

export function stripLocalePrefix(pathname: string): { locale: string | null; pathname: string } {
    const parts = pathname.split("/");
    const maybe = parts[1];
    if (maybe && isLocaleCode(maybe)) {
        const rest = `/${parts.slice(2).join("/")}`.replace(/\/$/, "") || "/";
        return { locale: maybe, pathname: rest };
    }
    return { locale: null, pathname: pathname || "/" };
}

export function localizePath(pathname: string, locale: string): string {
    const bare = stripLocalePrefix(pathname).pathname;
    if (locale === defaultLocale) {
        return bare;
    }
    return bare === "/" ? `/${locale}` : `/${locale}${bare}`;
}
