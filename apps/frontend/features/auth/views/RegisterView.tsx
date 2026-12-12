"use client";

import { Button, PasswordField, TextField } from "@arbeitify/ui";
import { useI18n } from "@features/i18n/I18nProvider";
import { useState } from "react";
import { AppChrome } from "@/components/AppChrome";
import { PlainLink } from "@/components/PlainLink";
import { api } from "@/lib/api";

export function RegisterView() {
    const { t, href } = useI18n();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [displayName, setDisplayName] = useState("");
    const [error, setError] = useState<string | null>(null);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        try {
            await api("/v1/auth/register", {
                method: "POST",
                body: JSON.stringify({ email, password, display_name: displayName }),
            });
            window.location.href = href("/");
        } catch (err) {
            setError(err instanceof Error ? err.message : t("errors", "UNKNOWN"));
        }
    }

    return (
        <AppChrome>
            <div className="af-auth-card af-panel">
                <p className="af-page-kicker">{t("app", "tagline")}</p>
                <h1 className="af-page-title">{t("app", "sign_up")}</h1>
                <form onSubmit={(e) => void onSubmit(e)} className="af-stack" style={{ marginTop: "1.25rem" }}>
                    <TextField label={t("app", "display_name")} value={displayName} onChangeText={setDisplayName} />
                    <TextField label={t("app", "email")} value={email} onChangeText={setEmail} keyboardType="email-address" />
                    <PasswordField label={t("app", "password")} value={password} onChangeText={setPassword} />
                    {error ? <p style={{ color: "var(--ink-danger)", margin: 0 }}>{error}</p> : null}
                    <Button type="submit">{t("app", "sign_up")}</Button>
                </form>
                <p style={{ marginTop: "1rem", marginBottom: 0 }}>
                    <PlainLink href={href("/login")}>{t("app", "sign_in")}</PlainLink>
                </p>
            </div>
        </AppChrome>
    );
}
