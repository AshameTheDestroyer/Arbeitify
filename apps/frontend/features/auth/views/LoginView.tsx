"use client";

import { Button, PasswordField, TextField } from "@arbeitify/ui";
import { useI18n } from "@features/i18n/I18nProvider";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { AppChrome } from "@/components/AppChrome";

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
            <h1 style={{ fontFamily: "var(--ink-font-display)" }}>{t("app", "sign_in")}</h1>
            <p>{t("app", "tagline")}</p>
            <form onSubmit={(e) => void onSubmit(e)} style={{ display: "grid", gap: "1rem", maxWidth: 420 }}>
                <TextField label={t("app", "email")} value={email} onChangeText={setEmail} autoComplete="email" keyboardType="email-address" />
                <PasswordField label={t("app", "password")} value={password} onChangeText={setPassword} autoComplete="current-password" />
                {error ? <p style={{ color: "var(--ink-danger)" }}>{error}</p> : null}
                <Button type="submit" disabled={pending}>
                    {t("app", "sign_in")}
                </Button>
            </form>
            <p style={{ marginTop: "1rem" }}>
                <Link href={href("/register")}>{t("app", "sign_up")}</Link>
            </p>
        </AppChrome>
    );
}
