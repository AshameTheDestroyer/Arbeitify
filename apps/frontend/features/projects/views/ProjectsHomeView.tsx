"use client";

import { Button, Select, TextField } from "@arbeitify/ui";
import { useI18n } from "@features/i18n/I18nProvider";
import { useEffect, useState } from "react";
import { AppChrome } from "@/components/AppChrome";
import { PlainLink } from "@/components/PlainLink";
import { api } from "@/lib/api";
import { emptyPageInfo, mergeById, withPageQuery, type PageInfo } from "@/lib/page";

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
    const [projectsPage, setProjectsPage] = useState<PageInfo>(emptyPageInfo());
    const [loadingMore, setLoadingMore] = useState(false);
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
            const list = await api<{ projects: Project[]; page: PageInfo }>(withPageQuery("/v1/projects", { limit: 40 }));
            setProjects(list.projects);
            setProjectsPage(list.page);
        } catch {
            window.location.href = href("/login");
        }
    }

    async function loadMoreProjects() {
        if (!projectsPage.has_more || !projectsPage.next_cursor || loadingMore) return;
        setLoadingMore(true);
        try {
            const list = await api<{ projects: Project[]; page: PageInfo }>(
                withPageQuery("/v1/projects", { cursor: projectsPage.next_cursor, limit: 40 }),
            );
            setProjects((prev) => mergeById(prev, list.projects));
            setProjectsPage(list.page);
        } finally {
            setLoadingMore(false);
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
            <div className="af-page-hero">
                <div>
                    <p className="af-page-kicker">{t("app", "tagline")}</p>
                    <h1 className="af-page-title">{t("app", "projects")}</h1>
                </div>
            </div>

            <section className="af-panel af-accent-panel" style={{ marginBottom: "1.25rem" }}>
                <h2 className="af-panel-title">{t("app", "new_project")}</h2>
                <form onSubmit={(e) => void createProject(e)} className="af-stack">
                    <div className="af-row">
                        <TextField label={t("app", "new_project")} value={name} onChangeText={setName} />
                        <Select
                            label={t("app", "project_mode")}
                            value={mode}
                            onChange={setMode}
                            options={[
                                { value: "local", label: t("app", "local_project") },
                                { value: "http", label: t("app", "http_project") },
                            ]}
                        />
                        <Button type="submit" variant="primary">
                            {t("app", "create")}
                        </Button>
                    </div>
                    {mode === "http" ? (
                        <div className="af-stack af-panel" style={{ boxShadow: "none" }}>
                            <TextField label={t("app", "http_base_url")} value={httpBaseUrl} onChangeText={setHttpBaseUrl} placeholder="https://example.com/api/" />
                            <Select
                                label={t("app", "auth")}
                                value={httpAuthType}
                                onChange={setHttpAuthType}
                                options={[
                                    { value: "none", label: t("app", "auth_none") },
                                    { value: "bearer", label: t("app", "auth_bearer") },
                                    { value: "api_key", label: t("app", "auth_api_key") },
                                ]}
                            />
                            {httpAuthType !== "none" ? <TextField label={t("app", "token")} value={httpAuthToken} onChangeText={setHttpAuthToken} /> : null}
                            {httpAuthType === "api_key" ? <TextField label={t("app", "header_name")} value={httpAuthHeader} onChangeText={setHttpAuthHeader} /> : null}
                        </div>
                    ) : null}
                    {error ? <p style={{ color: "var(--ink-danger)", margin: 0 }}>{error}</p> : null}
                </form>
            </section>

            {projects.length === 0 ? <p className="af-page-meta">{t("app", "no_projects")}</p> : null}
            <ul className="af-project-grid">
                {projects.map((project) => (
                    <li key={project.id}>
                        <PlainLink href={href(`/projects/${project.id}`)} className="af-project-card">
                            <span className="af-project-card-title">{project.name}</span>
                            <span className="af-project-card-meta">
                                {project.mode === "http" ? t("app", "http_project") : t("app", "local_project")}
                                {!project.capabilities.write ? ` · ${t("app", "readonly")}` : ""}
                            </span>
                        </PlainLink>
                    </li>
                ))}
            </ul>
            {projectsPage.has_more ? (
                <Button loading={loadingMore} onPress={() => void loadMoreProjects()}>
                    Load more
                </Button>
            ) : null}
        </AppChrome>
    );
}
