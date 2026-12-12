"use client";

import { Button, PasswordField, TextField } from "@arbeitify/ui";
import { useI18n } from "@features/i18n/I18nProvider";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { AppChrome } from "@/components/AppChrome";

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
            <h1 style={{ fontFamily: "var(--ink-font-display)" }}>{t("app", "sign_up")}</h1>
            <form onSubmit={(e) => void onSubmit(e)} style={{ display: "grid", gap: "1rem", maxWidth: 420 }}>
                <TextField label={t("app", "display_name")} value={displayName} onChangeText={setDisplayName} />
                <TextField label={t("app", "email")} value={email} onChangeText={setEmail} keyboardType="email-address" />
                <PasswordField label={t("app", "password")} value={password} onChangeText={setPassword} />
                {error ? <p style={{ color: "var(--ink-danger)" }}>{error}</p> : null}
                <Button type="submit">{t("app", "sign_up")}</Button>
            </form>
            <p style={{ marginTop: "1rem" }}>
                <Link href={href("/login")}>{t("app", "sign_in")}</Link>
            </p>
        </AppChrome>
    );
}
