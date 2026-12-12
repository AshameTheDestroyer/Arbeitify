"use client";

import { Button, ThemeToggle } from "@arbeitify/ui";
import { useI18n } from "@features/i18n/I18nProvider";
import Link from "next/link";
import { api } from "@/lib/api";

export function AppChrome({
    user,
    children,
}: {
    user?: { display_name: string; email: string } | null;
    children: React.ReactNode;
}) {
    const { t, locale, setLocale, languages, href } = useI18n();

    async function signOut() {
        await api("/v1/auth/logout", { method: "POST" });
        window.location.href = href("/login");
    }

    return (
        <div style={{ minHeight: "100vh", background: "var(--ink-paper)", color: "var(--ink-ink)" }}>
            <header
                style={{
                    display: "flex",
                    gap: "1rem",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "1rem 1.5rem",
                    borderBottom: "3px solid var(--ink-line)",
                }}
            >
                <Link href={href("/")} style={{ fontFamily: "var(--ink-font-display)", fontWeight: 800, fontSize: "1.4rem", color: "inherit", textDecoration: "none" }}>
                    {t("app", "name")}
                </Link>
                <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                    <label style={{ display: "flex", gap: "0.35rem", alignItems: "center" }}>
                        <span>{t("app", "language")}</span>
                        <select value={locale} onChange={(e) => setLocale(e.target.value)} style={{ font: "inherit" }}>
                            {languages.map((lang) => (
                                <option key={lang.code} value={lang.code}>
                                    {lang.nativeName}
                                </option>
                            ))}
                        </select>
                    </label>
                    <ThemeToggle />
                    {user ? (
                        <>
                            <span>{user.display_name}</span>
                            <Button type="button" variant="ghost" size="sm" onPress={() => void signOut()}>
                                {t("app", "sign_out")}
                            </Button>
                        </>
                    ) : null}
                </div>
            </header>
            <main style={{ padding: "1.5rem", maxWidth: 1100, margin: "0 auto" }}>{children}</main>
        </div>
    );
}
