import { Injectable } from "@nestjs/common";
import { AppError, createId, decodeCursor, emptyPageInfo, pageOf, resolvePageLimit } from "@arbeitify/lib";
import type { CreateEpicBody, CreateTaskBody, PageQuery, TaskListQuery, UpdateEpicBody, UpdateTaskBody } from "@arbeitify/dto";
import { filterIds } from "../../src/http/page-query.js";
import { PrismaService } from "../../src/prisma/prisma.service.js";
import type { RequestUser } from "../auth/auth.types.js";
import { ProjectAccessService } from "../projects/project-access.service.js";
import { StatusesService } from "../statuses/statuses.service.js";
import { HttpRemoteClient } from "./http-remote.client.js";
import { OverlayService } from "./overlay.service.js";
import { assertCanChangeStatus, assertCanEditTaskBody, assertCanMutateSubtask } from "./permissions.js";

@Injectable()
export class TasksFacadeService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly access: ProjectAccessService,
        private readonly remote: HttpRemoteClient,
        private readonly overlay: OverlayService,
        private readonly statuses: StatusesService,
    ) {}

    private mapLocalTask(task: any, assigneeIds: string[], labelIds: string[], createdBy: string | null, attachments: any[]) {
        return {
            id: task.id,
            title: task.title,
            summary: task.summary,
            status: task.status,
            priority: task.priority,
            position: task.position ?? 0,
            epic_id: task.epicId,
            depends_on: JSON.parse(task.dependsOnJson || "[]"),
            subtasks: (task.subtasks ?? []).map((s: any) => ({ id: s.id, text: s.text, done: s.done })),
            attachments,
            created_by_user_id: createdBy ?? task.createdByUserId ?? null,
            assignee_ids: assigneeIds,
            label_ids: labelIds,
        };
    }

    private mapEpic(epic: any) {
        return {
            id: epic.id,
            title: epic.title,
            description: epic.description,
            sprint_id: epic.sprintId ?? null,
        };
    }

    private async localAttachments(projectId: string, taskRef: string) {
        const rows = await this.prisma.db.attachment.findMany({ where: { projectId, taskRef } });
        return rows.map((a: any) => ({
            id: a.id,
            filename: a.filename,
            mime_type: a.mimeType,
            size: a.size,
            url: `/v1/projects/${projectId}/tasks/${taskRef}/attachments/${a.id}/content`,
        }));
    }

    async listEpics(user: RequestUser, projectId: string, pageQuery: PageQuery = {}) {
        const limit = resolvePageLimit(pageQuery.limit);
        const { project } = await this.access.requireMember(projectId, user);
        if (project.mode === "http") {
            const remote = await this.remote.listEpics(this.remote.authFromProject(project), pageQuery);
            return {
                epics: remote.epics.map((e) => ({
                    id: e.id,
                    title: e.title,
                    description: e.description ?? null,
                    sprint_id: null as string | null,
                })),
                page: remote.page,
            };
        }
        const cursor = decodeCursor<{ t: string; id: string }>(pageQuery.cursor);
        const where: Record<string, unknown> = { projectId };
        if (cursor) {
            const at = new Date(cursor.t);
            where.OR = [
                { createdAt: at, id: { gt: cursor.id } },
                { createdAt: { gt: at } },
            ];
        }
        const epics = await this.prisma.db.epic.findMany({
            where,
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
            take: limit + 1,
        });
        const { items, page } = pageOf(epics, limit, (e: any) => ({ t: e.createdAt.toISOString(), id: e.id }));
        return { epics: items.map((e: any) => this.mapEpic(e)), page };
    }

    async createEpic(user: RequestUser, projectId: string, body: CreateEpicBody) {
        const { project, role } = await this.access.requireMember(projectId, user);
        if (!this.access.isModeratorLike(role)) {
            throw new AppError({ code: "FORBIDDEN", message: "Moderator required", status: 403 });
        }
        this.access.requireWritable(project);
        if (project.mode === "http") {
            const json = await this.remote.createEpic(this.remote.authFromProject(project), body);
            const epic = (json.epic ?? json) as { id: string; title: string; description?: string | null };
            return { epic: { id: epic.id, title: epic.title, description: epic.description ?? null, sprint_id: null } };
        }
        let sprintId: string | null = body.sprint_id ?? null;
        if (sprintId) {
            const sprint = await this.prisma.db.sprint.findFirst({ where: { id: sprintId, projectId } });
            if (!sprint) {
                throw new AppError({ code: "NOT_FOUND", message: "Sprint not found", status: 404 });
            }
        }
        const epic = await this.prisma.db.epic.create({
            data: {
                id: createId("epc"),
                projectId,
                sprintId,
                title: body.title,
                description: body.description ?? null,
            },
        });
        return { epic: this.mapEpic(epic) };
    }

    async listTasks(user: RequestUser, projectId: string, query: TaskListQuery = {}) {
        const limit = resolvePageLimit(query.limit);
        const { project } = await this.access.requireMember(projectId, user);
        const labelFilter = filterIds(query.label_id);
        const assigneeFilter = filterIds(query.assignee_id);

        if (project.mode === "http") {
            const remote = await this.remote.listTasks(this.remote.authFromProject(project), query);
            let tasks = remote.tasks;
            const refs = tasks.map((t) => t.id);
            const [createdBy, assignees, labels] = await Promise.all([
                this.overlay.createdByMap(projectId, refs),
                this.overlay.assigneeMap(projectId, refs),
                this.overlay.labelMap(projectId, refs),
            ]);
            let mapped = tasks.map((t) => ({
                ...t,
                created_by_user_id: createdBy.get(t.id) ?? null,
                assignee_ids: assignees.get(t.id) ?? [],
                label_ids: labels.get(t.id) ?? [],
                attachments: t.attachments ?? [],
            }));
            if (labelFilter.ids.length || labelFilter.includeNone) {
                mapped = mapped.filter((task) => {
                    const ids = task.label_ids ?? [];
                    const matchesNone = labelFilter.includeNone && ids.length === 0;
                    const matchesId = labelFilter.ids.some((id) => ids.includes(id));
                    return matchesNone || matchesId;
                });
            }
            if (assigneeFilter.ids.length || assigneeFilter.includeNone) {
                mapped = mapped.filter((task) => {
                    const ids = task.assignee_ids ?? [];
                    const matchesNone = assigneeFilter.includeNone && ids.length === 0;
                    const matchesId = assigneeFilter.ids.some((id) => ids.includes(id));
                    return matchesNone || matchesId;
                });
            }
            const sprintFilter = filterIds(query.sprint_id);
            if (sprintFilter.ids.length || sprintFilter.includeNone) {
                mapped = mapped.filter((task) => {
                    if (sprintFilter.includeNone && !task.epic_id) return true;
                    return false;
                });
            }
            return { tasks: mapped, page: remote.page };
        }

        const and: Record<string, unknown>[] = [{ projectId }];
        if (query.status) and.push({ status: query.status });
        const needle = query.q?.trim();
        if (needle) {
            and.push({
                OR: [
                    { title: { contains: needle, mode: "insensitive" } },
                    { summary: { contains: needle, mode: "insensitive" } },
                ],
            });
        }
        const epicFilter = filterIds(query.epic_id);
        if (epicFilter.ids.length || epicFilter.includeNone) {
            const parts: Record<string, unknown>[] = [];
            if (epicFilter.includeNone) parts.push({ epicId: null });
            if (epicFilter.ids.length) parts.push({ epicId: { in: epicFilter.ids } });
            and.push({ OR: parts });
        }
        const sprintFilter = filterIds(query.sprint_id);
        if (sprintFilter.ids.length || sprintFilter.includeNone) {
            const parts: Record<string, unknown>[] = [];
            if (sprintFilter.includeNone) {
                parts.push({ epicId: null });
                parts.push({ epic: { sprintId: null } });
            }
            if (sprintFilter.ids.length) parts.push({ epic: { sprintId: { in: sprintFilter.ids } } });
            and.push({ OR: parts });
        }
        const labelConstraint = await this.overlay.taskRefIdFilter(projectId, "label", labelFilter);
        if (labelConstraint === "empty") return { tasks: [], page: emptyPageInfo() };
        if (labelConstraint) and.push({ id: labelConstraint });
        const assigneeConstraint = await this.overlay.taskRefIdFilter(projectId, "assignee", assigneeFilter);
        if (assigneeConstraint === "empty") return { tasks: [], page: emptyPageInfo() };
        if (assigneeConstraint) and.push({ id: assigneeConstraint });

        const cursor = decodeCursor<{ s?: string; p: number; id: string }>(query.cursor);
        if (cursor) {
            if (query.status) {
                and.push({
                    OR: [
                        { position: cursor.p, id: { gt: cursor.id } },
                        { position: { gt: cursor.p } },
                    ],
                });
            } else {
                and.push({
                    OR: [
                        { status: cursor.s, position: cursor.p, id: { gt: cursor.id } },
                        { status: cursor.s, position: { gt: cursor.p } },
                        { status: { gt: cursor.s } },
                    ],
                });
            }
        }

        const tasks = await this.prisma.db.task.findMany({
            where: { AND: and },
            include: { subtasks: { orderBy: { position: "asc" } } },
            orderBy: query.status
                ? [{ position: "asc" }, { id: "asc" }]
                : [{ status: "asc" }, { position: "asc" }, { id: "asc" }],
            take: limit + 1,
        });
        const { items, page } = pageOf(tasks, limit, (task: any) =>
            query.status ? { p: task.position ?? 0, id: task.id } : { s: task.status, p: task.position ?? 0, id: task.id },
        );
        const refs = items.map((t: any) => t.id);
        const [assignees, labels] = await Promise.all([
            this.overlay.assigneeMap(projectId, refs),
            this.overlay.labelMap(projectId, refs),
        ]);
        const mapped = [];
        for (const task of items) {
            const attachments = await this.localAttachments(projectId, task.id);
            mapped.push(
                this.mapLocalTask(task, assignees.get(task.id) ?? [], labels.get(task.id) ?? [], task.createdByUserId, attachments),
            );
        }
        return { tasks: mapped, page };
    }

    async getTask(user: RequestUser, projectId: string, taskId: string) {
        const { project } = await this.access.requireMember(projectId, user);
        if (project.mode === "http") {
            const task = await this.remote.getTask(this.remote.authFromProject(project), taskId);
            const [createdBy, assignees, labels] = await Promise.all([
                this.overlay.createdByMap(projectId, [taskId]),
                this.overlay.assigneeMap(projectId, [taskId]),
                this.overlay.labelMap(projectId, [taskId]),
            ]);
            return {
                task: {
                    ...task,
                    created_by_user_id: createdBy.get(taskId) ?? null,
                    assignee_ids: assignees.get(taskId) ?? [],
                    label_ids: labels.get(taskId) ?? [],
                },
            };
        }
        const task = await this.prisma.db.task.findFirst({
            where: { id: taskId, projectId },
            include: { subtasks: { orderBy: { position: "asc" } } },
        });
        if (!task) {
            throw new AppError({ code: "NOT_FOUND", message: "Task not found", status: 404 });
        }
        const [assignees, labels] = await Promise.all([
            this.overlay.assigneeMap(projectId, [taskId]),
            this.overlay.labelMap(projectId, [taskId]),
        ]);
        const attachments = await this.localAttachments(projectId, taskId);
        return {
            task: this.mapLocalTask(
                task,
                assignees.get(taskId) ?? [],
                labels.get(taskId) ?? [],
                task.createdByUserId,
                attachments,
            ),
        };
    }

    async createTask(user: RequestUser, projectId: string, body: CreateTaskBody) {
        const { project, role } = await this.access.requireMember(projectId, user);
        this.access.requireWritable(project);
        const statusKey = body.status ?? "todo";
        await this.statuses.assertValidKey(projectId, statusKey);
        if (project.mode === "http") {
            const remoteTask = await this.remote.createTask(this.remote.authFromProject(project), {
                title: body.title,
                summary: body.summary,
                status: statusKey,
                priority: body.priority ?? "Medium",
                epic_id: body.epic_id ?? null,
                subtasks: (body.subtasks ?? []).map((s: { text: string; done?: boolean }, i: number) => ({
                    id: `st_${i}`,
                    text: s.text,
                    done: Boolean(s.done),
                })),
            });
            await this.overlay.ensureOrigin(projectId, remoteTask.id, user.id);
            return this.getTask(user, projectId, remoteTask.id);
        }
        const max = await this.prisma.db.task.aggregate({
            where: { projectId, status: statusKey },
            _max: { position: true },
        });
        let position = body.position ?? ((max._max.position ?? -1) + 1);
        if (body.position !== undefined) {
            await this.prisma.db.task.updateMany({
                where: { projectId, status: statusKey, position: { gte: position } },
                data: { position: { increment: 1 } },
            });
        }
        const task = await this.prisma.db.task.create({
            data: {
                id: createId("tsk"),
                projectId,
                title: body.title,
                summary: body.summary ?? null,
                status: statusKey,
                priority: body.priority ?? "Medium",
                position,
                epicId: body.epic_id ?? null,
                createdByUserId: user.id,
                subtasks: {
                    create: (body.subtasks ?? []).map((s: { text: string; done?: boolean }, index: number) => ({
                        id: createId("sub"),
                        text: s.text,
                        done: Boolean(s.done),
                        position: index,
                    })),
                },
            },
            include: { subtasks: true },
        });
        await this.overlay.ensureOrigin(projectId, task.id, user.id);
        void role;
        return this.getTask(user, projectId, task.id);
    }

    async deleteTask(user: RequestUser, projectId: string, taskId: string) {
        const { project, role } = await this.access.requireMember(projectId, user);
        this.access.requireWritable(project);
        const current = await this.getTask(user, projectId, taskId);
        assertCanEditTaskBody({ role, user, createdByUserId: current.task.created_by_user_id });
        if (project.mode === "http") {
            throw new AppError({ code: "FORBIDDEN", message: "Remote task delete is not supported yet", status: 403 });
        }
        await this.prisma.db.task.delete({ where: { id: taskId } });
        return { ok: true };
    }

    async updateEpic(user: RequestUser, projectId: string, epicId: string, body: UpdateEpicBody) {
        const { project, role } = await this.access.requireMember(projectId, user);
        if (!this.access.isModeratorLike(role)) {
            throw new AppError({ code: "FORBIDDEN", message: "Moderator required", status: 403 });
        }
        this.access.requireWritable(project);
        if (project.mode === "http") {
            throw new AppError({ code: "FORBIDDEN", message: "Remote epic update is not supported yet", status: 403 });
        }
        const existing = await this.prisma.db.epic.findFirst({ where: { id: epicId, projectId } });
        if (!existing) {
            throw new AppError({ code: "NOT_FOUND", message: "Epic not found", status: 404 });
        }
        let sprintId = existing.sprintId;
        if (body.sprint_id !== undefined) {
            sprintId = body.sprint_id;
            if (sprintId) {
                const sprint = await this.prisma.db.sprint.findFirst({ where: { id: sprintId, projectId } });
                if (!sprint) {
                    throw new AppError({ code: "NOT_FOUND", message: "Sprint not found", status: 404 });
                }
            }
        }
        const epic = await this.prisma.db.epic.update({
            where: { id: epicId },
            data: {
                title: body.title ?? undefined,
                description: body.description === undefined ? undefined : body.description,
                sprintId,
            },
        });
        return { epic: this.mapEpic(epic) };
    }

    async deleteEpic(user: RequestUser, projectId: string, epicId: string) {
        const { project, role } = await this.access.requireMember(projectId, user);
        if (!this.access.isModeratorLike(role)) {
            throw new AppError({ code: "FORBIDDEN", message: "Moderator required", status: 403 });
        }
        this.access.requireWritable(project);
        if (project.mode === "http") {
            throw new AppError({ code: "FORBIDDEN", message: "Remote epic delete is not supported yet", status: 403 });
        }
        const epic = await this.prisma.db.epic.findFirst({ where: { id: epicId, projectId } });
        if (!epic) {
            throw new AppError({ code: "NOT_FOUND", message: "Epic not found", status: 404 });
        }
        await this.prisma.db.task.updateMany({ where: { projectId, epicId }, data: { epicId: null } });
        await this.prisma.db.epic.delete({ where: { id: epicId } });
        return { ok: true };
    }

    async reorderTasks(user: RequestUser, projectId: string, status: string, orderedIds: string[]) {
        const { project } = await this.access.requireMember(projectId, user);
        this.access.requireWritable(project);
        await this.statuses.assertValidKey(projectId, status);
        const tasks = await this.prisma.db.task.findMany({ where: { projectId, id: { in: orderedIds } } });
        if (tasks.length !== orderedIds.length) {
            throw new AppError({ code: "VALIDATION", message: "Unknown task in reorder", status: 400 });
        }
        await this.prisma.db.$transaction(
            orderedIds.map((id, index) =>
                this.prisma.db.task.update({
                    where: { id },
                    data: { status, position: index },
                }),
            ),
        );
        return { ok: true };
    }

    async updateTask(user: RequestUser, projectId: string, taskId: string, body: UpdateTaskBody) {
        const { project, role } = await this.access.requireMember(projectId, user);
        this.access.requireWritable(project);
        const current = await this.getTask(user, projectId, taskId);
        assertCanEditTaskBody({ role, user, createdByUserId: current.task.created_by_user_id });
        if (project.mode === "http") {
            await this.remote.updateTask(this.remote.authFromProject(project), taskId, body);
            return this.getTask(user, projectId, taskId);
        }
        if (body.status) {
            await this.statuses.assertValidKey(projectId, body.status);
        }
        await this.prisma.db.task.update({
            where: { id: taskId },
            data: {
                title: body.title,
                summary: body.summary,
                status: body.status,
                priority: body.priority,
                position: body.position,
                epicId: body.epic_id === undefined ? undefined : body.epic_id,
            },
        });
        return this.getTask(user, projectId, taskId);
    }

    async patchStatus(user: RequestUser, projectId: string, taskId: string, status: string) {
        const { project, role } = await this.access.requireMember(projectId, user);
        this.access.requireWritable(project);
        await this.statuses.assertValidKey(projectId, status);
        const current = await this.getTask(user, projectId, taskId);
        assertCanChangeStatus({ role, user, assigneeIds: current.task.assignee_ids });
        if (project.mode === "http") {
            await this.remote.patchStatus(this.remote.authFromProject(project), taskId, status);
            return this.getTask(user, projectId, taskId);
        }
        await this.prisma.db.task.update({ where: { id: taskId }, data: { status } });
        return this.getTask(user, projectId, taskId);
    }

    async patchSubtask(
        user: RequestUser,
        projectId: string,
        taskId: string,
        patch: { id?: string; text?: string; done?: boolean; delete?: boolean },
    ) {
        const { project, role } = await this.access.requireMember(projectId, user);
        this.access.requireWritable(project);
        const current = await this.getTask(user, projectId, taskId);
        const onlyToggleDone = Boolean(patch.id) && patch.done !== undefined && patch.text === undefined && !patch.delete;
        assertCanMutateSubtask({
            role,
            user,
            createdByUserId: current.task.created_by_user_id,
            assigneeIds: current.task.assignee_ids,
            onlyToggleDone,
        });
        if (project.mode === "http") {
            let subtasks = [...(current.task.subtasks ?? [])];
            if (patch.delete && patch.id) {
                subtasks = subtasks.filter((s) => s.id !== patch.id);
            } else if (patch.id) {
                subtasks = subtasks.map((s) => (s.id === patch.id ? { ...s, text: patch.text ?? s.text, done: patch.done ?? s.done } : s));
            } else if (patch.text) {
                subtasks.push({ id: createId("sub"), text: patch.text, done: Boolean(patch.done) });
            }
            await this.remote.patchSubtasks(this.remote.authFromProject(project), taskId, subtasks);
            return this.getTask(user, projectId, taskId);
        }
        if (patch.delete && patch.id) {
            await this.prisma.db.subtask.deleteMany({ where: { id: patch.id, taskId } });
        } else if (patch.id) {
            await this.prisma.db.subtask.update({
                where: { id: patch.id },
                data: {
                    text: patch.text,
                    done: patch.done,
                },
            });
        } else if (patch.text) {
            const count = await this.prisma.db.subtask.count({ where: { taskId } });
            await this.prisma.db.subtask.create({
                data: { id: createId("sub"), taskId, text: patch.text, done: Boolean(patch.done), position: count },
            });
        }
        return this.getTask(user, projectId, taskId);
    }

    async setAssignees(user: RequestUser, projectId: string, taskId: string, userIds: string[]) {
        await this.access.requireModerator(projectId, user);
        await this.getTask(user, projectId, taskId);
        await this.overlay.setAssignees(projectId, taskId, userIds);
        return this.getTask(user, projectId, taskId);
    }

    async setLabels(user: RequestUser, projectId: string, taskId: string, labelIds: string[]) {
        const { role } = await this.access.requireMember(projectId, user);
        const current = await this.getTask(user, projectId, taskId);
        assertCanEditTaskBody({ role, user, createdByUserId: current.task.created_by_user_id });
        await this.overlay.setLabels(projectId, taskId, labelIds);
        return this.getTask(user, projectId, taskId);
    }

    async listComments(user: RequestUser, projectId: string, taskId: string, pageQuery: PageQuery = {}) {
        await this.access.requireMember(projectId, user);
        return this.overlay.listComments(projectId, taskId, pageQuery);
    }

    async addComment(user: RequestUser, projectId: string, taskId: string, body: string) {
        await this.access.requireMember(projectId, user);
        await this.getTask(user, projectId, taskId);
        const comment = await this.overlay.addComment(projectId, taskId, user.id, body);
        return { comment };
    }

    async deleteComment(user: RequestUser, projectId: string, taskId: string, commentId: string) {
        const { role } = await this.access.requireMember(projectId, user);
        const ok = await this.overlay.deleteComment(projectId, commentId, user.id, this.access.isModeratorLike(role));
        if (!ok) {
            throw new AppError({ code: "FORBIDDEN", message: "Cannot delete comment", status: 403 });
        }
        return { ok: true };
    }
}
