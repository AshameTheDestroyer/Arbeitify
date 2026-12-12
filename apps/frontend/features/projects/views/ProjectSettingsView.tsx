"use client";

import { accents, PROFILE_THEME_ORIGIN, type AccentId } from "@arbeitify/theme";
import { Button, ChecklistCombobox, ConfirmDialog, Modal, Select, Switch, TextField, useInkTheme } from "@arbeitify/ui";
import { useI18n } from "@features/i18n/I18nProvider";
import { IconButton } from "@/components/IconButton";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AppChrome } from "@/components/AppChrome";
import { PlainLink } from "@/components/PlainLink";
import { api } from "@/lib/api";
import { emptyPageInfo, fetchAllPages, mergeById, mergeByKey, withPageQuery, type PageInfo } from "@/lib/page";

type User = { id: string; email: string; display_name: string; is_admin: boolean };
type PublicUser = { id: string; email: string; display_name: string };
type Project = { id: string; name: string; accent: string; my_role: "moderator" | "member" | null };
type Member = { user_id: string; email: string; display_name: string; role: string };
type ProjectStatus = { id: string; key: string; name: string; color: string; position: number; is_done: boolean };
type ProjectLabel = { id: string; name: string; color: string; position: number };

const accentOptions = (Object.keys(accents) as AccentId[]).map((id) => ({
    value: id,
    label: id.charAt(0).toUpperCase() + id.slice(1),
    swatch: accents[id].main,
}));

function accentIdFromColor(color: string): AccentId {
    const hit = (Object.keys(accents) as AccentId[]).find((id) => accents[id].main.toLowerCase() === color.toLowerCase());
    return hit ?? "teal";
}

export function ProjectSettingsView({ projectId }: { projectId: string }) {
    const { t, href } = useI18n();
    const { setAccent } = useInkTheme();
    const [user, setUser] = useState<User | null>(null);
    const [project, setProject] = useState<Project | null>(null);
    const [members, setMembers] = useState<Member[]>([]);
    const [statuses, setStatuses] = useState<ProjectStatus[]>([]);
    const [labels, setLabels] = useState<ProjectLabel[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [allUsers, setAllUsers] = useState<PublicUser[]>([]);
    const [usersPage, setUsersPage] = useState<PageInfo>(emptyPageInfo());
    const [membersPage, setMembersPage] = useState<PageInfo>(emptyPageInfo());
    const [labelsPage, setLabelsPage] = useState<PageInfo>(emptyPageInfo());
    const [loadingMore, setLoadingMore] = useState<string | null>(null);
    const [inviteIds, setInviteIds] = useState<string[]>([]);
    const [memberRole, setMemberRole] = useState<"moderator" | "member">("member");
    const [statusModal, setStatusModal] = useState<"create" | "edit" | null>(null);
    const [editing, setEditing] = useState<ProjectStatus | null>(null);
    const [statusName, setStatusName] = useState("");
    const [statusKey, setStatusKey] = useState("");
    const [statusAccent, setStatusAccent] = useState<AccentId>("azure");
    const [statusDone, setStatusDone] = useState(false);
    const [confirm, setConfirm] = useState<{ title: string; run: () => Promise<void> } | null>(null);
    const [pending, setPending] = useState(false);
    const [dragStatusId, setDragStatusId] = useState<string | null>(null);
    const [labelModal, setLabelModal] = useState<"create" | "edit" | null>(null);
    const [editingLabel, setEditingLabel] = useState<ProjectLabel | null>(null);
    const [labelName, setLabelName] = useState("");
    const [labelAccent, setLabelAccent] = useState<AccentId>("teal");

    const canModerate = Boolean(user?.is_admin || project?.my_role === "moderator");
    const ordered = useMemo(() => [...statuses].sort((a, b) => a.position - b.position), [statuses]);
    const orderedLabels = useMemo(() => [...labels].sort((a, b) => a.position - b.position), [labels]);
    const memberIds = useMemo(() => new Set(members.map((m) => m.user_id)), [members]);
    const inviteOptions = useMemo(
        () =>
            allUsers
                .filter((u) => !memberIds.has(u.id))
                .map((u) => ({ value: u.id, label: u.display_name, description: u.email })),
        [allUsers, memberIds],
    );

    const load = useCallback(async () => {
        try {
            const me = await api<{ user: User }>("/v1/auth/me");
            setUser(me.user);
            const [projectRes, membersRes, statusList, labelsRes, usersRes] = await Promise.all([
                api<{ project: Project }>(`/v1/projects/${projectId}`),
                api<{ members: Member[]; page: PageInfo }>(withPageQuery(`/v1/projects/${projectId}/members`, { limit: 40 })),
                fetchAllPages<ProjectStatus>(`/v1/projects/${projectId}/statuses`, "statuses"),
                api<{ labels: ProjectLabel[]; page: PageInfo }>(withPageQuery(`/v1/projects/${projectId}/labels`, { limit: 40 })),
                api<{ users: PublicUser[]; page: PageInfo }>(withPageQuery("/v1/users", { limit: 40 })),
            ]);
            setProject(projectRes.project);
            setMembers(membersRes.members);
            setMembersPage(membersRes.page);
            setStatuses(statusList);
            setLabels(labelsRes.labels);
            setLabelsPage(labelsRes.page);
            setAllUsers(usersRes.users);
            setUsersPage(usersRes.page);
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

    async function loadMoreUsers() {
        if (!usersPage.has_more || !usersPage.next_cursor || loadingMore) return;
        setLoadingMore("users");
        try {
            const res = await api<{ users: PublicUser[]; page: PageInfo }>(
                withPageQuery("/v1/users", { cursor: usersPage.next_cursor, limit: 40 }),
            );
            setAllUsers((prev) => mergeById(prev, res.users));
            setUsersPage(res.page);
        } finally {
            setLoadingMore(null);
        }
    }

    async function loadMoreMembers() {
        if (!membersPage.has_more || !membersPage.next_cursor || loadingMore) return;
        setLoadingMore("members");
        try {
            const res = await api<{ members: Member[]; page: PageInfo }>(
                withPageQuery(`/v1/projects/${projectId}/members`, { cursor: membersPage.next_cursor, limit: 40 }),
            );
            setMembers((prev) => mergeByKey(prev, res.members, (m) => m.user_id));
            setMembersPage(res.page);
        } finally {
            setLoadingMore(null);
        }
    }

    async function loadMoreLabels() {
        if (!labelsPage.has_more || !labelsPage.next_cursor || loadingMore) return;
        setLoadingMore("labels");
        try {
            const res = await api<{ labels: ProjectLabel[]; page: PageInfo }>(
                withPageQuery(`/v1/projects/${projectId}/labels`, { cursor: labelsPage.next_cursor, limit: 40 }),
            );
            setLabels((prev) => mergeById(prev, res.labels));
            setLabelsPage(res.page);
        } finally {
            setLoadingMore(null);
        }
    }

    async function saveAccent(accent: AccentId) {
        if (!canModerate) return;
        const res = await api<{ project: Project }>(`/v1/projects/${projectId}`, {
            method: "PATCH",
            body: JSON.stringify({ accent }),
        });
        setProject(res.project);
        setAccent(accent, PROFILE_THEME_ORIGIN);
    }

    async function inviteMembers(e?: React.FormEvent) {
        e?.preventDefault();
        if (!canModerate || inviteIds.length === 0) return;
        setPending(true);
        try {
            for (const userId of inviteIds) {
                await api(`/v1/projects/${projectId}/members`, {
                    method: "POST",
                    body: JSON.stringify({ user_id: userId, role: memberRole }),
                });
            }
            setInviteIds([]);
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : t("errors", "UNKNOWN"));
        } finally {
            setPending(false);
        }
    }

    function openCreate() {
        setEditing(null);
        setStatusName("");
        setStatusKey("");
        setStatusAccent("azure");
        setStatusDone(false);
        setStatusModal("create");
    }

    function openEdit(status: ProjectStatus) {
        setEditing(status);
        setStatusName(status.name);
        setStatusKey(status.key);
        setStatusAccent(accentIdFromColor(status.color));
        setStatusDone(status.is_done);
        setStatusModal("edit");
    }

    async function saveStatus(e?: React.FormEvent) {
        e?.preventDefault();
        if (!canModerate) return;
        setPending(true);
        try {
            const key = (statusKey || statusName).trim().toLowerCase().replace(/\s+/g, "_");
            const color = accents[statusAccent].main;
            if (statusModal === "edit" && editing) {
                await api(`/v1/projects/${projectId}/statuses/${editing.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({ name: statusName, key, color, is_done: statusDone }),
                });
            } else {
                await api(`/v1/projects/${projectId}/statuses`, {
                    method: "POST",
                    body: JSON.stringify({ name: statusName, key, color, is_done: statusDone }),
                });
            }
            setStatusModal(null);
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : t("errors", "UNKNOWN"));
        } finally {
            setPending(false);
        }
    }

    async function reorder(orderedIds: string[]) {
        await api(`/v1/projects/${projectId}/statuses/reorder`, {
            method: "PUT",
            body: JSON.stringify({ ordered_ids: orderedIds }),
        });
        await load();
    }

    function onDropStatus(targetId: string) {
        if (!dragStatusId || dragStatusId === targetId) {
            setDragStatusId(null);
            return;
        }
        const ids = ordered.map((s) => s.id);
        const from = ids.indexOf(dragStatusId);
        const to = ids.indexOf(targetId);
        if (from < 0 || to < 0) {
            setDragStatusId(null);
            return;
        }
        ids.splice(from, 1);
        ids.splice(to, 0, dragStatusId);
        setDragStatusId(null);
        void reorder(ids);
    }

    function openCreateLabel() {
        setEditingLabel(null);
        setLabelName("");
        setLabelAccent("teal");
        setLabelModal("create");
    }

    function openEditLabel(label: ProjectLabel) {
        setEditingLabel(label);
        setLabelName(label.name);
        setLabelAccent(accentIdFromColor(label.color));
        setLabelModal("edit");
    }

    async function saveLabel() {
        if (!canModerate || !labelName.trim()) return;
        setPending(true);
        try {
            const color = accents[labelAccent].main;
            if (labelModal === "edit" && editingLabel) {
                await api(`/v1/projects/${projectId}/labels/${editingLabel.id}`, {
                    method: "PATCH",
                    body: JSON.stringify({ name: labelName.trim(), color }),
                });
            } else {
                await api(`/v1/projects/${projectId}/labels`, {
                    method: "POST",
                    body: JSON.stringify({ name: labelName.trim(), color }),
                });
            }
            setLabelModal(null);
            setEditingLabel(null);
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : t("errors", "UNKNOWN"));
        } finally {
            setPending(false);
        }
    }

    return (
        <AppChrome user={user}>
            <div className="af-page-hero">
                <div>
                    <p className="af-page-kicker">
                        <PlainLink href={href(`/projects/${projectId}`)}>{project?.name ?? "…"}</PlainLink>
                    </p>
                    <h1 className="af-page-title">{t("app", "project_settings")}</h1>
                </div>
                <div className="af-row">
                    <PlainLink href={href(`/projects/${projectId}`)} className="ink-btn">
                        {t("app", "board")}
                    </PlainLink>
                    <PlainLink href={href(`/projects/${projectId}/planning`)} className="ink-btn">
                        {t("app", "epics_sprints")}
                    </PlainLink>
                </div>
            </div>
            {error ? <p style={{ color: "var(--ink-danger)" }}>{error}</p> : null}

            <section className="af-panel af-accent-panel" style={{ marginBottom: "1rem" }}>
                <h2 className="af-panel-title">{t("app", "accent")}</h2>
                {canModerate ? (
                    <Select
                        label={t("app", "accent")}
                        value={(project?.accent as AccentId) ?? "teal"}
                        onChange={(value) => void saveAccent(value)}
                        options={accentOptions}
                    />
                ) : (
                    <p className="af-page-meta">{project?.accent}</p>
                )}
            </section>

            <section className="af-panel" style={{ marginBottom: "1rem" }}>
                <div className="af-row" style={{ justifyContent: "space-between" }}>
                    <div>
                        <h2 className="af-panel-title" style={{ margin: 0 }}>
                            {t("app", "statuses")}
                        </h2>
                        <p className="af-page-meta">{t("app", "reorder_statuses")}</p>
                    </div>
                    {canModerate ? <IconButton icon={Plus} label={t("app", "add_status")} variant="primary" onPress={openCreate} /> : null}
                </div>
                <ul className="af-status-list" style={{ marginTop: "0.75rem" }}>
                    {ordered.map((status) => (
                        <li
                            key={status.id}
                            className="af-status-row"
                            draggable={canModerate}
                            data-dragging={dragStatusId === status.id ? "true" : undefined}
                            onDragStart={() => setDragStatusId(status.id)}
                            onDragOver={(e) => {
                                e.preventDefault();
                            }}
                            onDrop={() => onDropStatus(status.id)}
                            onDragEnd={() => setDragStatusId(null)}
                        >
                            <span className="ink-swatch" style={{ background: status.color }} aria-hidden />
                            <div>
                                <strong>{status.name}</strong>
                                <div className="af-page-meta">
                                    {status.key}
                                    {status.is_done ? ` · ${t("app", "done_column")}` : ""}
                                </div>
                            </div>
                            {canModerate ? (
                                <div className="af-status-actions">
                                    <IconButton icon={Pencil} label={t("app", "edit")} onPress={() => openEdit(status)} />
                                    <IconButton
                                        icon={Trash2}
                                        label={t("app", "delete_status")}
                                        danger
                                        onPress={() =>
                                            setConfirm({
                                                title: t("app", "delete_status"),
                                                run: async () => {
                                                    await api(`/v1/projects/${projectId}/statuses/${status.id}`, { method: "DELETE" });
                                                    await load();
                                                },
                                            })
                                        }
                                    />
                                </div>
                            ) : null}
                        </li>
                    ))}
                </ul>
            </section>

            <section className="af-panel" style={{ marginBottom: "1rem" }}>
                <div className="af-row" style={{ justifyContent: "space-between" }}>
                    <h2 className="af-panel-title" style={{ margin: 0 }}>
                        {t("app", "labels")}
                    </h2>
                    {canModerate ? <IconButton icon={Plus} label={t("app", "add_label")} variant="primary" onPress={openCreateLabel} /> : null}
                </div>
                <ul className="af-status-list" style={{ marginTop: "0.75rem" }}>
                    {orderedLabels.map((label) => (
                        <li key={label.id} className="af-status-row">
                            <span className="ink-swatch" style={{ background: label.color }} aria-hidden />
                            <div>
                                <strong>{label.name}</strong>
                            </div>
                            {canModerate ? (
                                <div className="af-status-actions">
                                    <IconButton icon={Pencil} label={t("app", "edit")} onPress={() => openEditLabel(label)} />
                                    <IconButton
                                        icon={Trash2}
                                        label={t("app", "delete_label")}
                                        danger
                                        onPress={() =>
                                            setConfirm({
                                                title: t("app", "delete_label"),
                                                run: async () => {
                                                    await api(`/v1/projects/${projectId}/labels/${label.id}`, { method: "DELETE" });
                                                    await load();
                                                },
                                            })
                                        }
                                    />
                                </div>
                            ) : null}
                        </li>
                    ))}
                </ul>
                {labelsPage.has_more ? (
                    <Button loading={loadingMore === "labels"} onPress={() => void loadMoreLabels()}>
                        Load more
                    </Button>
                ) : null}
            </section>

            <section className="af-panel af-accent-panel">
                <h2 className="af-panel-title">{t("app", "members")}</h2>
                {canModerate ? (
                    <form onSubmit={(e) => void inviteMembers(e)} className="af-stack" style={{ marginBottom: "0.75rem" }}>
                        <ChecklistCombobox
                            label={t("app", "invite_member")}
                            value={inviteIds}
                            onChange={setInviteIds}
                            searchPlaceholder={t("app", "invite_search")}
                            hasMore={usersPage.has_more}
                            loadingMore={loadingMore === "users"}
                            onLoadMore={() => void loadMoreUsers()}
                            options={inviteOptions}
                        />
                        <div className="af-row">
                            <Select
                                label={t("app", "role")}
                                value={memberRole}
                                onChange={setMemberRole}
                                options={[
                                    { value: "member", label: t("app", "role_member") },
                                    { value: "moderator", label: t("app", "role_moderator") },
                                ]}
                            />
                            <Button type="submit" variant="primary" loading={pending} disabled={inviteIds.length === 0}>
                                {t("app", "invite")}
                            </Button>
                        </div>
                    </form>
                ) : null}
                <ul className="af-member-list">
                    {members.map((m) => {
                        const isSelf = user?.id === m.user_id;
                        return (
                            <li key={m.user_id} className="af-member-row">
                                <span>
                                    {m.display_name} · {m.email} · {m.role === "moderator" ? t("app", "role_moderator") : t("app", "role_member")}
                                </span>
                                {canModerate ? (
                                    <div className="af-status-actions">
                                        {m.role === "moderator" && isSelf ? null : (
                                            <Button
                                                type="button"
                                                variant="secondary"
                                                size="sm"
                                                onPress={() =>
                                                    void api(`/v1/projects/${projectId}/members/${m.user_id}`, {
                                                        method: "PATCH",
                                                        body: JSON.stringify({ role: m.role === "moderator" ? "member" : "moderator" }),
                                                    })
                                                        .then(load)
                                                        .catch((err) =>
                                                            setError(err instanceof Error ? err.message : t("errors", "UNKNOWN")),
                                                        )
                                                }
                                            >
                                                {m.role === "moderator" ? t("app", "demote") : t("app", "promote")}
                                            </Button>
                                        )}
                                        <IconButton
                                            icon={Trash2}
                                            label={t("app", "remove_member")}
                                            danger
                                            disabled={isSelf && m.role === "moderator"}
                                            onPress={() =>
                                                setConfirm({
                                                    title: t("app", "remove_member"),
                                                    run: async () => {
                                                        await api(`/v1/projects/${projectId}/members/${m.user_id}`, { method: "DELETE" });
                                                        await load();
                                                    },
                                                })
                                            }
                                        />
                                    </div>
                                ) : null}
                            </li>
                        );
                    })}
                </ul>
                {membersPage.has_more ? (
                    <Button loading={loadingMore === "members"} onPress={() => void loadMoreMembers()}>
                        Load more
                    </Button>
                ) : null}
            </section>

            <Modal
                open={statusModal !== null}
                title={statusModal === "edit" ? t("app", "edit_status") : t("app", "add_status")}
                onClose={() => setStatusModal(null)}
                pending={pending}
                footer={
                    <>
                        <Button variant="secondary" disabled={pending} onPress={() => setStatusModal(null)}>
                            {t("app", "cancel")}
                        </Button>
                        <Button variant="primary" loading={pending} onPress={() => void saveStatus()}>
                            {t("app", "save")}
                        </Button>
                    </>
                }
            >
                <form onSubmit={(e) => void saveStatus(e)} className="af-stack">
                    <TextField label={t("app", "status_name")} value={statusName} onChangeText={setStatusName} />
                    <TextField label={t("app", "status_key")} value={statusKey} onChangeText={setStatusKey} />
                    <Select label={t("app", "status_color")} value={statusAccent} onChange={setStatusAccent} options={accentOptions} />
                    <Switch label={t("app", "done_column")} checked={statusDone} onChange={setStatusDone} />
                </form>
            </Modal>

            <Modal
                open={labelModal !== null}
                title={labelModal === "edit" ? t("app", "edit_label") : t("app", "add_label")}
                onClose={() => {
                    setLabelModal(null);
                    setEditingLabel(null);
                }}
                pending={pending}
                footer={
                    <>
                        <Button
                            variant="secondary"
                            disabled={pending}
                            onPress={() => {
                                setLabelModal(null);
                                setEditingLabel(null);
                            }}
                        >
                            {t("app", "cancel")}
                        </Button>
                        <Button variant="primary" loading={pending} onPress={() => void saveLabel()}>
                            {labelModal === "edit" ? t("app", "save") : t("app", "create")}
                        </Button>
                    </>
                }
            >
                <div className="af-stack">
                    <TextField label={t("app", "label_name")} value={labelName} onChangeText={setLabelName} />
                    <Select label={t("app", "label_color")} value={labelAccent} onChange={setLabelAccent} options={accentOptions} />
                </div>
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
