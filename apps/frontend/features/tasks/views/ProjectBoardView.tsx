"use client";

import { accents, PROFILE_THEME_ORIGIN, type AccentId } from "@arbeitify/theme";
import {
    Button,
    Checkbox,
    ChecklistCombobox,
    ConfirmDialog,
    FileButton,
    Modal,
    Select,
    TextArea,
    TextField,
    useInkTheme,
} from "@arbeitify/ui";
import { useI18n } from "@features/i18n/I18nProvider";
import { PriorityIcon, priorityLabel, subtaskProgress } from "@features/tasks/priority";
import { IconButton } from "@/components/IconButton";
import { Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AppChrome } from "@/components/AppChrome";
import { PlainLink } from "@/components/PlainLink";
import { api, apiUrl } from "@/lib/api";

type Task = {
    id: string;
    title: string;
    summary?: string | null;
    status: string;
    priority: string;
    position?: number;
    epic_id: string | null;
    subtasks: { id: string; text: string; done: boolean }[];
    attachments: { id: string; filename: string; mime_type: string; url: string }[];
    created_by_user_id: string | null;
    assignee_ids: string[];
    label_ids: string[];
};
type Epic = { id: string; title: string; sprint_id: string | null };
type Sprint = { id: string; name: string; epic_ids: string[] };
type ProjectLabel = { id: string; name: string; color: string; position: number };

const FILTER_NONE = "none";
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
type ProjectStatus = { id: string; key: string; name: string; color: string; position: number; is_done: boolean };
type Priority = "High" | "Medium" | "Low";

export function ProjectBoardView({ projectId }: { projectId: string }) {
    const { t, href } = useI18n();
    const { setAccent } = useInkTheme();
    const [user, setUser] = useState<User | null>(null);
    const [project, setProject] = useState<Project | null>(null);
    const [tasks, setTasks] = useState<Task[]>([]);
    const [statuses, setStatuses] = useState<ProjectStatus[]>([]);
    const [epics, setEpics] = useState<Epic[]>([]);
    const [sprints, setSprints] = useState<Sprint[]>([]);
    const [labels, setLabels] = useState<ProjectLabel[]>([]);
    const [members, setMembers] = useState<Member[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [comments, setComments] = useState<Comment[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [query, setQuery] = useState("");
    const [epicFilter, setEpicFilter] = useState<string[]>([]);
    const [sprintFilter, setSprintFilter] = useState<string[]>([]);
    const [labelFilter, setLabelFilter] = useState<string[]>([]);
    const [assigneeFilter, setAssigneeFilter] = useState<string[]>([]);
    const [dragOverKey, setDragOverKey] = useState<string | null>(null);
    const [draggingId, setDraggingId] = useState<string | null>(null);
    const [dragStatusId, setDragStatusId] = useState<string | null>(null);
    const [dragOverStatusId, setDragOverStatusId] = useState<string | null>(null);

    const [issueModal, setIssueModal] = useState<"create" | null>(null);
    const [issueStatus, setIssueStatus] = useState("todo");
    const [issueTitle, setIssueTitle] = useState("");
    const [issueSummary, setIssueSummary] = useState("");
    const [issuePriority, setIssuePriority] = useState<Priority>("Medium");
    const [issueEpic, setIssueEpic] = useState<string>("");
    const [issueLabels, setIssueLabels] = useState<string[]>([]);
    const [editTitle, setEditTitle] = useState("");
    const [editSummary, setEditSummary] = useState("");
    const [editPriority, setEditPriority] = useState<Priority>("Medium");
    const [editStatus, setEditStatus] = useState("todo");
    const [editEpic, setEditEpic] = useState("");
    const [editLabels, setEditLabels] = useState<string[]>([]);
    const [subtaskText, setSubtaskText] = useState("");
    const [comment, setComment] = useState("");
    const [confirm, setConfirm] = useState<{ title: string; run: () => Promise<void> } | null>(null);
    const [pending, setPending] = useState(false);

    const selected = tasks.find((task) => task.id === selectedId) ?? null;
    const canModerate = Boolean(user?.is_admin || project?.my_role === "moderator");
    const canMutateRemote = project?.capabilities.write !== false;

    const load = useCallback(async () => {
        try {
            const me = await api<{ user: User }>("/v1/auth/me");
            setUser(me.user);
            const [projectRes, tasksRes, statusesRes, epicsRes, sprintsRes, labelsRes, membersRes] = await Promise.all([
                api<{ project: Project }>(`/v1/projects/${projectId}`),
                api<{ tasks: Task[] }>(`/v1/projects/${projectId}/tasks`),
                api<{ statuses: ProjectStatus[] }>(`/v1/projects/${projectId}/statuses`),
                api<{ epics: Epic[] }>(`/v1/projects/${projectId}/epics`),
                api<{ sprints: Sprint[] }>(`/v1/projects/${projectId}/sprints`),
                api<{ labels: ProjectLabel[] }>(`/v1/projects/${projectId}/labels`),
                api<{ members: Member[] }>(`/v1/projects/${projectId}/members`),
            ]);
            setProject(projectRes.project);
            setTasks(tasksRes.tasks);
            setStatuses(statusesRes.statuses);
            setEpics(epicsRes.epics);
            setSprints(sprintsRes.sprints);
            setLabels(labelsRes.labels);
            setMembers(membersRes.members);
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

    useEffect(() => {
        if (!selectedId) {
            setComments([]);
            return;
        }
        const task = tasks.find((item) => item.id === selectedId);
        if (task) {
            setEditTitle(task.title);
            setEditSummary(task.summary ?? "");
            setEditPriority(priorityLabel(task.priority));
            setEditStatus(task.status);
            setEditEpic(task.epic_id ?? "");
            setEditLabels(task.label_ids ?? []);
        }
        void api<{ comments: Comment[] }>(`/v1/projects/${projectId}/tasks/${selectedId}/comments`).then((res) => setComments(res.comments));
    }, [projectId, selectedId, tasks]);

    const statusOptions = useMemo(
        () => statuses.map((status) => ({ value: status.key, label: status.name, swatch: status.color })),
        [statuses],
    );

    const labelById = useMemo(() => new Map(labels.map((label) => [label.id, label])), [labels]);

    const filteredTasks = useMemo(() => {
        const needle = query.trim().toLowerCase();
        return tasks.filter((task) => {
            if (needle && !task.title.toLowerCase().includes(needle) && !(task.summary ?? "").toLowerCase().includes(needle)) {
                return false;
            }
            if (epicFilter.length) {
                const wantsNone = epicFilter.includes(FILTER_NONE);
                const ids = epicFilter.filter((id) => id !== FILTER_NONE);
                const matchesNone = wantsNone && !task.epic_id;
                const matchesId = Boolean(task.epic_id && ids.includes(task.epic_id));
                if (!matchesNone && !matchesId) return false;
            }
            if (sprintFilter.length) {
                const epic = epics.find((item) => item.id === task.epic_id);
                const sprintId = epic?.sprint_id ?? null;
                const wantsNone = sprintFilter.includes(FILTER_NONE);
                const ids = sprintFilter.filter((id) => id !== FILTER_NONE);
                const matchesNone = wantsNone && !sprintId;
                const matchesId = Boolean(sprintId && ids.includes(sprintId));
                if (!matchesNone && !matchesId) return false;
            }
            if (labelFilter.length) {
                const wantsNone = labelFilter.includes(FILTER_NONE);
                const ids = labelFilter.filter((id) => id !== FILTER_NONE);
                const taskLabels = task.label_ids ?? [];
                const matchesNone = wantsNone && taskLabels.length === 0;
                const matchesId = ids.some((id) => taskLabels.includes(id));
                if (!matchesNone && !matchesId) return false;
            }
            if (assigneeFilter.length) {
                const wantsNone = assigneeFilter.includes(FILTER_NONE);
                const ids = assigneeFilter.filter((id) => id !== FILTER_NONE);
                const taskAssignees = task.assignee_ids ?? [];
                const matchesNone = wantsNone && taskAssignees.length === 0;
                const matchesId = ids.some((id) => taskAssignees.includes(id));
                if (!matchesNone && !matchesId) return false;
            }
            return true;
        });
    }, [tasks, query, epicFilter, sprintFilter, labelFilter, assigneeFilter, epics]);

    const tasksByStatus = useMemo(() => {
        const map = new Map<string, Task[]>();
        for (const status of statuses) map.set(status.key, []);
        for (const task of filteredTasks) {
            const list = map.get(task.status) ?? map.get(statuses[0]?.key ?? "");
            if (!list) continue;
            if (!map.has(task.status) && statuses[0]) map.get(statuses[0].key)!.push(task);
            else {
                list.push(task);
                map.set(task.status, list);
            }
        }
        for (const [key, list] of map) {
            map.set(
                key,
                [...list].sort((a, b) => (a.position ?? 0) - (b.position ?? 0)),
            );
        }
        return map;
    }, [filteredTasks, statuses]);

    function openCreateIssue(statusKey?: string) {
        setIssueModal("create");
        setIssueStatus(statusKey ?? statuses[0]?.key ?? "todo");
        setIssueTitle("");
        setIssueSummary("");
        setIssuePriority("Medium");
        setIssueEpic("");
        setIssueLabels([]);
    }

    async function saveIssue(e?: React.FormEvent) {
        e?.preventDefault();
        if (!canMutateRemote || !issueTitle.trim()) return;
        setPending(true);
        try {
            const res = await api<{ task: Task }>(`/v1/projects/${projectId}/tasks`, {
                method: "POST",
                body: JSON.stringify({
                    title: issueTitle.trim(),
                    summary: issueSummary.trim() || undefined,
                    status: issueStatus,
                    priority: issuePriority,
                    epic_id: issueEpic || null,
                }),
            });
            if (issueLabels.length) {
                await api(`/v1/projects/${projectId}/tasks/${res.task.id}/labels`, {
                    method: "POST",
                    body: JSON.stringify({ label_ids: issueLabels }),
                });
            }
            setIssueModal(null);
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : t("errors", "UNKNOWN"));
        } finally {
            setPending(false);
        }
    }

    async function saveSelectedEdits() {
        if (!selected || !canMutateRemote) return;
        setPending(true);
        try {
            await api(`/v1/projects/${projectId}/tasks/${selected.id}`, {
                method: "PATCH",
                body: JSON.stringify({
                    title: editTitle.trim(),
                    summary: editSummary,
                    status: editStatus,
                    priority: editPriority,
                    epic_id: editEpic || null,
                }),
            });
            await api(`/v1/projects/${projectId}/tasks/${selected.id}/labels`, {
                method: "POST",
                body: JSON.stringify({ label_ids: editLabels }),
            });
            setSelectedId(null);
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : t("errors", "UNKNOWN"));
        } finally {
            setPending(false);
        }
    }

    async function saveTaskLabels(ids: string[]) {
        if (!selected || !canMutateRemote) return;
        setEditLabels(ids);
        await api(`/v1/projects/${projectId}/tasks/${selected.id}/labels`, {
            method: "POST",
            body: JSON.stringify({ label_ids: ids }),
        });
        await load();
    }

    async function setStatus(taskId: string, status: string, orderedIds?: string[]) {
        if (!canMutateRemote) return;
        setTasks((prev) => prev.map((task) => (task.id === taskId ? { ...task, status } : task)));
        try {
            if (orderedIds) {
                await api(`/v1/projects/${projectId}/tasks/reorder`, {
                    method: "PUT",
                    body: JSON.stringify({ status, ordered_ids: orderedIds }),
                });
            } else {
                await api(`/v1/projects/${projectId}/tasks/${taskId}/status`, {
                    method: "PATCH",
                    body: JSON.stringify({ status }),
                });
            }
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : t("errors", "UNKNOWN"));
            await load();
        }
    }

    async function reorderStatuses(orderedIds: string[]) {
        if (!canModerate) return;
        await api(`/v1/projects/${projectId}/statuses/reorder`, {
            method: "PUT",
            body: JSON.stringify({ ordered_ids: orderedIds }),
        });
        await load();
    }

    function onDropStatusColumn(targetId: string) {
        if (!dragStatusId || dragStatusId === targetId) {
            setDragStatusId(null);
            return;
        }
        const ids = statuses.map((s) => s.id);
        const from = ids.indexOf(dragStatusId);
        const to = ids.indexOf(targetId);
        if (from < 0 || to < 0) {
            setDragStatusId(null);
            return;
        }
        ids.splice(from, 1);
        ids.splice(to, 0, dragStatusId);
        setDragStatusId(null);
        void reorderStatuses(ids);
    }

    async function saveAssignees(ids: string[]) {
        if (!selected || !canModerate) return;
        await api(`/v1/projects/${projectId}/tasks/${selected.id}/assignees`, {
            method: "POST",
            body: JSON.stringify({ user_ids: ids }),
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

    async function toggleSubtask(sub: { id: string; done: boolean }) {
        if (!selected || !canMutateRemote) return;
        await api(`/v1/projects/${projectId}/tasks/${selected.id}/subtasks`, {
            method: "PATCH",
            body: JSON.stringify({ id: sub.id, done: !sub.done }),
        });
        await load();
    }

    async function addComment(e: React.FormEvent) {
        e.preventDefault();
        if (!selectedId || !comment.trim()) return;
        await api(`/v1/projects/${projectId}/tasks/${selectedId}/comments`, {
            method: "POST",
            body: JSON.stringify({ body: comment.trim() }),
        });
        setComment("");
        const res = await api<{ comments: Comment[] }>(`/v1/projects/${projectId}/tasks/${selectedId}/comments`);
        setComments(res.comments);
    }

    async function uploadAttachment(files: FileList) {
        if (!selectedId || !canMutateRemote || files.length === 0) return;
        const form = new FormData();
        form.append("file", files[0]);
        await api(`/v1/projects/${projectId}/tasks/${selectedId}/attachments`, { method: "POST", body: form });
        await load();
    }

    function askDelete(title: string, run: () => Promise<void>) {
        setConfirm({ title, run });
    }

    return (
        <AppChrome user={user} wide>
            <div className="af-page-hero">
                <div>
                    <p className="af-page-kicker">
                        <PlainLink href={href("/")}>{t("app", "back_to_projects")}</PlainLink>
                    </p>
                    <h1 className="af-page-title">{project?.name ?? "…"}</h1>
                    <p className="af-page-meta">
                        {t("app", "board")}
                        {project ? ` · ${project.mode === "http" ? t("app", "http_project") : t("app", "local_project")}` : ""}
                        {project && !project.capabilities.write ? ` · ${t("app", "readonly")}` : ""}
                        {canModerate ? ` · ${t("app", "reorder_statuses")}` : ""}
                    </p>
                </div>
                <div className="af-row">
                    <PlainLink href={href(`/projects/${projectId}/planning`)} className="ink-btn">
                        {t("app", "epics_sprints")}
                    </PlainLink>
                    <PlainLink href={href(`/projects/${projectId}/settings`)} className="ink-btn">
                        {t("app", "project_settings")}
                    </PlainLink>
                    {canMutateRemote ? (
                        <Button type="button" variant="primary" onPress={() => openCreateIssue()}>
                            <Plus size={16} strokeWidth={2.5} aria-hidden />
                            {t("app", "new_task")}
                        </Button>
                    ) : null}
                </div>
            </div>

            {error ? <p style={{ color: "var(--ink-danger)" }}>{error}</p> : null}

            <div className="af-toolbar af-filters af-accent-bar">
                <TextField label={t("app", "search")} value={query} onChangeText={setQuery} />
                <ChecklistCombobox
                    label={t("app", "filter_epic")}
                    value={epicFilter}
                    onChange={setEpicFilter}
                    placeholder={t("app", "all_epics")}
                    searchPlaceholder={t("app", "search")}
                    options={[
                        { value: FILTER_NONE, label: t("app", "no_epic") },
                        ...epics.map((epic) => ({ value: epic.id, label: epic.title })),
                    ]}
                />
                <ChecklistCombobox
                    label={t("app", "filter_sprint")}
                    value={sprintFilter}
                    onChange={setSprintFilter}
                    placeholder={t("app", "all_sprints")}
                    searchPlaceholder={t("app", "search")}
                    options={[
                        { value: FILTER_NONE, label: t("app", "no_sprint") },
                        ...sprints.map((sprint) => ({ value: sprint.id, label: sprint.name })),
                    ]}
                />
                <ChecklistCombobox
                    label={t("app", "filter_label")}
                    value={labelFilter}
                    onChange={setLabelFilter}
                    placeholder={t("app", "all_labels")}
                    searchPlaceholder={t("app", "search")}
                    options={[
                        { value: FILTER_NONE, label: t("app", "no_label") },
                        ...labels.map((label) => ({ value: label.id, label: label.name })),
                    ]}
                />
                <ChecklistCombobox
                    label={t("app", "filter_assignee")}
                    value={assigneeFilter}
                    onChange={setAssigneeFilter}
                    placeholder={t("app", "all_assignees")}
                    searchPlaceholder={t("app", "assignees_search")}
                    options={[
                        { value: FILTER_NONE, label: t("app", "no_assignee") },
                        ...members.map((m) => ({ value: m.user_id, label: m.display_name, description: m.email })),
                    ]}
                />
            </div>

            <div className="af-kanban">
                {statuses.map((status) => {
                    const columnTasks = tasksByStatus.get(status.key) ?? [];
                    return (
                        <section
                            key={status.id}
                            className="af-column"
                            data-drop={dragOverKey === status.key || dragOverStatusId === status.id ? "true" : undefined}
                            onDragOver={(event) => {
                                event.preventDefault();
                                if (dragStatusId) {
                                    if (dragStatusId !== status.id) setDragOverStatusId(status.id);
                                    return;
                                }
                                if (!canMutateRemote) return;
                                setDragOverKey(status.key);
                            }}
                            onDragLeave={() => {
                                setDragOverKey((key) => (key === status.key ? null : key));
                                setDragOverStatusId((id) => (id === status.id ? null : id));
                            }}
                            onDrop={(event) => {
                                event.preventDefault();
                                if (dragStatusId) {
                                    setDragOverStatusId(null);
                                    onDropStatusColumn(status.id);
                                    return;
                                }
                                setDragOverKey(null);
                                const taskId = event.dataTransfer.getData("text/task-id") || draggingId;
                                if (!taskId) return;
                                const without = columnTasks.filter((task) => task.id !== taskId).map((task) => task.id);
                                void setStatus(taskId, status.key, [...without, taskId]);
                                setDraggingId(null);
                            }}
                        >
                            <div
                                className="af-column-head"
                                draggable={canModerate}
                                onDragStart={(event) => {
                                    setDragStatusId(status.id);
                                    event.dataTransfer.effectAllowed = "move";
                                }}
                                onDragEnd={() => {
                                    setDragStatusId(null);
                                    setDragOverStatusId(null);
                                }}
                            >
                                <h2 className="af-column-title">
                                    <span className="ink-swatch" style={{ background: status.color }} aria-hidden />
                                    {status.name}
                                </h2>
                                <div className="af-status-actions">
                                    <span className="af-column-count">{columnTasks.length}</span>
                                    {canMutateRemote ? (
                                        <IconButton icon={Plus} label={t("app", "add_issue_here")} onPress={() => openCreateIssue(status.key)} />
                                    ) : null}
                                </div>
                            </div>
                            <div className="af-column-body">
                                {columnTasks.length === 0 ? <p className="af-empty-column">{t("app", "empty_column")}</p> : null}
                                {columnTasks.map((task, index) => (
                                    <button
                                        key={task.id}
                                        type="button"
                                        className="af-card"
                                        data-selected={selectedId === task.id ? "true" : undefined}
                                        draggable={canMutateRemote}
                                        onDragStart={(event) => {
                                            setDraggingId(task.id);
                                            event.dataTransfer.setData("text/task-id", task.id);
                                            event.dataTransfer.effectAllowed = "move";
                                        }}
                                        onDragEnd={() => {
                                            setDraggingId(null);
                                            setDragOverKey(null);
                                        }}
                                        onDragOver={(event) => {
                                            if (!canMutateRemote || !draggingId || draggingId === task.id) return;
                                            event.preventDefault();
                                            event.stopPropagation();
                                        }}
                                        onDrop={(event) => {
                                            if (!canMutateRemote) return;
                                            event.preventDefault();
                                            event.stopPropagation();
                                            const taskId = event.dataTransfer.getData("text/task-id") || draggingId;
                                            if (!taskId) return;
                                            const ids = columnTasks.map((item) => item.id).filter((id) => id !== taskId);
                                            ids.splice(index, 0, taskId);
                                            void setStatus(taskId, status.key, ids);
                                            setDraggingId(null);
                                            setDragOverKey(null);
                                        }}
                                        onClick={() => setSelectedId(task.id)}
                                    >
                                        <span className="af-card-title-row">
                                            <PriorityIcon priority={task.priority} />
                                            <span className="af-card-title">{task.title}</span>
                                        </span>
                                        <span className="af-card-desc">{task.summary?.trim() || t("app", "no_description")}</span>
                                        <span className="af-card-meta">
                                            {(task.label_ids ?? []).map((labelId) => {
                                                const label = labelById.get(labelId);
                                                if (!label) return null;
                                                return (
                                                    <span key={label.id} className="af-chip af-label-chip" style={{ borderColor: label.color }}>
                                                        <span className="ink-swatch" style={{ background: label.color, width: "0.65rem", height: "0.65rem" }} aria-hidden />
                                                        {label.name}
                                                    </span>
                                                );
                                            })}
                                            {subtaskProgress(task.subtasks)}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </section>
                    );
                })}
            </div>

            <Modal
                open={Boolean(selected)}
                title={selected?.title ?? t("app", "issue_details")}
                size="lg"
                onClose={() => setSelectedId(null)}
                pending={pending}
                footer={
                    selected ? (
                        <>
                            {canMutateRemote ? (
                                <Button variant="primary" loading={pending} onPress={() => void saveSelectedEdits()}>
                                    {t("app", "save_issue")}
                                </Button>
                            ) : null}
                            {canMutateRemote ? (
                                <IconButton
                                    icon={Trash2}
                                    label={t("app", "delete_task")}
                                    danger
                                    onPress={() =>
                                        askDelete(t("app", "delete_task"), async () => {
                                            await api(`/v1/projects/${projectId}/tasks/${selected.id}`, { method: "DELETE" });
                                            setSelectedId(null);
                                            await load();
                                        })
                                    }
                                />
                            ) : null}
                        </>
                    ) : null
                }
            >
                {selected ? (
                    <div className="af-stack">
                        <TextField label={t("app", "title")} value={editTitle} onChangeText={setEditTitle} />
                        <TextArea label={t("app", "description")} value={editSummary} onChangeText={setEditSummary} rows={4} />
                        <div className="af-row">
                            <Select label={t("app", "status")} value={editStatus} onChange={setEditStatus} options={statusOptions} />
                            <Select
                                label={t("app", "priority")}
                                value={editPriority}
                                onChange={setEditPriority}
                                options={[
                                    { value: "High", label: "High" },
                                    { value: "Medium", label: "Medium" },
                                    { value: "Low", label: "Low" },
                                ]}
                            />
                            <Select
                                label={t("app", "filter_epic")}
                                value={editEpic || "none"}
                                onChange={(value) => setEditEpic(value === "none" ? "" : value)}
                                options={[
                                    { value: "none", label: t("app", "no_epic") },
                                    ...epics.map((epic) => ({ value: epic.id, label: epic.title })),
                                ]}
                            />
                        </div>

                        {canModerate ? (
                            <ChecklistCombobox
                                label={t("app", "assignees")}
                                value={selected.assignee_ids}
                                onChange={(ids) => void saveAssignees(ids)}
                                searchPlaceholder={t("app", "assignees_search")}
                                options={members.map((m) => ({
                                    value: m.user_id,
                                    label: m.display_name,
                                    description: m.email,
                                }))}
                            />
                        ) : null}

                        {canMutateRemote ? (
                            <ChecklistCombobox
                                label={t("app", "labels")}
                                value={editLabels}
                                onChange={(ids) => void saveTaskLabels(ids)}
                                searchPlaceholder={t("app", "search")}
                                options={labels.map((label) => ({ value: label.id, label: label.name }))}
                            />
                        ) : null}

                        <h3 className="af-panel-title" style={{ marginBottom: 0 }}>
                            {t("app", "subtasks")}
                        </h3>
                        <ul className="af-quiet-list">
                            {selected.subtasks.map((sub) => (
                                <li key={sub.id} className="af-member-row">
                                    <Checkbox label={sub.text} checked={sub.done} onChange={() => void toggleSubtask(sub)} />
                                    {canMutateRemote ? (
                                        <IconButton
                                            icon={Trash2}
                                            label={t("app", "delete_subtask")}
                                            danger
                                            onPress={() =>
                                                askDelete(t("app", "delete_subtask"), async () => {
                                                    await api(`/v1/projects/${projectId}/tasks/${selected.id}/subtasks`, {
                                                        method: "PATCH",
                                                        body: JSON.stringify({ id: sub.id, delete: true }),
                                                    });
                                                    await load();
                                                })
                                            }
                                        />
                                    ) : null}
                                </li>
                            ))}
                        </ul>
                        {canMutateRemote ? (
                            <form onSubmit={(e) => void addSubtask(e)} className="af-row">
                                <TextField label={t("app", "subtasks")} value={subtaskText} onChangeText={setSubtaskText} />
                                <IconButton icon={Plus} label={t("app", "create")} variant="primary" onPress={() => void addSubtask({ preventDefault() {} } as React.FormEvent)} />
                            </form>
                        ) : null}

                        <h3 className="af-panel-title" style={{ marginBottom: 0 }}>
                            {t("app", "attachments")}
                        </h3>
                        <div className="af-stack">
                            {selected.attachments.map((att) => (
                                <div key={att.id} className="af-attachment">
                                    {att.mime_type.startsWith("image/") ? (
                                        <img src={apiUrl(att.url)} alt={att.filename} />
                                    ) : (
                                        <PlainLink href={apiUrl(att.url)} target="_blank" rel="noreferrer">
                                            {att.filename}
                                        </PlainLink>
                                    )}
                                    {canMutateRemote ? (
                                        <IconButton
                                            icon={Trash2}
                                            label={t("app", "delete")}
                                            danger
                                            onPress={() =>
                                                askDelete(t("app", "delete"), async () => {
                                                    await api(`/v1/projects/${projectId}/tasks/${selected.id}/attachments/${att.id}`, {
                                                        method: "DELETE",
                                                    });
                                                    await load();
                                                })
                                            }
                                        />
                                    ) : null}
                                </div>
                            ))}
                            {canMutateRemote ? <FileButton label={t("app", "choose_file")} onFiles={(files) => void uploadAttachment(files)} /> : null}
                        </div>

                        <h3 className="af-panel-title" style={{ marginBottom: 0 }}>
                            {t("app", "comments")}
                        </h3>
                        <ul className="af-quiet-list">
                            {comments.map((c) => (
                                <li key={c.id} className="af-comment af-member-row">
                                    <span>
                                        <strong>{c.author_display_name}</strong>: {c.body}
                                    </span>
                                    <IconButton
                                        icon={Trash2}
                                        label={t("app", "delete_comment")}
                                        danger
                                        onPress={() =>
                                            askDelete(t("app", "delete_comment"), async () => {
                                                await api(`/v1/projects/${projectId}/tasks/${selected.id}/comments/${c.id}`, {
                                                    method: "DELETE",
                                                });
                                                const res = await api<{ comments: Comment[] }>(
                                                    `/v1/projects/${projectId}/tasks/${selected.id}/comments`,
                                                );
                                                setComments(res.comments);
                                            })
                                        }
                                    />
                                </li>
                            ))}
                        </ul>
                        <form onSubmit={(e) => void addComment(e)} className="af-stack">
                            <TextArea label={t("app", "add_comment")} value={comment} onChangeText={setComment} />
                            <Button type="submit" variant="primary">
                                {t("app", "add_comment")}
                            </Button>
                        </form>
                    </div>
                ) : null}
            </Modal>

            <Modal
                open={issueModal !== null}
                title={t("app", "create_issue_title")}
                onClose={() => setIssueModal(null)}
                pending={pending}
                footer={
                    <>
                        <Button variant="secondary" disabled={pending} onPress={() => setIssueModal(null)}>
                            {t("app", "cancel")}
                        </Button>
                        <Button variant="primary" loading={pending} onPress={() => void saveIssue()}>
                            {t("app", "create")}
                        </Button>
                    </>
                }
            >
                <form onSubmit={(e) => void saveIssue(e)} className="af-stack">
                    <TextField label={t("app", "title")} value={issueTitle} onChangeText={setIssueTitle} />
                    <TextArea label={t("app", "description")} value={issueSummary} onChangeText={setIssueSummary} />
                    <Select label={t("app", "status")} value={issueStatus} onChange={setIssueStatus} options={statusOptions} />
                    <Select
                        label={t("app", "priority")}
                        value={issuePriority}
                        onChange={setIssuePriority}
                        options={[
                            { value: "High", label: "High" },
                            { value: "Medium", label: "Medium" },
                            { value: "Low", label: "Low" },
                        ]}
                    />
                    <Select
                        label={t("app", "filter_epic")}
                        value={issueEpic || "none"}
                        onChange={(value) => setIssueEpic(value === "none" ? "" : value)}
                        options={[{ value: "none", label: t("app", "no_epic") }, ...epics.map((epic) => ({ value: epic.id, label: epic.title }))]}
                    />
                    <ChecklistCombobox
                        label={t("app", "labels")}
                        value={issueLabels}
                        onChange={setIssueLabels}
                        searchPlaceholder={t("app", "search")}
                        options={labels.map((label) => ({ value: label.id, label: label.name }))}
                    />
                </form>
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
