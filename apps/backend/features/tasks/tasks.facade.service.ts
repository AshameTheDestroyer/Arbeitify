import { Injectable } from "@nestjs/common";
import { AppError, createId } from "@arbeitify/lib";
import type { CreateEpicBody, CreateTaskBody, UpdateTaskBody } from "@arbeitify/dto";
import { PrismaService } from "../../src/prisma/prisma.service.js";
import type { RequestUser } from "../auth/auth.types.js";
import { ProjectAccessService } from "../projects/project-access.service.js";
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
    ) {}

    private mapLocalTask(task: any, assigneeIds: string[], sprintIds: string[], createdBy: string | null, attachments: any[]) {
        return {
            id: task.id,
            title: task.title,
            summary: task.summary,
            status: task.status,
            priority: task.priority,
            epic_id: task.epicId,
            depends_on: JSON.parse(task.dependsOnJson || "[]"),
            subtasks: (task.subtasks ?? []).map((s: any) => ({ id: s.id, text: s.text, done: s.done })),
            attachments,
            created_by_user_id: createdBy ?? task.createdByUserId ?? null,
            assignee_ids: assigneeIds,
            sprint_ids: sprintIds,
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

    async listEpics(user: RequestUser, projectId: string) {
        const { project } = await this.access.requireMember(projectId, user);
        if (project.mode === "http") {
            const epics = await this.remote.listEpics(this.remote.authFromProject(project));
            return { epics };
        }
        const epics = await this.prisma.db.epic.findMany({ where: { projectId }, orderBy: { createdAt: "asc" } });
        return {
            epics: epics.map((e: any) => ({ id: e.id, title: e.title, description: e.description })),
        };
    }

    async createEpic(user: RequestUser, projectId: string, body: CreateEpicBody) {
        const { project, role } = await this.access.requireMember(projectId, user);
        if (!this.access.isModeratorLike(role)) {
            throw new AppError({ code: "FORBIDDEN", message: "Moderator required", status: 403 });
        }
        this.access.requireWritable(project);
        if (project.mode === "http") {
            const json = await this.remote.createEpic(this.remote.authFromProject(project), body);
            return { epic: (json.epic ?? json) as { id: string; title: string; description?: string | null } };
        }
        const epic = await this.prisma.db.epic.create({
            data: {
                id: createId("epc"),
                projectId,
                title: body.title,
                description: body.description ?? null,
            },
        });
        return { epic: { id: epic.id, title: epic.title, description: epic.description } };
    }

    async listTasks(user: RequestUser, projectId: string) {
        const { project } = await this.access.requireMember(projectId, user);
        if (project.mode === "http") {
            const tasks = await this.remote.listTasks(this.remote.authFromProject(project));
            const refs = tasks.map((t) => t.id);
            const [createdBy, assignees, sprints] = await Promise.all([
                this.overlay.createdByMap(projectId, refs),
                this.overlay.assigneeMap(projectId, refs),
                this.overlay.sprintMap(projectId, refs),
            ]);
            return {
                tasks: tasks.map((t) => ({
                    ...t,
                    created_by_user_id: createdBy.get(t.id) ?? null,
                    assignee_ids: assignees.get(t.id) ?? [],
                    sprint_ids: sprints.get(t.id) ?? [],
                    attachments: t.attachments ?? [],
                })),
            };
        }
        const tasks = await this.prisma.db.task.findMany({
            where: { projectId },
            include: { subtasks: { orderBy: { position: "asc" } } },
            orderBy: { createdAt: "desc" },
        });
        const refs = tasks.map((t: any) => t.id);
        const [assignees, sprints] = await Promise.all([this.overlay.assigneeMap(projectId, refs), this.overlay.sprintMap(projectId, refs)]);
        const mapped = [];
        for (const task of tasks) {
            const attachments = await this.localAttachments(projectId, task.id);
            mapped.push(this.mapLocalTask(task, assignees.get(task.id) ?? [], sprints.get(task.id) ?? [], task.createdByUserId, attachments));
        }
        return { tasks: mapped };
    }

    async getTask(user: RequestUser, projectId: string, taskId: string) {
        const { project } = await this.access.requireMember(projectId, user);
        if (project.mode === "http") {
            const task = await this.remote.getTask(this.remote.authFromProject(project), taskId);
            const [createdBy, assignees, sprints] = await Promise.all([
                this.overlay.createdByMap(projectId, [taskId]),
                this.overlay.assigneeMap(projectId, [taskId]),
                this.overlay.sprintMap(projectId, [taskId]),
            ]);
            return {
                task: {
                    ...task,
                    created_by_user_id: createdBy.get(taskId) ?? null,
                    assignee_ids: assignees.get(taskId) ?? [],
                    sprint_ids: sprints.get(taskId) ?? [],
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
        const [assignees, sprints] = await Promise.all([this.overlay.assigneeMap(projectId, [taskId]), this.overlay.sprintMap(projectId, [taskId])]);
        const attachments = await this.localAttachments(projectId, taskId);
        return {
            task: this.mapLocalTask(task, assignees.get(taskId) ?? [], sprints.get(taskId) ?? [], task.createdByUserId, attachments),
        };
    }

    async createTask(user: RequestUser, projectId: string, body: CreateTaskBody) {
        const { project, role } = await this.access.requireMember(projectId, user);
        this.access.requireWritable(project);
        if (project.mode === "http") {
            const remoteTask = await this.remote.createTask(this.remote.authFromProject(project), {
                title: body.title,
                summary: body.summary,
                status: body.status ?? "todo",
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
        const task = await this.prisma.db.task.create({
            data: {
                id: createId("tsk"),
                projectId,
                title: body.title,
                summary: body.summary ?? null,
                status: body.status ?? "todo",
                priority: body.priority ?? "Medium",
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

    async updateTask(user: RequestUser, projectId: string, taskId: string, body: UpdateTaskBody) {
        const { project, role } = await this.access.requireMember(projectId, user);
        this.access.requireWritable(project);
        const current = await this.getTask(user, projectId, taskId);
        assertCanEditTaskBody({ role, user, createdByUserId: current.task.created_by_user_id });
        if (project.mode === "http") {
            await this.remote.updateTask(this.remote.authFromProject(project), taskId, body);
            return this.getTask(user, projectId, taskId);
        }
        await this.prisma.db.task.update({
            where: { id: taskId },
            data: {
                title: body.title,
                summary: body.summary,
                status: body.status,
                priority: body.priority,
                epicId: body.epic_id === undefined ? undefined : body.epic_id,
            },
        });
        return this.getTask(user, projectId, taskId);
    }

    async patchStatus(user: RequestUser, projectId: string, taskId: string, status: string) {
        const { project, role } = await this.access.requireMember(projectId, user);
        this.access.requireWritable(project);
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

    async listComments(user: RequestUser, projectId: string, taskId: string) {
        await this.access.requireMember(projectId, user);
        return { comments: await this.overlay.listComments(projectId, taskId) };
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
