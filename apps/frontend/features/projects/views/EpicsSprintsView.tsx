"use client";

import { accents, PROFILE_THEME_ORIGIN, type AccentId } from "@arbeitify/theme";
import { Button, ConfirmDialog, Modal, Select, TextField, useInkTheme } from "@arbeitify/ui";
import { useI18n } from "@features/i18n/I18nProvider";
import { IconButton } from "@/components/IconButton";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AppChrome } from "@/components/AppChrome";
import { PlainLink } from "@/components/PlainLink";
import { api } from "@/lib/api";
import { emptyPageInfo, mergeById, withPageQuery, type PageInfo } from "@/lib/page";

type User = { id: string; email: string; display_name: string; is_admin: boolean };
type Project = { id: string; name: string; accent: string; my_role: "moderator" | "member" | null; capabilities: { write: boolean } };
type Epic = { id: string; title: string; sprint_id: string | null };
type Sprint = { id: string; name: string; epic_ids: string[] };

export function EpicsSprintsView({ projectId }: { projectId: string }) {
    const { t, href } = useI18n();
    const { setAccent } = useInkTheme();
    const [user, setUser] = useState<User | null>(null);
    const [project, setProject] = useState<Project | null>(null);
    const [epics, setEpics] = useState<Epic[]>([]);
    const [sprints, setSprints] = useState<Sprint[]>([]);
    const [epicsPage, setEpicsPage] = useState<PageInfo>(emptyPageInfo());
    const [sprintsPage, setSprintsPage] = useState<PageInfo>(emptyPageInfo());
    const [loadingMore, setLoadingMore] = useState<"epics" | "sprints" | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [epicModal, setEpicModal] = useState<"create" | "edit" | null>(null);
    const [sprintModal, setSprintModal] = useState<"create" | "edit" | null>(null);
    const [editingEpic, setEditingEpic] = useState<Epic | null>(null);
    const [editingSprint, setEditingSprint] = useState<Sprint | null>(null);
    const [epicTitle, setEpicTitle] = useState("");
    const [epicSprint, setEpicSprint] = useState("");
    const [sprintName, setSprintName] = useState("");
    const [confirm, setConfirm] = useState<{ title: string; run: () => Promise<void> } | null>(null);
    const [pending, setPending] = useState(false);

    const canModerate = Boolean(user?.is_admin || project?.my_role === "moderator");
    const canWrite = project?.capabilities.write !== false;

    const backlogEpics = useMemo(() => epics.filter((epic) => !epic.sprint_id), [epics]);
    const epicsBySprint = useMemo(() => {
        const map = new Map<string, Epic[]>();
        for (const sprint of sprints) map.set(sprint.id, []);
        for (const epic of epics) {
            if (!epic.sprint_id) continue;
            const list = map.get(epic.sprint_id) ?? [];
            list.push(epic);
            map.set(epic.sprint_id, list);
        }
        return map;
    }, [epics, sprints]);

    const load = useCallback(async () => {
        try {
            const me = await api<{ user: User }>("/v1/auth/me");
            setUser(me.user);
            const [projectRes, epicsRes, sprintsRes] = await Promise.all([
                api<{ project: Project }>(`/v1/projects/${projectId}`),
                api<{ epics: Epic[]; page: PageInfo }>(withPageQuery(`/v1/projects/${projectId}/epics`, { limit: 40 })),
                api<{ sprints: Sprint[]; page: PageInfo }>(withPageQuery(`/v1/projects/${projectId}/sprints`, { limit: 40 })),
            ]);
            setProject(projectRes.project);
            setEpics(epicsRes.epics);
            setEpicsPage(epicsRes.page);
            setSprints(sprintsRes.sprints);
            setSprintsPage(sprintsRes.page);
            if (projectRes.project.accent in accents) {
                setAccent(projectRes.project.accent as AccentId, PROFILE_THEME_ORIGIN);
            }
            setError(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : t("errors", "UNKNOWN"));
        }
    }, [projectId, setAccent, t]);

    useEffect(() => {
        void load();
    }, [load]);

    async function loadMoreEpics() {
        if (!epicsPage.has_more || !epicsPage.next_cursor || loadingMore) return;
        setLoadingMore("epics");
        try {
            const res = await api<{ epics: Epic[]; page: PageInfo }>(
                withPageQuery(`/v1/projects/${projectId}/epics`, { cursor: epicsPage.next_cursor, limit: 40 }),
            );
            setEpics((prev) => mergeById(prev, res.epics));
            setEpicsPage(res.page);
        } finally {
            setLoadingMore(null);
        }
    }

    async function loadMoreSprints() {
        if (!sprintsPage.has_more || !sprintsPage.next_cursor || loadingMore) return;
        setLoadingMore("sprints");
        try {
            const res = await api<{ sprints: Sprint[]; page: PageInfo }>(
                withPageQuery(`/v1/projects/${projectId}/sprints`, { cursor: sprintsPage.next_cursor, limit: 40 }),
            );
            setSprints((prev) => mergeById(prev, res.sprints));
            setSprintsPage(res.page);
        } finally {
            setLoadingMore(null);
        }
    }

    function openCreateEpic(sprintId?: string) {
        setEditingEpic(null);
        setEpicTitle("");
        setEpicSprint(sprintId ?? "");
        setEpicModal("create");
    }

    function openEditEpic(epic: Epic) {
        setEditingEpic(epic);
        setEpicTitle(epic.title);
        setEpicSprint(epic.sprint_id ?? "");
        setEpicModal("edit");
    }

    function openCreateSprint() {
        setEditingSprint(null);
        setSprintName("");
        setSprintModal("create");
    }

    function openEditSprint(sprint: Sprint) {
        setEditingSprint(sprint);
        setSprintName(sprint.name);
        setSprintModal("edit");
    }

    async function saveEpic() {
        if (!epicTitle.trim()) return;
        setPending(true);
        try {
            const body = {
                title: epicTitle.trim(),
                sprint_id: epicSprint || null,
            };
            if (epicModal === "edit" && editingEpic) {
                await api(`/v1/projects/${projectId}/epics/${editingEpic.id}`, {
                    method: "PATCH",
                    body: JSON.stringify(body),
                });
            } else {
                await api(`/v1/projects/${projectId}/epics`, {
                    method: "POST",
                    body: JSON.stringify(body),
                });
            }
            setEpicTitle("");
            setEpicSprint("");
            setEditingEpic(null);
            setEpicModal(null);
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : t("errors", "UNKNOWN"));
        } finally {
            setPending(false);
        }
    }

    async function saveSprint() {
        if (!sprintName.trim()) return;
        setPending(true);
        try {
            if (sprintModal === "edit" && editingSprint) {
                await api(`/v1/projects/${projectId}/sprints/${editingSprint.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({ name: sprintName.trim() }),
                });
            } else {
                await api(`/v1/projects/${projectId}/sprints`, {
                    method: "POST",
                    body: JSON.stringify({ name: sprintName.trim() }),
                });
            }
            setSprintName("");
            setEditingSprint(null);
            setSprintModal(null);
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : t("errors", "UNKNOWN"));
        } finally {
            setPending(false);
        }
    }

    function renderEpicRow(epic: Epic) {
        return (
            <li key={epic.id} className="af-member-row">
                <span>{epic.title}</span>
                {canModerate && canWrite ? (
                    <div className="af-status-actions">
                        <IconButton icon={Pencil} label={t("app", "edit")} onPress={() => openEditEpic(epic)} />
                        <IconButton
                            icon={Trash2}
                            label={t("app", "delete_epic")}
                            danger
                            onPress={() =>
                                setConfirm({
                                    title: t("app", "delete_epic"),
                                    run: async () => {
                                        await api(`/v1/projects/${projectId}/epics/${epic.id}`, { method: "DELETE" });
                                        await load();
                                    },
                                })
                            }
                        />
                    </div>
                ) : null}
            </li>
        );
    }

    return (
        <AppChrome user={user}>
            <div className="af-page-hero">
                <div>
                    <p className="af-page-kicker">
                        <PlainLink href={href(`/projects/${projectId}`)}>{project?.name ?? "…"}</PlainLink>
                    </p>
                    <h1 className="af-page-title">{t("app", "epics_sprints")}</h1>
                </div>
                <div className="af-row">
                    <PlainLink href={href(`/projects/${projectId}`)} className="ink-btn">
                        {t("app", "board")}
                    </PlainLink>
                    <PlainLink href={href(`/projects/${projectId}/settings`)} className="ink-btn">
                        {t("app", "project_settings")}
                    </PlainLink>
                    {canModerate ? (
                        <Button variant="primary" onPress={openCreateSprint}>
                            {t("app", "create_sprint")}
                        </Button>
                    ) : null}
                </div>
            </div>
            {error ? <p style={{ color: "var(--ink-danger)" }}>{error}</p> : null}

            <div className="af-stack" style={{ gap: "1rem" }}>
                {sprints.map((sprint) => {
                    const nested = epicsBySprint.get(sprint.id) ?? [];
                    return (
                        <section key={sprint.id} className="af-panel af-accent-panel">
                            <div className="af-row" style={{ justifyContent: "space-between" }}>
                                <div>
                                    <h2 className="af-panel-title" style={{ margin: 0 }}>
                                        {sprint.name}
                                    </h2>
                                    <p className="af-page-meta">
                                        {nested.length} {t("app", "epics_count")}
                                    </p>
                                </div>
                                <div className="af-status-actions">
                                    {canModerate && canWrite ? (
                                        <IconButton icon={Plus} label={t("app", "create_epic")} onPress={() => openCreateEpic(sprint.id)} />
                                    ) : null}
                                    {canModerate ? (
                                        <>
                                            <IconButton icon={Pencil} label={t("app", "edit")} onPress={() => openEditSprint(sprint)} />
                                            <IconButton
                                                icon={Trash2}
                                                label={t("app", "delete_sprint")}
                                                danger
                                                onPress={() =>
                                                    setConfirm({
                                                        title: t("app", "delete_sprint"),
                                                        run: async () => {
                                                            await api(`/v1/projects/${projectId}/sprints/${sprint.id}`, { method: "DELETE" });
                                                            await load();
                                                        },
                                                    })
                                                }
                                            />
                                        </>
                                    ) : null}
                                </div>
                            </div>
                            <ul className="af-quiet-list" style={{ marginTop: "0.75rem" }}>
                                {nested.length === 0 ? <li className="af-page-meta">{t("app", "no_epic")}</li> : nested.map(renderEpicRow)}
                            </ul>
                        </section>
                    );
                })}

                <section className="af-panel">
                    <div className="af-row" style={{ justifyContent: "space-between" }}>
                        <div>
                            <h2 className="af-panel-title" style={{ margin: 0 }}>
                                {t("app", "backlog")}
                            </h2>
                            <p className="af-page-meta">{t("app", "no_sprint")}</p>
                        </div>
                        {canModerate && canWrite ? (
                            <IconButton icon={Plus} label={t("app", "create_epic")} onPress={() => openCreateEpic()} />
                        ) : null}
                    </div>
                    <ul className="af-quiet-list" style={{ marginTop: "0.75rem" }}>
                        {backlogEpics.length === 0 ? <li className="af-page-meta">{t("app", "no_epic")}</li> : backlogEpics.map(renderEpicRow)}
                    </ul>
                </section>

                {(sprintsPage.has_more || epicsPage.has_more) && (
                    <div className="af-row">
                        {sprintsPage.has_more ? (
                            <Button loading={loadingMore === "sprints"} onPress={() => void loadMoreSprints()}>
                                Load more
                            </Button>
                        ) : null}
                        {epicsPage.has_more ? (
                            <Button loading={loadingMore === "epics"} onPress={() => void loadMoreEpics()}>
                                Load more
                            </Button>
                        ) : null}
                    </div>
                )}
            </div>

            <Modal
                open={epicModal !== null}
                title={epicModal === "edit" ? t("app", "edit_epic_title") : t("app", "create_epic_title")}
                onClose={() => {
                    setEpicModal(null);
                    setEditingEpic(null);
                }}
                pending={pending}
                footer={
                    <>
                        <Button
                            variant="secondary"
                            disabled={pending}
                            onPress={() => {
                                setEpicModal(null);
                                setEditingEpic(null);
                            }}
                        >
                            {t("app", "cancel")}
                        </Button>
                        <Button variant="primary" loading={pending} onPress={() => void saveEpic()}>
                            {epicModal === "edit" ? t("app", "save") : t("app", "create")}
                        </Button>
                    </>
                }
            >
                <div className="af-stack">
                    <TextField label={t("app", "title")} value={epicTitle} onChangeText={setEpicTitle} />
                    <Select
                        label={t("app", "filter_sprint")}
                        value={epicSprint || "none"}
                        onChange={(value) => setEpicSprint(value === "none" ? "" : value)}
                        options={[
                            { value: "none", label: t("app", "no_sprint") },
                            ...sprints.map((sprint) => ({ value: sprint.id, label: sprint.name })),
                        ]}
                    />
                </div>
            </Modal>

            <Modal
                open={sprintModal !== null}
                title={sprintModal === "edit" ? t("app", "edit_sprint_title") : t("app", "create_sprint_title")}
                onClose={() => {
                    setSprintModal(null);
                    setEditingSprint(null);
                }}
                pending={pending}
                footer={
                    <>
                        <Button
                            variant="secondary"
                            disabled={pending}
                            onPress={() => {
                                setSprintModal(null);
                                setEditingSprint(null);
                            }}
                        >
                            {t("app", "cancel")}
                        </Button>
                        <Button variant="primary" loading={pending} onPress={() => void saveSprint()}>
                            {sprintModal === "edit" ? t("app", "save") : t("app", "create")}
                        </Button>
                    </>
                }
            >
                <TextField label={t("app", "name_field")} value={sprintName} onChangeText={setSprintName} />
            </Modal>

            <ConfirmDialog
                open={Boolean(confirm)}
                title={confirm?.title ?? t("app", "confirm_delete")}
                description={t("app", "confirm_delete_detail")}
                confirmLabel={t("app", "delete")}
                cancelLabel={t("app", "cancel")}
                danger
                pending={pending}
                onCancel={() => setConfirm(null)}
                onConfirm={() => {
                    if (!confirm) return;
                    setPending(true);
                    void confirm
                        .run()
                        .then(() => setConfirm(null))
                        .catch((err) => setError(err instanceof Error ? err.message : t("errors", "UNKNOWN")))
                        .finally(() => setPending(false));
                }}
            />
        </AppChrome>
    );
}
