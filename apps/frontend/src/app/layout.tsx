import { Bricolage_Grotesque, IBM_Plex_Sans_Arabic, Literata, Noto_Naskh_Arabic } from "next/font/google";
import { cookies, headers } from "next/headers";
import type { CSSProperties, ReactNode } from "react";
import { LOCALE_COOKIE, getLocaleDefinition, normalizeLocale } from "../../features/i18n/locale-config";
import { AppProviders } from "../components/AppProviders";
import "@arbeitify/ui/ink-bound.css";
import "../styles/app-shell.css";

const display = Bricolage_Grotesque({
    subsets: ["latin"],
    weight: ["500", "700", "800"],
    variable: "--font-ink-display",
});

const body = Literata({
    subsets: ["latin"],
    weight: ["400", "600", "700"],
    variable: "--font-ink-body",
});

const displayArabic = IBM_Plex_Sans_Arabic({
    subsets: ["arabic", "latin"],
    weight: ["500", "600", "700"],
    variable: "--font-ink-display-ar",
});

const bodyArabic = Noto_Naskh_Arabic({
    subsets: ["arabic", "latin"],
    weight: ["400", "500", "600", "700"],
    variable: "--font-ink-body-ar",
});

export const metadata = {
    title: "Arbeitify",
    description: "Jira-like work tracking",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
    const cookieStore = await cookies();
    const headerStore = await headers();
    const locale = normalizeLocale(headerStore.get("x-arbeitify-locale") ?? cookieStore.get(LOCALE_COOKIE)?.value);
    const definition = getLocaleDefinition(locale);
    const dir = definition?.dir ?? "ltr";

    return (
        <html lang={locale} dir={dir} className={`${display.variable} ${body.variable} ${displayArabic.variable} ${bodyArabic.variable}`}>
            <body
                style={
                    {
                        margin: 0,
                        ["--ink-font-display" as string]: "var(--font-ink-display), system-ui, sans-serif",
                        ["--ink-font-body" as string]: "var(--font-ink-body), Georgia, serif",
                        ["--ink-font-display-ar" as string]: "var(--font-ink-display-ar), var(--font-ink-display), system-ui, sans-serif",
                        ["--ink-font-body-ar" as string]: "var(--font-ink-body-ar), var(--font-ink-body), Georgia, serif",
                    } as CSSProperties
                }
            >
                <AppProviders locale={locale}>{children}</AppProviders>
            </body>
        </html>
    );
}
