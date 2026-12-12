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
import { CalendarRange, ChevronDown, FilterX, Layers, LayoutGrid, Plus, Trash2 } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppChrome } from "@/components/AppChrome";
import { PlainLink } from "@/components/PlainLink";
import { ScrollToTop } from "@/components/ScrollToTop";
import { api, apiUrl } from "@/lib/api";
import { loadBoardFold, saveBoardFold } from "@/lib/board-fold";
import { boardQueryString, parseBoardQuery, type BoardGrouping, type BoardQueryState } from "@/lib/board-query";
import {
    emptyPageInfo,
    fetchAllPages,
    mergeById,
    mergeByKey,
    useInfiniteSentinel,
    withPageQuery,
    type PageInfo,
} from "@/lib/page";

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

function ColumnLoadMore({ enabled, onLoadMore }: { enabled: boolean; onLoadMore: () => void }) {
    const ref = useInfiniteSentinel(onLoadMore, enabled);
    if (!enabled) return null;
    return <div ref={ref} className="af-column-sentinel" style={{ height: 1 }} aria-hidden />;
}

function tasksByStatusMap(taskList: Task[], statuses: ProjectStatus[]) {
    const map = new Map<string, Task[]>();
    for (const status of statuses) map.set(status.key, []);
    for (const task of taskList) {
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
}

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
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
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
    const [commentsPage, setCommentsPage] = useState<PageInfo>(emptyPageInfo());
    const [commentsLoading, setCommentsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [query, setQuery] = useState(() => parseBoardQuery(new URLSearchParams(searchParams.toString())).q);
    const [debouncedQuery, setDebouncedQuery] = useState(() => parseBoardQuery(new URLSearchParams(searchParams.toString())).q);
    const [epicFilter, setEpicFilter] = useState(() => parseBoardQuery(new URLSearchParams(searchParams.toString())).epic);
    const [sprintFilter, setSprintFilter] = useState(() => parseBoardQuery(new URLSearchParams(searchParams.toString())).sprint);
    const [labelFilter, setLabelFilter] = useState(() => parseBoardQuery(new URLSearchParams(searchParams.toString())).label);
    const [assigneeFilter, setAssigneeFilter] = useState(() => parseBoardQuery(new URLSearchParams(searchParams.toString())).assignee);
    const [taskPages, setTaskPages] = useState<Record<string, PageInfo>>({});
    const [epicsPage, setEpicsPage] = useState<PageInfo>(emptyPageInfo());
    const [sprintsPage, setSprintsPage] = useState<PageInfo>(emptyPageInfo());
    const [labelsPage, setLabelsPage] = useState<PageInfo>(emptyPageInfo());
    const [membersPage, setMembersPage] = useState<PageInfo>(emptyPageInfo());
    const [loadingMoreKey, setLoadingMoreKey] = useState<string | null>(null);
    const [boardGrouping, setBoardGrouping] = useState<BoardGrouping>(
        () => parseBoardQuery(new URLSearchParams(searchParams.toString())).view,
    );
    const [collapsedLanes, setCollapsedLanes] = useState<Set<string>>(() => new Set(loadBoardFold(projectId).lanes));
    const [collapsedColumns, setCollapsedColumns] = useState<Set<string>>(() => new Set(loadBoardFold(projectId).columns));
    const urlSyncReady = useRef(false);
    const lastWrittenQuery = useRef(searchParams.toString());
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

    const taskFilterParams = useMemo(
        () => ({
            q: debouncedQuery.trim() || undefined,
            epic_id: epicFilter.length ? epicFilter : undefined,
            sprint_id: sprintFilter.length ? sprintFilter : undefined,
            label_id: labelFilter.length ? labelFilter : undefined,
            assignee_id: assigneeFilter.length ? assigneeFilter : undefined,
        }),
        [assigneeFilter, debouncedQuery, epicFilter, labelFilter, sprintFilter],
    );

    const loadCatalog = useCallback(async () => {
        const me = await api<{ user: User }>("/v1/auth/me");
        setUser(me.user);
        const [projectRes, statusList, epicsRes, sprintsRes, labelsRes, membersRes] = await Promise.all([
            api<{ project: Project }>(`/v1/projects/${projectId}`),
            fetchAllPages<ProjectStatus>(`/v1/projects/${projectId}/statuses`, "statuses"),
            api<{ epics: Epic[]; page: PageInfo }>(withPageQuery(`/v1/projects/${projectId}/epics`, { limit: 40 })),
            api<{ sprints: Sprint[]; page: PageInfo }>(withPageQuery(`/v1/projects/${projectId}/sprints`, { limit: 40 })),
            api<{ labels: ProjectLabel[]; page: PageInfo }>(withPageQuery(`/v1/projects/${projectId}/labels`, { limit: 40 })),
            api<{ members: Member[]; page: PageInfo }>(withPageQuery(`/v1/projects/${projectId}/members`, { limit: 40 })),
        ]);
        setProject(projectRes.project);
        setStatuses(statusList);
        setEpics(epicsRes.epics);
        setEpicsPage(epicsRes.page);
        setSprints(sprintsRes.sprints);
        setSprintsPage(sprintsRes.page);
        setLabels(labelsRes.labels);
        setLabelsPage(labelsRes.page);
        setMembers(membersRes.members);
        setMembersPage(membersRes.page);
        if (projectRes.project.accent in accents) {
            setAccent(projectRes.project.accent as AccentId, PROFILE_THEME_ORIGIN);
        }
        return statusList;
    }, [projectId, setAccent]);

    const loadTasksForStatuses = useCallback(
        async (statusList: ProjectStatus[], replace: boolean) => {
            const pages: Record<string, PageInfo> = {};
            const batches = await Promise.all(
                statusList.map(async (status) => {
                    const res = await api<{ tasks: Task[]; page: PageInfo }>(
                        withPageQuery(`/v1/projects/${projectId}/tasks`, {
                            status: status.key,
                            limit: 40,
                            ...taskFilterParams,
                        }),
                    );
                    pages[status.key] = res.page;
                    return res.tasks;
                }),
            );
            const next = batches.flat();
            setTaskPages(pages);
            setTasks((prev) => (replace ? next : mergeById(prev, next)));
        },
        [projectId, taskFilterParams],
    );

    const load = useCallback(async () => {
        try {
            const statusList = await loadCatalog();
            await loadTasksForStatuses(statusList, true);
            setError(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : t("errors", "UNKNOWN"));
        }
    }, [loadCatalog, loadTasksForStatuses, t]);

    const loadMoreTasks = useCallback(
        async (statusKey: string) => {
            const page = taskPages[statusKey];
            if (!page?.has_more || !page.next_cursor || loadingMoreKey) return;
            setLoadingMoreKey(statusKey);
            try {
                const res = await api<{ tasks: Task[]; page: PageInfo }>(
                    withPageQuery(`/v1/projects/${projectId}/tasks`, {
                        status: statusKey,
                        cursor: page.next_cursor,
                        limit: 40,
                        ...taskFilterParams,
                    }),
                );
                setTasks((prev) => mergeById(prev, res.tasks));
                setTaskPages((prev) => ({ ...prev, [statusKey]: res.page }));
            } catch (err) {
                setError(err instanceof Error ? err.message : t("errors", "UNKNOWN"));
            } finally {
                setLoadingMoreKey(null);
            }
        },
        [loadingMoreKey, projectId, t, taskFilterParams, taskPages],
    );

    const loadMoreEpics = useCallback(async () => {
        if (!epicsPage.has_more || !epicsPage.next_cursor) return;
        setLoadingMoreKey("epics");
        try {
            const res = await api<{ epics: Epic[]; page: PageInfo }>(
                withPageQuery(`/v1/projects/${projectId}/epics`, { cursor: epicsPage.next_cursor, limit: 40 }),
            );
            setEpics((prev) => mergeById(prev, res.epics));
            setEpicsPage(res.page);
        } finally {
            setLoadingMoreKey(null);
        }
    }, [epicsPage, projectId]);

    const loadMoreSprints = useCallback(async () => {
        if (!sprintsPage.has_more || !sprintsPage.next_cursor) return;
        setLoadingMoreKey("sprints");
        try {
            const res = await api<{ sprints: Sprint[]; page: PageInfo }>(
                withPageQuery(`/v1/projects/${projectId}/sprints`, { cursor: sprintsPage.next_cursor, limit: 40 }),
            );
            setSprints((prev) => mergeById(prev, res.sprints));
            setSprintsPage(res.page);
        } finally {
            setLoadingMoreKey(null);
        }
    }, [projectId, sprintsPage]);

    const loadMoreLabels = useCallback(async () => {
        if (!labelsPage.has_more || !labelsPage.next_cursor) return;
        setLoadingMoreKey("labels");
        try {
            const res = await api<{ labels: ProjectLabel[]; page: PageInfo }>(
                withPageQuery(`/v1/projects/${projectId}/labels`, { cursor: labelsPage.next_cursor, limit: 40 }),
            );
            setLabels((prev) => mergeById(prev, res.labels));
            setLabelsPage(res.page);
        } finally {
            setLoadingMoreKey(null);
        }
    }, [labelsPage, projectId]);

    const loadMoreMembers = useCallback(async () => {
        if (!membersPage.has_more || !membersPage.next_cursor) return;
        setLoadingMoreKey("members");
        try {
            const res = await api<{ members: Member[]; page: PageInfo }>(
                withPageQuery(`/v1/projects/${projectId}/members`, { cursor: membersPage.next_cursor, limit: 40 }),
            );
            setMembers((prev) => mergeByKey(prev, res.members, (m) => m.user_id));
            setMembersPage(res.page);
        } finally {
            setLoadingMoreKey(null);
        }
    }, [membersPage, projectId]);

    const loadCommentsPage = useCallback(
        async (taskId: string, cursor?: string | null, replace = false) => {
            setCommentsLoading(true);
            try {
                const res = await api<{ comments: Comment[]; page: PageInfo }>(
                    withPageQuery(`/v1/projects/${projectId}/tasks/${taskId}/comments`, {
                        cursor: cursor || undefined,
                        limit: 40,
                    }),
                );
                setComments((prev) => (replace ? res.comments : mergeById(prev, res.comments)));
                setCommentsPage(res.page);
            } finally {
                setCommentsLoading(false);
            }
        },
        [projectId],
    );

    useEffect(() => {
        let cancelled = false;
        void (async () => {
            try {
                const statusList = await loadCatalog();
                if (cancelled) return;
                await loadTasksForStatuses(statusList, true);
                if (!cancelled) setError(null);
            } catch (err) {
                if (!cancelled) setError(err instanceof Error ? err.message : t("errors", "UNKNOWN"));
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [loadCatalog, projectId, t]);

    useEffect(() => {
        const timer = window.setTimeout(() => setDebouncedQuery(query), 250);
        return () => window.clearTimeout(timer);
    }, [query]);

    useEffect(() => {
        urlSyncReady.current = true;
    }, []);

    const skipFoldSave = useRef(true);
    useEffect(() => {
        const fold = loadBoardFold(projectId);
        setCollapsedLanes(new Set(fold.lanes));
        setCollapsedColumns(new Set(fold.columns));
        skipFoldSave.current = true;
    }, [projectId]);

    useEffect(() => {
        if (skipFoldSave.current) {
            skipFoldSave.current = false;
            return;
        }
        saveBoardFold(projectId, {
            columns: [...collapsedColumns],
            lanes: [...collapsedLanes],
        });
    }, [collapsedColumns, collapsedLanes, projectId]);

    const boardQueryState = useMemo<BoardQueryState>(
        () => ({
            q: debouncedQuery,
            epic: epicFilter,
            sprint: sprintFilter,
            label: labelFilter,
            assignee: assigneeFilter,
            view: boardGrouping,
        }),
        [assigneeFilter, boardGrouping, debouncedQuery, epicFilter, labelFilter, sprintFilter],
    );

    useEffect(() => {
        if (!urlSyncReady.current) return;
        const next = boardQueryString(boardQueryState, new URLSearchParams(searchParams.toString()));
        if (next === searchParams.toString()) {
            lastWrittenQuery.current = next;
            return;
        }
        lastWrittenQuery.current = next;
        router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false });
    }, [boardQueryState, pathname, router, searchParams]);

    useEffect(() => {
        const current = searchParams.toString();
        if (current === lastWrittenQuery.current) return;
        const parsed = parseBoardQuery(new URLSearchParams(current));
        lastWrittenQuery.current = current;
        setQuery(parsed.q);
        setDebouncedQuery(parsed.q);
        setEpicFilter(parsed.epic);
        setSprintFilter(parsed.sprint);
        setLabelFilter(parsed.label);
        setAssigneeFilter(parsed.assignee);
        setBoardGrouping(parsed.view);
    }, [searchParams]);

    useEffect(() => {
        if (boardGrouping === "tasks") return;
        for (const status of statuses) {
            const page = taskPages[status.key];
            if (page?.has_more && page.next_cursor) {
                void loadMoreTasks(status.key);
                break;
            }
        }
    }, [boardGrouping, loadMoreTasks, statuses, taskPages]);

    const filtersReady = useRef(false);
    useEffect(() => {
        filtersReady.current = false;
    }, [projectId]);
    useEffect(() => {
        if (!statuses.length) return;
        if (!filtersReady.current) {
            filtersReady.current = true;
            return;
        }
        void loadTasksForStatuses(statuses, true).catch((err) => {
            setError(err instanceof Error ? err.message : t("errors", "UNKNOWN"));
        });
    }, [loadTasksForStatuses, statuses, t, taskFilterParams]);

    useEffect(() => {
        if (!selectedId) {
            setComments([]);
            setCommentsPage(emptyPageInfo());
            return;
        }
        void loadCommentsPage(selectedId, null, true);
    }, [loadCommentsPage, selectedId]);

    useEffect(() => {
        if (!selectedId) return;
        const task = tasks.find((item) => item.id === selectedId);
        if (!task) return;
        setEditTitle(task.title);
        setEditSummary(task.summary ?? "");
        setEditPriority(priorityLabel(task.priority));
        setEditStatus(task.status);
        setEditEpic(task.epic_id ?? "");
        setEditLabels(task.label_ids ?? []);
    }, [selectedId, tasks]);

    const statusOptions = useMemo(
        () => statuses.map((status) => ({ value: status.key, label: status.name, swatch: status.color })),
        [statuses],
    );

    const labelById = useMemo(() => new Map(labels.map((label) => [label.id, label])), [labels]);

    const epicLanes = useMemo(() => {
        const lanes = epics.map((epic) => ({
            id: epic.id,
            title: epic.title,
            tasks: tasks.filter((task) => task.epic_id === epic.id),
        }));
        const unscoped = tasks.filter((task) => !task.epic_id);
        if (unscoped.length || !lanes.length) {
            lanes.push({ id: FILTER_NONE, title: t("app", "no_epic"), tasks: unscoped });
        }
        return lanes;
    }, [epics, t, tasks]);

    const sprintLanes = useMemo(() => {
        const lanes = sprints.map((sprint) => {
            const sprintEpics = epics.filter((epic) => epic.sprint_id === sprint.id);
            const epicGroups = sprintEpics.map((epic) => ({
                id: epic.id,
                title: epic.title,
                tasks: tasks.filter((task) => task.epic_id === epic.id),
            }));
            return {
                id: sprint.id,
                title: sprint.name,
                epics: epicGroups,
                taskCount: epicGroups.reduce((sum, group) => sum + group.tasks.length, 0),
            };
        });
        const backlogEpics = epics.filter((epic) => !epic.sprint_id);
        const backlogGroups = backlogEpics.map((epic) => ({
            id: epic.id,
            title: epic.title,
            tasks: tasks.filter((task) => task.epic_id === epic.id),
        }));
        const unscoped = tasks.filter((task) => !task.epic_id);
        if (unscoped.length || !backlogGroups.length) {
            backlogGroups.push({ id: FILTER_NONE, title: t("app", "no_epic"), tasks: unscoped });
        }
        lanes.push({
            id: FILTER_NONE,
            title: t("app", "backlog"),
            epics: backlogGroups,
            taskCount: backlogGroups.reduce((sum, group) => sum + group.tasks.length, 0),
        });
        return lanes;
    }, [epics, sprints, t, tasks]);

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
        await loadCommentsPage(selectedId, null, true);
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

    function toggleCollapsed(setter: typeof setCollapsedLanes, id: string) {
        setter((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }

    function renderKanban(scopeTasks: Task[], scopeKey = "all"): ReactNode {
        const scopedByStatus = tasksByStatusMap(scopeTasks, statuses);
        return (
            <div className="af-kanban">
                {statuses.map((status) => {
                    const columnTasks = scopedByStatus.get(status.key) ?? [];
                    const dropKey = `${scopeKey}::${status.key}`;
                    const columnId = dropKey;
                    const columnCollapsed = collapsedColumns.has(columnId);
                    return (
                        <section
                            key={`${scopeKey}-${status.id}`}
                            className="af-column"
                            data-collapsed={columnCollapsed ? "true" : undefined}
                            data-drop={dragOverKey === dropKey || dragOverStatusId === status.id ? "true" : undefined}
                            onDragOver={(event) => {
                                event.preventDefault();
                                if (dragStatusId) {
                                    if (dragStatusId !== status.id) setDragOverStatusId(status.id);
                                    return;
                                }
                                if (!canMutateRemote) return;
                                setDragOverKey(dropKey);
                            }}
                            onDragLeave={() => {
                                setDragOverKey((key) => (key === dropKey ? null : key));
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
                                if (boardGrouping === "tasks") {
                                    const without = columnTasks.filter((task) => task.id !== taskId).map((task) => task.id);
                                    void setStatus(taskId, status.key, [...without, taskId]);
                                } else {
                                    void setStatus(taskId, status.key);
                                }
                                setDraggingId(null);
                            }}
                        >
                            <div
                                className="af-column-head"
                                style={{ ["--af-status-color" as string]: status.color }}
                                draggable={canModerate && boardGrouping === "tasks"}
                                onDragStart={(event) => {
                                    if ((event.target as HTMLElement).closest("button")) {
                                        event.preventDefault();
                                        return;
                                    }
                                    if (boardGrouping !== "tasks") {
                                        event.preventDefault();
                                        return;
                                    }
                                    setDraggingId(null);
                                    setDragStatusId(status.id);
                                    event.dataTransfer.setData("text/status-id", status.id);
                                    event.dataTransfer.effectAllowed = "move";
                                }}
                                onDragEnd={() => {
                                    setDragStatusId(null);
                                    setDragOverStatusId(null);
                                }}
                                onDoubleClick={(event) => {
                                    if ((event.target as HTMLElement).closest("button")) return;
                                    event.preventDefault();
                                    toggleCollapsed(setCollapsedColumns, columnId);
                                }}
                            >
                                <h2 className="af-column-title">{status.name}</h2>
                                <div className="af-status-actions">
                                    <span className="af-column-count">{columnTasks.length}</span>
                                    {!columnCollapsed && canMutateRemote ? (
                                        <IconButton icon={Plus} label={t("app", "add_issue_here")} onPress={() => openCreateIssue(status.key)} />
                                    ) : null}
                                    <span className="af-column-fold">
                                        <IconButton
                                            icon={ChevronDown}
                                            label={columnCollapsed ? t("app", "expand") : t("app", "collapse")}
                                            onPress={() => toggleCollapsed(setCollapsedColumns, columnId)}
                                        />
                                    </span>
                                </div>
                            </div>
                            <div className="af-column-body" aria-hidden={columnCollapsed || undefined}>
                                {columnTasks.length === 0 ? <p className="af-empty-column">{t("app", "empty_column")}</p> : null}
                                {columnTasks.map((task, index) => (
                                    <button
                                        key={task.id}
                                        type="button"
                                        className="af-card"
                                        data-selected={selectedId === task.id ? "true" : undefined}
                                        draggable={canMutateRemote}
                                        onDragStart={(event) => {
                                            setDragStatusId(null);
                                            setDraggingId(task.id);
                                            event.dataTransfer.setData("text/task-id", task.id);
                                            event.dataTransfer.setData("text/plain", task.id);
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
                                            if (boardGrouping === "tasks") {
                                                const ids = columnTasks.map((item) => item.id).filter((id) => id !== taskId);
                                                ids.splice(index, 0, taskId);
                                                void setStatus(taskId, status.key, ids);
                                            } else {
                                                void setStatus(taskId, status.key);
                                            }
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
                                                        <span
                                                            className="ink-swatch"
                                                            style={{ background: label.color, width: "0.65rem", height: "0.65rem" }}
                                                            aria-hidden
                                                        />
                                                        {label.name}
                                                    </span>
                                                );
                                            })}
                                            {subtaskProgress(task.subtasks)}
                                        </span>
                                    </button>
                                ))}
                                {boardGrouping === "tasks" ? (
                                    <ColumnLoadMore
                                        enabled={Boolean(taskPages[status.key]?.has_more)}
                                        onLoadMore={() => void loadMoreTasks(status.key)}
                                    />
                                ) : null}
                            </div>
                        </section>
                    );
                })}
            </div>
        );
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
                    hasMore={epicsPage.has_more}
                    loadingMore={loadingMoreKey === "epics"}
                    onLoadMore={() => void loadMoreEpics()}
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
                    hasMore={sprintsPage.has_more}
                    loadingMore={loadingMoreKey === "sprints"}
                    onLoadMore={() => void loadMoreSprints()}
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
                    hasMore={labelsPage.has_more}
                    loadingMore={loadingMoreKey === "labels"}
                    onLoadMore={() => void loadMoreLabels()}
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
                    hasMore={membersPage.has_more}
                    loadingMore={loadingMoreKey === "members"}
                    onLoadMore={() => void loadMoreMembers()}
                    options={[
                        { value: FILTER_NONE, label: t("app", "no_assignee") },
                        ...members.map((m) => ({ value: m.user_id, label: m.display_name, description: m.email })),
                    ]}
                />
                <div className="af-filter-clear">
                    <IconButton
                        icon={FilterX}
                        label={t("app", "clear_filters")}
                        variant="secondary"
                        size="icon"
                        disabled={
                            !query.trim() &&
                            !epicFilter.length &&
                            !sprintFilter.length &&
                            !labelFilter.length &&
                            !assigneeFilter.length
                        }
                        onPress={() => {
                            setQuery("");
                            setDebouncedQuery("");
                            setEpicFilter([]);
                            setSprintFilter([]);
                            setLabelFilter([]);
                            setAssigneeFilter([]);
                        }}
                    />
                </div>
                <div className="af-icon-toggle" role="group" aria-label={t("app", "board_view")}>
                    <IconButton
                        icon={LayoutGrid}
                        label={t("app", "view_all_tasks")}
                        pressed={boardGrouping === "tasks"}
                        onPress={() => setBoardGrouping("tasks")}
                    />
                    <IconButton
                        icon={Layers}
                        label={t("app", "view_by_epics")}
                        pressed={boardGrouping === "epics"}
                        onPress={() => setBoardGrouping("epics")}
                    />
                    <IconButton
                        icon={CalendarRange}
                        label={t("app", "view_by_sprints")}
                        pressed={boardGrouping === "sprints"}
                        onPress={() => setBoardGrouping("sprints")}
                    />
                </div>
            </div>

            {boardGrouping === "tasks" ? renderKanban(tasks, "all") : null}

            {boardGrouping === "epics" ? (
                <div className="af-board-lanes">
                    {epicLanes.map((lane) => {
                        const laneId = `epic-${lane.id}`;
                        const collapsed = collapsedLanes.has(laneId);
                        return (
                            <section key={lane.id} className="af-board-lane" data-collapsed={collapsed ? "true" : undefined}>
                                <button
                                    type="button"
                                    className="af-board-lane-head"
                                    aria-expanded={!collapsed}
                                    aria-label={collapsed ? t("app", "expand") : t("app", "collapse")}
                                    onClick={() => toggleCollapsed(setCollapsedLanes, laneId)}
                                >
                                    <span className="af-board-lane-title">{lane.title}</span>
                                    <div className="af-board-lane-actions">
                                        <span className="af-board-lane-meta">{lane.tasks.length}</span>
                                        <span className="af-board-lane-fold" aria-hidden>
                                            <ChevronDown size={15} strokeWidth={2.5} />
                                        </span>
                                    </div>
                                </button>
                                <div className="af-board-lane-body">
                                    <div className="af-board-lane-body-inner">{renderKanban(lane.tasks, laneId)}</div>
                                </div>
                            </section>
                        );
                    })}
                </div>
            ) : null}

            {boardGrouping === "sprints" ? (
                <div className="af-board-lanes">
                    {sprintLanes.map((lane) => {
                        const laneId = `sprint-${lane.id}`;
                        const collapsed = collapsedLanes.has(laneId);
                        return (
                            <section key={lane.id} className="af-board-lane" data-collapsed={collapsed ? "true" : undefined}>
                                <button
                                    type="button"
                                    className="af-board-lane-head"
                                    aria-expanded={!collapsed}
                                    aria-label={collapsed ? t("app", "expand") : t("app", "collapse")}
                                    onClick={() => toggleCollapsed(setCollapsedLanes, laneId)}
                                >
                                    <span className="af-board-lane-title">{lane.title}</span>
                                    <div className="af-board-lane-actions">
                                        <span className="af-board-lane-meta">{lane.taskCount}</span>
                                        <span className="af-board-lane-fold" aria-hidden>
                                            <ChevronDown size={15} strokeWidth={2.5} />
                                        </span>
                                    </div>
                                </button>
                                <div className="af-board-lane-body">
                                    <div className="af-board-lane-body-inner">
                                        <div className="af-board-lane-nested">
                                            {lane.epics.map((epicLane) => {
                                                const epicLaneId = `${laneId}-epic-${epicLane.id}`;
                                                const epicCollapsed = collapsedLanes.has(epicLaneId);
                                                return (
                                                    <section
                                                        key={epicLane.id}
                                                        className="af-board-lane"
                                                        data-collapsed={epicCollapsed ? "true" : undefined}
                                                    >
                                                        <button
                                                            type="button"
                                                            className="af-board-lane-head"
                                                            aria-expanded={!epicCollapsed}
                                                            aria-label={epicCollapsed ? t("app", "expand") : t("app", "collapse")}
                                                            onClick={() => toggleCollapsed(setCollapsedLanes, epicLaneId)}
                                                        >
                                                            <span className="af-board-lane-title">{epicLane.title}</span>
                                                            <div className="af-board-lane-actions">
                                                                <span className="af-board-lane-meta">{epicLane.tasks.length}</span>
                                                                <span className="af-board-lane-fold" aria-hidden>
                                                                    <ChevronDown size={15} strokeWidth={2.5} />
                                                                </span>
                                                            </div>
                                                        </button>
                                                        <div className="af-board-lane-body">
                                                            <div className="af-board-lane-body-inner">
                                                                {renderKanban(epicLane.tasks, epicLaneId)}
                                                            </div>
                                                        </div>
                                                    </section>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            </section>
                        );
                    })}
                </div>
            ) : null}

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
                        {canMutateRemote ? (
                            <>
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
                                <ChecklistCombobox
                                    label={t("app", "labels")}
                                    value={editLabels}
                                    onChange={(ids) => void saveTaskLabels(ids)}
                                    searchPlaceholder={t("app", "search")}
                                    hasMore={labelsPage.has_more}
                                    loadingMore={loadingMoreKey === "labels"}
                                    onLoadMore={() => void loadMoreLabels()}
                                    options={labels.map((label) => ({ value: label.id, label: label.name }))}
                                />
                            </>
                        ) : (
                            <>
                                <div className="af-fact">
                                    <span className="af-fact-label">{t("app", "title")}</span>
                                    <p className="af-fact-value">{selected.title}</p>
                                </div>
                                <div className="af-fact">
                                    <span className="af-fact-label">{t("app", "description")}</span>
                                    <p className="af-fact-value" data-muted={!selected.summary?.trim() ? "true" : undefined}>
                                        {selected.summary?.trim() || t("app", "no_description")}
                                    </p>
                                </div>
                                <div className="af-fact-row">
                                    <div className="af-fact">
                                        <span className="af-fact-label">{t("app", "status")}</span>
                                        <p className="af-fact-value">
                                            {statuses.find((status) => status.key === selected.status)?.name ?? selected.status}
                                        </p>
                                    </div>
                                    <div className="af-fact">
                                        <span className="af-fact-label">{t("app", "priority")}</span>
                                        <p className="af-fact-value" style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
                                            <PriorityIcon priority={selected.priority} />
                                            {priorityLabel(selected.priority)}
                                        </p>
                                    </div>
                                    <div className="af-fact">
                                        <span className="af-fact-label">{t("app", "filter_epic")}</span>
                                        <p className="af-fact-value" data-muted={!selected.epic_id ? "true" : undefined}>
                                            {epics.find((epic) => epic.id === selected.epic_id)?.title ?? t("app", "no_epic")}
                                        </p>
                                    </div>
                                </div>
                                <div className="af-fact">
                                    <span className="af-fact-label">{t("app", "labels")}</span>
                                    {(selected.label_ids ?? []).length ? (
                                        <div className="af-chip-row">
                                            {(selected.label_ids ?? []).map((labelId) => {
                                                const label = labelById.get(labelId);
                                                if (!label) return null;
                                                return (
                                                    <span key={label.id} className="af-chip af-label-chip" style={{ borderColor: label.color }}>
                                                        <span
                                                            className="ink-swatch"
                                                            style={{ background: label.color, width: "0.65rem", height: "0.65rem" }}
                                                            aria-hidden
                                                        />
                                                        {label.name}
                                                    </span>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <p className="af-fact-value" data-muted="true">
                                            {t("app", "no_label")}
                                        </p>
                                    )}
                                </div>
                            </>
                        )}

                        {canModerate ? (
                            <ChecklistCombobox
                                label={t("app", "assignees")}
                                value={selected.assignee_ids}
                                onChange={(ids) => void saveAssignees(ids)}
                                searchPlaceholder={t("app", "assignees_search")}
                                hasMore={membersPage.has_more}
                                loadingMore={loadingMoreKey === "members"}
                                onLoadMore={() => void loadMoreMembers()}
                                options={members.map((m) => ({
                                    value: m.user_id,
                                    label: m.display_name,
                                    description: m.email,
                                }))}
                            />
                        ) : selected.assignee_ids.length ? (
                            <div className="af-fact">
                                <span className="af-fact-label">{t("app", "assignees")}</span>
                                <div className="af-chip-row">
                                    {selected.assignee_ids.map((userId) => {
                                        const member = members.find((m) => m.user_id === userId);
                                        return (
                                            <span key={userId} className="af-chip">
                                                {member?.display_name ?? userId}
                                            </span>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : null}

                        <h3 className="af-panel-title" style={{ marginBottom: 0 }}>
                            {t("app", "subtasks")}
                        </h3>
                        {canMutateRemote ? (
                            <>
                                <ul className="af-quiet-list">
                                    {selected.subtasks.map((sub) => (
                                        <li key={sub.id} className="af-member-row">
                                            <Checkbox label={sub.text} checked={sub.done} onChange={() => void toggleSubtask(sub)} />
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
                                        </li>
                                    ))}
                                </ul>
                                <form onSubmit={(e) => void addSubtask(e)} className="af-row">
                                    <TextField label={t("app", "subtasks")} value={subtaskText} onChangeText={setSubtaskText} />
                                    <IconButton
                                        icon={Plus}
                                        label={t("app", "create")}
                                        variant="primary"
                                        onPress={() => void addSubtask({ preventDefault() {} } as React.FormEvent)}
                                    />
                                </form>
                            </>
                        ) : selected.subtasks.length ? (
                            <ul className="af-readonly-checks">
                                {selected.subtasks.map((sub) => (
                                    <li key={sub.id} className="af-readonly-check">
                                        <span className="ink-check" data-checked={sub.done ? "true" : "false"} aria-hidden />
                                        <span className="af-readonly-check-text">{sub.text}</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="af-fact-value" data-muted="true">
                                —
                            </p>
                        )}

                        <h3 className="af-panel-title" style={{ marginBottom: 0 }}>
                            {t("app", "attachments")}
                        </h3>
                        <div className="af-stack">
                            {selected.attachments.length ? (
                                selected.attachments.map((att) => (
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
                                ))
                            ) : (
                                <p className="af-fact-value" data-muted="true">
                                    —
                                </p>
                            )}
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
                                                await loadCommentsPage(selected.id, null, true);
                                            })
                                        }
                                    />
                                </li>
                            ))}
                        </ul>
                        {commentsPage.has_more ? (
                            <Button
                                type="button"
                                loading={commentsLoading}
                                onPress={() => void loadCommentsPage(selected.id, commentsPage.next_cursor, false)}
                            >
                                Load more
                            </Button>
                        ) : null}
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
                        hasMore={labelsPage.has_more}
                        loadingMore={loadingMoreKey === "labels"}
                        onLoadMore={() => void loadMoreLabels()}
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
            <ScrollToTop label={t("app", "scroll_to_top")} />
        </AppChrome>
    );
}
