"use client";

import { Button, Select, ThemeToggle } from "@arbeitify/ui";
import { useI18n } from "@features/i18n/I18nProvider";
import { PlainLink } from "@/components/PlainLink";
import { api } from "@/lib/api";

export function AppChrome({
    user,
    wide,
    children,
}: {
    user?: { display_name: string; email: string } | null;
    wide?: boolean;
    children: React.ReactNode;
}) {
    const { t, locale, setLocale, languages, href } = useI18n();

    async function signOut() {
        await api("/v1/auth/logout", { method: "POST" });
        window.location.href = href("/login");
    }

    return (
        <div className="af-shell">
            <header className="af-shell-header">
                <PlainLink href={href("/")} className="af-brand">
                    {t("app", "name")}
                </PlainLink>
                <div className="af-shell-actions">
                    <Select
                        ariaLabel={t("app", "language")}
                        size="sm"
                        value={locale}
                        onChange={setLocale}
                        options={languages.map((lang) => ({ value: lang.code, label: lang.nativeName }))}
                    />
                    <ThemeToggle />
                    {user ? (
                        <>
                            <span className="af-shell-user">{user.display_name}</span>
                            <Button type="button" variant="ghost" size="sm" onPress={() => void signOut()}>
                                {t("app", "sign_out")}
                            </Button>
                        </>
                    ) : null}
                </div>
            </header>
            <main className="af-shell-main" data-wide={wide ? "true" : undefined}>
                {children}
            </main>
        </div>
    );
}
