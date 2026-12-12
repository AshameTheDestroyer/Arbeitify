"use client";

import { accents, type AccentId } from "@arbeitify/theme";
import { Button, Checkbox, TextField, TextArea, Select } from "@arbeitify/ui";
import { useI18n } from "@features/i18n/I18nProvider";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AppChrome } from "@/components/AppChrome";
import { api, apiUrl } from "@/lib/api";

type Task = {
    id: string;
    title: string;
    summary?: string | null;
    status: string;
    priority: string;
    epic_id: string | null;
    subtasks: { id: string; text: string; done: boolean }[];
    attachments: { id: string; filename: string; mime_type: string; url: string }[];
    created_by_user_id: string | null;
    assignee_ids: string[];
    sprint_ids: string[];
};

type Epic = { id: string; title: string };
type Sprint = { id: string; name: string; task_ids: string[] };
type Project = {
    id: string;
    name: string;
    accent: string;
    mode: string;
    capabilities: { write: boolean };
    my_role: "moderator" | "member" | null;
};
type User = { id: string; email: string; display_name: string; is_admin: boolean };
type Member = { user_id: string; email: string; display_name: string; role: string };
type Comment = { id: string; body: string; author_display_name: string; created_at: string };

const accentOptions = (Object.keys(accents) as AccentId[]).map((id) => ({ value: id, label: id }));

export function ProjectBoardView({ projectId }: { projectId: string }) {
    const { t, href } = useI18n();
    const [user, setUser] = useState<User | null>(null);
    const [project, setProject] = useState<Project | null>(null);
    const [tasks, setTasks] = useState<Task[]>([]);
    const [epics, setEpics] = useState<Epic[]>([]);
    const [sprints, setSprints] = useState<Sprint[]>([]);
    const [members, setMembers] = useState<Member[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [comments, setComments] = useState<Comment[]>([]);
    const [title, setTitle] = useState("");
    const [comment, setComment] = useState("");
    const [sprintName, setSprintName] = useState("");
    const [memberEmail, setMemberEmail] = useState("");
    const [memberRole, setMemberRole] = useState<"moderator" | "member">("member");
    const [subtaskText, setSubtaskText] = useState("");
    const [error, setError] = useState<string | null>(null);

    const selected = tasks.find((task) => task.id === selectedId) ?? null;
    const canModerate = Boolean(user?.is_admin || project?.my_role === "moderator");
    const remoteWritable = project?.capabilities.write !== false;
    const canMutateRemote = remoteWritable;

    const applyAccent = useCallback((accent: string) => {
        const id = accent as AccentId;
        if (!(id in accents)) return;
        const shades = accents[id];
        document.documentElement.style.setProperty("--ink-accent", shades.main);
        document.documentElement.style.setProperty("--ink-accent-light", shades.light);
        document.documentElement.style.setProperty("--ink-accent-dark", shades.dark);
    }, []);

    const load = useCallback(async () => {
        try {
            const me = await api<{ user: User }>("/v1/auth/me");
            setUser(me.user);
            const [projectRes, tasksRes, epicsRes, sprintsRes, membersRes] = await Promise.all([
                api<{ project: Project }>(`/v1/projects/${projectId}`),
                api<{ tasks: Task[] }>(`/v1/projects/${projectId}/tasks`),
                api<{ epics: Epic[] }>(`/v1/projects/${projectId}/epics`),
                api<{ sprints: Sprint[] }>(`/v1/projects/${projectId}/sprints`),
                api<{ members: Member[] }>(`/v1/projects/${projectId}/members`),
            ]);
            setProject(projectRes.project);
            setTasks(tasksRes.tasks);
            setEpics(epicsRes.epics);
            setSprints(sprintsRes.sprints);
            setMembers(membersRes.members);
            applyAccent(projectRes.project.accent);
        } catch (err) {
            setError(err instanceof Error ? err.message : t("errors", "UNKNOWN"));
        }
    }, [projectId, t, applyAccent]);

    useEffect(() => {
        void load();
    }, [load]);

    useEffect(() => {
        const onFocus = () => {
            void load();
        };
        const onVisibility = () => {
            if (document.visibilityState === "visible") onFocus();
        };
        window.addEventListener("focus", onFocus);
        document.addEventListener("visibilitychange", onVisibility);
        return () => {
            window.removeEventListener("focus", onFocus);
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, [load]);

    useEffect(() => {
        if (!selectedId) {
            setComments([]);
            return;
        }
        void api<{ comments: Comment[] }>(`/v1/projects/${projectId}/tasks/${selectedId}/comments`).then((res) => setComments(res.comments));
    }, [projectId, selectedId]);

    const selectedAssignees = useMemo(() => new Set(selected?.assignee_ids ?? []), [selected]);

    async function createTask(e: React.FormEvent) {
        e.preventDefault();
        if (!canMutateRemote) return;
        await api(`/v1/projects/${projectId}/tasks`, { method: "POST", body: JSON.stringify({ title }) });
        setTitle("");
        await load();
    }

    async function createEpic() {
        if (!canMutateRemote || !canModerate) return;
        const name = window.prompt("Epic title");
        if (!name) return;
        await api(`/v1/projects/${projectId}/epics`, { method: "POST", body: JSON.stringify({ title: name }) });
        await load();
    }

    async function createSprint(e: React.FormEvent) {
        e.preventDefault();
        if (!canModerate) return;
        await api(`/v1/projects/${projectId}/sprints`, { method: "POST", body: JSON.stringify({ name: sprintName }) });
        setSprintName("");
        await load();
    }

    async function toggleSubtask(task: Task, sub: { id: string; done: boolean }) {
        if (!canMutateRemote) return;
        await api(`/v1/projects/${projectId}/tasks/${task.id}/subtasks`, {
            method: "PATCH",
            body: JSON.stringify({ id: sub.id, done: !sub.done }),
        });
        await load();
    }

    async function addSubtask(e: React.FormEvent) {
        e.preventDefault();
        if (!selected || !canMutateRemote || !subtaskText.trim()) return;
        await api(`/v1/projects/${projectId}/tasks/${selected.id}/subtasks`, {
            method: "PATCH",
            body: JSON.stringify({ text: subtaskText.trim() }),
        });
        setSubtaskText("");
        await load();
    }

    async function setStatus(task: Task, status: string) {
        if (!canMutateRemote) return;
        await api(`/v1/projects/${projectId}/tasks/${task.id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status }),
        });
        await load();
    }

    async function addComment(e: React.FormEvent) {
        e.preventDefault();
        if (!selectedId) return;
        await api(`/v1/projects/${projectId}/tasks/${selectedId}/comments`, {
            method: "POST",
            body: JSON.stringify({ body: comment }),
        });
        setComment("");
        const res = await api<{ comments: Comment[] }>(`/v1/projects/${projectId}/tasks/${selectedId}/comments`);
        setComments(res.comments);
    }

    async function uploadAttachment(file: File) {
        if (!selectedId || !canMutateRemote) return;
        const form = new FormData();
        form.append("file", file);
        await api(`/v1/projects/${projectId}/tasks/${selectedId}/attachments`, { method: "POST", body: form });
        await load();
    }

    async function removeAttachment(attachmentId: string) {
        if (!selectedId || !canMutateRemote) return;
        await api(`/v1/projects/${projectId}/tasks/${selectedId}/attachments/${attachmentId}`, { method: "DELETE" });
        await load();
    }

    async function saveAccent(accent: AccentId) {
        if (!canModerate) return;
        const res = await api<{ project: Project }>(`/v1/projects/${projectId}`, {
            method: "PATCH",
            body: JSON.stringify({ accent }),
        });
        setProject(res.project);
        applyAccent(res.project.accent);
    }

    async function addMember(e: React.FormEvent) {
        e.preventDefault();
        if (!canModerate) return;
        await api(`/v1/projects/${projectId}/members`, {
            method: "POST",
            body: JSON.stringify({ email: memberEmail, role: memberRole }),
        });
        setMemberEmail("");
        await load();
    }

    async function removeMember(userId: string) {
        if (!canModerate) return;
        await api(`/v1/projects/${projectId}/members/${userId}`, { method: "DELETE" });
        await load();
    }

    async function toggleAssignee(userId: string) {
        if (!selected || !canModerate) return;
        const next = new Set(selected.assignee_ids);
        if (next.has(userId)) next.delete(userId);
        else next.add(userId);
        await api(`/v1/projects/${projectId}/tasks/${selected.id}/assignees`, {
            method: "POST",
            body: JSON.stringify({ user_ids: [...next] }),
        });
        await load();
    }

    async function toggleSprint(sprint: Sprint) {
        if (!selected || !canModerate) return;
        const next = new Set(sprint.task_ids);
        if (next.has(selected.id)) next.delete(selected.id);
        else next.add(selected.id);
        await api(`/v1/projects/${projectId}/sprints/${sprint.id}/tasks`, {
            method: "PUT",
            body: JSON.stringify({ task_ids: [...next] }),
        });
        await load();
    }

    return (
        <AppChrome user={user}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
                <div>
                    <Link href={href("/")}>{t("app", "projects")}</Link>
                    <h1 style={{ fontFamily: "var(--ink-font-display)", marginTop: "0.5rem" }}>{project?.name ?? "…"}</h1>
                    <p>
                        {project?.mode}
                        {project && !project.capabilities.write ? ` · ${t("app", "readonly")}` : ""}
                    </p>
                </div>
                <div style={{ display: "flex", gap: "0.75rem", alignItems: "end", flexWrap: "wrap" }}>
                    {canModerate ? (
                        <Select
                            label={t("app", "accent")}
                            value={(project?.accent as AccentId) ?? "teal"}
                            onChange={(value) => void saveAccent(value)}
                            options={accentOptions}
                        />
                    ) : null}
                    {canMutateRemote && canModerate ? (
                        <Button type="button" variant="secondary" onPress={() => void createEpic()}>
                            {t("app", "epics")}
                        </Button>
                    ) : null}
                </div>
            </div>
            {error ? <p style={{ color: "var(--ink-danger)" }}>{error}</p> : null}

            <section style={{ marginTop: "1.5rem" }}>
                <h2>{t("app", "members")}</h2>
                {canModerate ? (
                    <form onSubmit={(e) => void addMember(e)} style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.75rem" }}>
                        <TextField label={t("app", "email")} value={memberEmail} onChangeText={setMemberEmail} />
                        <Select
                            label="Role"
                            value={memberRole}
                            onChange={setMemberRole}
                            options={[
                                { value: "member", label: "member" },
                                { value: "moderator", label: "moderator" },
                            ]}
                        />
                        <Button type="submit">{t("app", "create")}</Button>
                    </form>
                ) : null}
                <ul>
                    {members.map((m) => (
                        <li key={m.user_id} style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                            <span>
                                {m.display_name} · {m.email} · {m.role}
                            </span>
                            {canModerate ? (
                                <Button type="button" variant="ghost" size="sm" onPress={() => void removeMember(m.user_id)}>
                                    {t("app", "delete")}
                                </Button>
                            ) : null}
                        </li>
                    ))}
                </ul>
            </section>

            <section style={{ marginTop: "1.5rem" }}>
                <h2>{t("app", "sprints")}</h2>
                {canModerate ? (
                    <form onSubmit={(e) => void createSprint(e)} style={{ display: "flex", gap: "0.5rem", marginBottom: "0.75rem" }}>
                        <TextField label={t("app", "sprints")} value={sprintName} onChangeText={setSprintName} />
                        <Button type="submit">{t("app", "create")}</Button>
                    </form>
                ) : null}
                <ul>
                    {sprints.map((sprint) => (
                        <li key={sprint.id}>
                            {sprint.name} ({sprint.task_ids.length})
                        </li>
                    ))}
                </ul>
            </section>

            <section style={{ marginTop: "1.5rem" }}>
                <h2>{t("app", "epics")}</h2>
                <ul>
                    {epics.map((epic) => (
                        <li key={epic.id}>{epic.title}</li>
                    ))}
                </ul>
            </section>

            <section style={{ marginTop: "1.5rem", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
                <div>
                    <h2>{t("app", "tasks")}</h2>
                    {canMutateRemote ? (
                        <form onSubmit={(e) => void createTask(e)} style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
                            <TextField label={t("app", "tasks")} value={title} onChangeText={setTitle} />
                            <Button type="submit">{t("app", "create")}</Button>
                        </form>
                    ) : null}
                    <ul style={{ listStyle: "none", padding: 0, display: "grid", gap: "0.5rem" }}>
                        {tasks.map((task) => (
                            <li key={task.id}>
                                <button
                                    type="button"
                                    onClick={() => setSelectedId(task.id)}
                                    style={{
                                        width: "100%",
                                        textAlign: "start",
                                        border: "3px solid var(--ink-line)",
                                        background: selectedId === task.id ? "var(--ink-field)" : "var(--ink-paper)",
                                        padding: "0.75rem",
                                        cursor: "pointer",
                                        font: "inherit",
                                        color: "inherit",
                                    }}
                                >
                                    <strong>{task.title}</strong>
                                    <div>
                                        {task.status} · {task.priority}
                                    </div>
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>

                <div>
                    {selected ? (
                        <div style={{ border: "3px solid var(--ink-line)", padding: "1rem", boxShadow: "4px 4px 0 var(--ink-shadow)" }}>
                            <h2>{selected.title}</h2>
                            <p>{selected.summary}</p>
                            <label>
                                {t("app", "status")}{" "}
                                <select
                                    value={selected.status}
                                    disabled={!canMutateRemote}
                                    onChange={(e) => void setStatus(selected, e.target.value)}
                                >
                                    {["todo", "in_progress", "done", "blocked"].map((status) => (
                                        <option key={status} value={status}>
                                            {status}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            {canModerate ? (
                                <>
                                    <h3 style={{ marginTop: "1rem" }}>{t("app", "assignees")}</h3>
                                    <ul style={{ listStyle: "none", padding: 0 }}>
                                        {members.map((m) => (
                                            <li key={m.user_id}>
                                                <Checkbox
                                                    label={`${m.display_name} (${m.email})`}
                                                    checked={selectedAssignees.has(m.user_id)}
                                                    onChange={() => void toggleAssignee(m.user_id)}
                                                />
                                            </li>
                                        ))}
                                    </ul>
                                    <h3>{t("app", "sprints")}</h3>
                                    <ul style={{ listStyle: "none", padding: 0 }}>
                                        {sprints.map((sprint) => (
                                            <li key={sprint.id}>
                                                <Checkbox
                                                    label={sprint.name}
                                                    checked={sprint.task_ids.includes(selected.id)}
                                                    onChange={() => void toggleSprint(sprint)}
                                                />
                                            </li>
                                        ))}
                                    </ul>
                                </>
                            ) : null}

                            <h3 style={{ marginTop: "1rem" }}>Subtasks</h3>
                            <ul style={{ listStyle: "none", padding: 0 }}>
                                {selected.subtasks.map((sub) => (
                                    <li key={sub.id}>
                                        <Checkbox
                                            label={sub.text}
                                            checked={sub.done}
                                            onChange={() => {
                                                if (canMutateRemote) void toggleSubtask(selected, sub);
                                            }}
                                        />
                                    </li>
                                ))}
                            </ul>
                            {canMutateRemote ? (
                                <form onSubmit={(e) => void addSubtask(e)} style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
                                    <TextField label="Subtask" value={subtaskText} onChangeText={setSubtaskText} />
                                    <Button type="submit">{t("app", "create")}</Button>
                                </form>
                            ) : null}

                            <h3>{t("app", "attachments")}</h3>
                            <div style={{ display: "grid", gap: "0.75rem" }}>
                                {selected.attachments.map((att) => (
                                    <div key={att.id} style={{ display: "grid", gap: "0.35rem" }}>
                                        {att.mime_type.startsWith("image/") ? (
                                            <img src={apiUrl(att.url)} alt={att.filename} style={{ maxWidth: "100%", border: "3px solid var(--ink-line)" }} />
                                        ) : (
                                            <a href={apiUrl(att.url)} target="_blank" rel="noreferrer">
                                                {att.filename}
                                            </a>
                                        )}
                                        {canMutateRemote ? (
                                            <Button type="button" variant="ghost" size="sm" onPress={() => void removeAttachment(att.id)}>
                                                {t("app", "delete")}
                                            </Button>
                                        ) : null}
                                    </div>
                                ))}
                            </div>
                            {canMutateRemote ? (
                                <input
                                    type="file"
                                    style={{ marginTop: "0.75rem" }}
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) void uploadAttachment(file);
                                    }}
                                />
                            ) : null}

                            <h3>{t("app", "comments")}</h3>
                            <ul>
                                {comments.map((c) => (
                                    <li key={c.id}>
                                        <strong>{c.author_display_name}</strong>: {c.body}
                                    </li>
                                ))}
                            </ul>
                            <form onSubmit={(e) => void addComment(e)} style={{ display: "grid", gap: "0.5rem" }}>
                                <TextArea label={t("app", "add_comment")} value={comment} onChangeText={setComment} />
                                <Button type="submit">{t("app", "add_comment")}</Button>
                            </form>
                        </div>
                    ) : (
                        <p>{t("app", "tasks")}</p>
                    )}
                </div>
            </section>
        </AppChrome>
    );
}
