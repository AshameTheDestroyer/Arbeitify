import { Injectable } from "@nestjs/common";
import { AppError, createId } from "@arbeitify/lib";
import { PrismaService } from "../../src/prisma/prisma.service.js";

@Injectable()
export class OverlayService {
    constructor(private readonly prisma: PrismaService) {}

    async createdByMap(projectId: string, taskRefs: string[]) {
        const origins = await this.prisma.db.taskOrigin.findMany({
            where: { projectId, taskRef: { in: taskRefs } },
        });
        return new Map<string, string>(origins.map((o: any) => [o.taskRef, o.createdByUserId]));
    }

    async assigneeMap(projectId: string, taskRefs: string[]) {
        const rows = await this.prisma.db.taskAssignment.findMany({
            where: { projectId, taskRef: { in: taskRefs } },
        });
        const map = new Map<string, string[]>();
        for (const row of rows) {
            const list = map.get(row.taskRef) ?? [];
            list.push(row.userId);
            map.set(row.taskRef, list);
        }
        return map;
    }

    async ensureOrigin(projectId: string, taskRef: string, userId: string) {
        await this.prisma.db.taskOrigin.upsert({
            where: { projectId_taskRef: { projectId, taskRef } },
            create: { id: createId("org"), projectId, taskRef, createdByUserId: userId },
            update: {},
        });
    }

    async setAssignees(projectId: string, taskRef: string, userIds: string[]) {
        await this.prisma.db.taskAssignment.deleteMany({ where: { projectId, taskRef } });
        if (userIds.length === 0) {
            return;
        }
        await this.prisma.db.taskAssignment.createMany({
            data: userIds.map((userId) => ({
                id: createId("asg"),
                projectId,
                taskRef,
                userId,
            })),
        });
    }

    async labelMap(projectId: string, taskRefs: string[]) {
        const rows = await this.prisma.db.taskLabel.findMany({
            where: { projectId, taskRef: { in: taskRefs } },
        });
        const map = new Map<string, string[]>();
        for (const row of rows) {
            const list = map.get(row.taskRef) ?? [];
            list.push(row.labelId);
            map.set(row.taskRef, list);
        }
        return map;
    }

    async setLabels(projectId: string, taskRef: string, labelIds: string[]) {
        const unique = [...new Set(labelIds)];
        if (unique.length) {
            const valid = await this.prisma.db.projectLabel.findMany({
                where: { projectId, id: { in: unique } },
                select: { id: true },
            });
            if (valid.length !== unique.length) {
                throw new AppError({ code: "VALIDATION", message: "Unknown label for this project", status: 400 });
            }
        }
        await this.prisma.db.taskLabel.deleteMany({ where: { projectId, taskRef } });
        if (unique.length === 0) {
            return;
        }
        await this.prisma.db.taskLabel.createMany({
            data: unique.map((labelId) => ({
                id: createId("tlb"),
                projectId,
                labelId,
                taskRef,
            })),
        });
    }

    async listComments(projectId: string, taskRef: string) {
        const comments = await this.prisma.db.comment.findMany({
            where: { projectId, taskRef },
            include: { author: true },
            orderBy: { createdAt: "asc" },
        });
        return comments.map((c: any) => ({
            id: c.id,
            body: c.body,
            author_id: c.authorId,
            author_display_name: c.author.displayName,
            created_at: c.createdAt.toISOString(),
            updated_at: c.updatedAt.toISOString(),
        }));
    }

    async addComment(projectId: string, taskRef: string, authorId: string, body: string) {
        const comment = await this.prisma.db.comment.create({
            data: {
                id: createId("cmt"),
                projectId,
                taskRef,
                authorId,
                body,
            },
            include: { author: true },
        });
        return {
            id: comment.id,
            body: comment.body,
            author_id: comment.authorId,
            author_display_name: comment.author.displayName,
            created_at: comment.createdAt.toISOString(),
            updated_at: comment.updatedAt.toISOString(),
        };
    }

    async deleteComment(projectId: string, commentId: string, userId: string, canDeleteAny: boolean) {
        const comment = await this.prisma.db.comment.findFirst({ where: { id: commentId, projectId } });
        if (!comment) {
            return false;
        }
        if (!canDeleteAny && comment.authorId !== userId) {
            return false;
        }
        await this.prisma.db.comment.delete({ where: { id: commentId } });
        return true;
    }
}
