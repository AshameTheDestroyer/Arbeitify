"use client";

import { interpolate, resolveFromTrees } from "@arbeitify/locales";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { LOCALE_COOKIE, getLocaleDefinition, listEnabledLocales, localizePath, normalizeLocale, stripLocalePrefix, type LocaleDefinition } from "./locale-config";

type I18nContextValue = {
    locale: string;
    dir: "ltr" | "rtl";
    languages: LocaleDefinition[];
    t: (namespace: string, key: string, vars?: Record<string, string | number>) => string;
    setLocale: (next: string) => void;
    href: (pathname: string) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ locale: initialLocale, children }: { locale: string; children: ReactNode }) {
    const router = useRouter();
    const pathname = usePathname() || "/";
    const [locale, setLocaleState] = useState(() => normalizeLocale(initialLocale));
    const definition = getLocaleDefinition(locale);
    const dir = definition?.dir ?? "ltr";
    const languages = listEnabledLocales() as LocaleDefinition[];

    useEffect(() => {
        setLocaleState(normalizeLocale(initialLocale));
    }, [initialLocale]);

    useEffect(() => {
        document.documentElement.lang = locale;
        document.documentElement.dir = definition?.dir ?? "ltr";
    }, [locale, definition]);

    const t = useCallback(
        (namespace: string, key: string, vars?: Record<string, string | number>) => interpolate(resolveFromTrees(locale, namespace, key), vars),
        [locale],
    );

    const href = useCallback((target: string) => localizePath(target, locale), [locale]);

    const setLocale = useCallback(
        (next: string) => {
            const normalized = normalizeLocale(next);
            document.cookie = `${LOCALE_COOKIE}=${normalized}; path=/; max-age=31536000; samesite=lax`;
            setLocaleState(normalized);
            const { pathname: bare } = stripLocalePrefix(pathname);
            const search = typeof window === "undefined" ? "" : window.location.search;
            const hash = typeof window === "undefined" ? "" : window.location.hash;
            window.location.assign(`${localizePath(bare, normalized)}${search}${hash}`);
            router.refresh();
        },
        [pathname, router],
    );

    const value = useMemo(() => ({ locale, dir, languages, t, setLocale, href }), [locale, dir, languages, t, setLocale, href]);
    return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
    const ctx = useContext(I18nContext);
    if (!ctx) {
        throw new Error("useI18n requires I18nProvider");
    }
    return ctx;
}
