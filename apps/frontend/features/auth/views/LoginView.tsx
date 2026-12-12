"use client";

import { Button, PasswordField, TextField } from "@arbeitify/ui";
import { useI18n } from "@features/i18n/I18nProvider";
import { useState } from "react";
import { AppChrome } from "@/components/AppChrome";
import { PlainLink } from "@/components/PlainLink";
import { api } from "@/lib/api";

export function LoginView() {
    const { t, href } = useI18n();
    const [email, setEmail] = useState("admin@arbeitify.local");
    const [password, setPassword] = useState("adminadmin");
    const [error, setError] = useState<string | null>(null);
    const [pending, setPending] = useState(false);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setPending(true);
        setError(null);
        try {
            await api("/v1/auth/login", {
                method: "POST",
                body: JSON.stringify({ email, password }),
            });
            window.location.href = href("/");
        } catch (err) {
            setError(err instanceof Error ? err.message : t("errors", "UNKNOWN"));
        } finally {
            setPending(false);
        }
    }

    return (
        <AppChrome>
            <div className="af-auth-card af-panel">
                <p className="af-page-kicker">{t("app", "tagline")}</p>
                <h1 className="af-page-title">{t("app", "sign_in")}</h1>
                <form onSubmit={(e) => void onSubmit(e)} className="af-stack" style={{ marginTop: "1.25rem" }}>
                    <TextField label={t("app", "email")} value={email} onChangeText={setEmail} autoComplete="email" keyboardType="email-address" />
                    <PasswordField label={t("app", "password")} value={password} onChangeText={setPassword} autoComplete="current-password" />
                    {error ? <p style={{ color: "var(--ink-danger)", margin: 0 }}>{error}</p> : null}
                    <Button type="submit" disabled={pending}>
                        {t("app", "sign_in")}
                    </Button>
                </form>
                <p style={{ marginTop: "1rem", marginBottom: 0 }}>
                    <PlainLink href={href("/register")}>{t("app", "sign_up")}</PlainLink>
                </p>
            </div>
        </AppChrome>
    );
}
