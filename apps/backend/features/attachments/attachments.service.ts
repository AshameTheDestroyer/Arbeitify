import { Injectable } from "@nestjs/common";
import { AppError, createId } from "@arbeitify/lib";
import { PrismaService } from "../../src/prisma/prisma.service.js";
import type { RequestUser } from "../auth/auth.types.js";
import { ProjectAccessService } from "../projects/project-access.service.js";
import { HttpRemoteClient } from "../tasks/http-remote.client.js";
import { assertCanManageAttachments } from "../tasks/permissions.js";
import { TasksFacadeService } from "../tasks/tasks.facade.service.js";
import { ObjectStorageService } from "./object-storage.service.js";

@Injectable()
export class AttachmentsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly access: ProjectAccessService,
        private readonly storage: ObjectStorageService,
        private readonly tasks: TasksFacadeService,
        private readonly remote: HttpRemoteClient,
    ) {}

    async upload(user: RequestUser, projectId: string, taskId: string, file: { originalname: string; mimetype: string; size: number; buffer: Buffer }) {
        const { project, role } = await this.access.requireMember(projectId, user);
        this.access.requireWritable(project);
        const current = await this.tasks.getTask(user, projectId, taskId);
        assertCanManageAttachments({ role, user, createdByUserId: current.task.created_by_user_id });
        const max = Number(process.env.UPLOAD_MAX_BYTES ?? 10_485_760);
        if (file.size > max) {
            throw new AppError({ code: "VALIDATION", message: "File too large", status: 400 });
        }
        if (project.mode === "http") {
            const form = new FormData();
            form.append("file", new Blob([file.buffer], { type: file.mimetype }), file.originalname);
            const json = await this.remote.uploadAttachment(this.remote.authFromProject(project), taskId, form);
            return { attachment: (json.attachment ?? json) as Record<string, unknown> };
        }
        const id = createId("att");
        const storageKey = `${projectId}/${taskId}/${id}-${file.originalname}`;
        await this.storage.putObject(storageKey, file.buffer, file.mimetype);
        const row = await this.prisma.db.attachment.create({
            data: {
                id,
                projectId,
                taskId,
                taskRef: taskId,
                filename: file.originalname,
                mimeType: file.mimetype,
                size: file.size,
                storageKey,
                uploadedByUserId: user.id,
            },
        });
        return {
            attachment: {
                id: row.id,
                filename: row.filename,
                mime_type: row.mimeType,
                size: row.size,
                url: `/v1/projects/${projectId}/tasks/${taskId}/attachments/${row.id}/content`,
            },
        };
    }

    async remove(user: RequestUser, projectId: string, taskId: string, attachmentId: string) {
        const { project, role } = await this.access.requireMember(projectId, user);
        this.access.requireWritable(project);
        const current = await this.tasks.getTask(user, projectId, taskId);
        assertCanManageAttachments({ role, user, createdByUserId: current.task.created_by_user_id });
        if (project.mode === "http") {
            await this.remote.deleteAttachment(this.remote.authFromProject(project), taskId, attachmentId);
            return { ok: true };
        }
        const row = await this.prisma.db.attachment.findFirst({ where: { id: attachmentId, projectId, taskRef: taskId } });
        if (!row) {
            throw new AppError({ code: "NOT_FOUND", message: "Attachment not found", status: 404 });
        }
        await this.storage.deleteObject(row.storageKey);
        await this.prisma.db.attachment.delete({ where: { id: attachmentId } });
        return { ok: true };
    }

    async content(user: RequestUser, projectId: string, taskId: string, attachmentId: string) {
        await this.access.requireMember(projectId, user);
        const row = await this.prisma.db.attachment.findFirst({ where: { id: attachmentId, projectId, taskRef: taskId } });
        if (!row) {
            throw new AppError({ code: "NOT_FOUND", message: "Attachment not found", status: 404 });
        }
        return this.storage.getObject(row.storageKey);
    }
}
