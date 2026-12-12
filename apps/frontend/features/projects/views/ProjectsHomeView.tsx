"use client";

import { Button, TextField, Select } from "@arbeitify/ui";
import { useI18n } from "@features/i18n/I18nProvider";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AppChrome } from "@/components/AppChrome";
import { api } from "@/lib/api";

type Project = {
    id: string;
    name: string;
    mode: string;
    accent: string;
    capabilities: { read: boolean; write: boolean };
};

type User = { id: string; email: string; display_name: string; is_admin: boolean };
type AuthType = "none" | "bearer" | "api_key";

export function ProjectsHomeView() {
    const { t, href } = useI18n();
    const [user, setUser] = useState<User | null>(null);
    const [projects, setProjects] = useState<Project[]>([]);
    const [name, setName] = useState("");
    const [mode, setMode] = useState<"local" | "http">("local");
    const [httpBaseUrl, setHttpBaseUrl] = useState("");
    const [httpAuthType, setHttpAuthType] = useState<AuthType>("none");
    const [httpAuthToken, setHttpAuthToken] = useState("");
    const [httpAuthHeader, setHttpAuthHeader] = useState("X-Api-Key");
    const [error, setError] = useState<string | null>(null);

    async function load() {
        try {
            const me = await api<{ user: User }>("/v1/auth/me");
            setUser(me.user);
            const list = await api<{ projects: Project[] }>("/v1/projects");
            setProjects(list.projects);
        } catch {
            window.location.href = href("/login");
        }
    }

    useEffect(() => {
        void load();
    }, []);

    async function createProject(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        try {
            const body: Record<string, string> = { name, mode };
            if (mode === "http") {
                body.http_base_url = httpBaseUrl;
                body.http_auth_type = httpAuthType;
                if (httpAuthType !== "none" && httpAuthToken) {
                    body.http_auth_token = httpAuthToken;
                }
                if (httpAuthType === "api_key" && httpAuthHeader) {
                    body.http_auth_header = httpAuthHeader;
                }
            }
            await api("/v1/projects", {
                method: "POST",
                body: JSON.stringify(body),
            });
            setName("");
            setHttpBaseUrl("");
            setHttpAuthToken("");
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : t("errors", "UNKNOWN"));
        }
    }

    return (
        <AppChrome user={user}>
            <h1 style={{ fontFamily: "var(--ink-font-display)" }}>{t("app", "projects")}</h1>
            <form onSubmit={(e) => void createProject(e)} style={{ display: "grid", gap: "0.75rem", marginBottom: "1.5rem", maxWidth: 640 }}>
                <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "end" }}>
                    <TextField label={t("app", "new_project")} value={name} onChangeText={setName} />
                    <Select
                        label={t("app", "settings")}
                        value={mode}
                        onChange={setMode}
                        options={[
                            { value: "local", label: t("app", "local_project") },
                            { value: "http", label: t("app", "http_project") },
                        ]}
                    />
                    <Button type="submit">{t("app", "create")}</Button>
                </div>
                {mode === "http" ? (
                    <div style={{ display: "grid", gap: "0.75rem", border: "3px solid var(--ink-line)", padding: "1rem" }}>
                        <TextField label="HTTP base URL" value={httpBaseUrl} onChangeText={setHttpBaseUrl} placeholder="https://example.com/api/" />
                        <Select
                            label="Auth"
                            value={httpAuthType}
                            onChange={setHttpAuthType}
                            options={[
                                { value: "none", label: "None" },
                                { value: "bearer", label: "Bearer" },
                                { value: "api_key", label: "API key header" },
                            ]}
                        />
                        {httpAuthType !== "none" ? <TextField label="Token" value={httpAuthToken} onChangeText={setHttpAuthToken} /> : null}
                        {httpAuthType === "api_key" ? <TextField label="Header name" value={httpAuthHeader} onChangeText={setHttpAuthHeader} /> : null}
                    </div>
                ) : null}
            </form>
            {error ? <p style={{ color: "var(--ink-danger)" }}>{error}</p> : null}
            {projects.length === 0 ? <p>{t("app", "no_projects")}</p> : null}
            <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: "0.75rem" }}>
                {projects.map((project) => (
                    <li key={project.id} style={{ border: "3px solid var(--ink-line)", padding: "1rem", boxShadow: "4px 4px 0 var(--ink-shadow)" }}>
                        <Link href={href(`/projects/${project.id}`)} style={{ color: "inherit", textDecoration: "none", fontWeight: 700 }}>
                            {project.name}
                        </Link>
                        <div style={{ opacity: 0.8 }}>
                            {project.mode}
                            {!project.capabilities.write ? ` · ${t("app", "readonly")}` : ""}
                        </div>
                    </li>
                ))}
            </ul>
        </AppChrome>
    );
}
