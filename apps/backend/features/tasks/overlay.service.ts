import { Injectable } from "@nestjs/common";
import { AppError, createId, decodeCursor, pageOf, resolvePageLimit, type PageInfo } from "@arbeitify/lib";
import { PrismaService } from "../../src/prisma/prisma.service.js";

@Injectable()
export class OverlayService {
    constructor(private readonly prisma: PrismaService) {}

    async taskRefIdFilter(
        projectId: string,
        kind: "label" | "assignee",
        filter: { ids: string[]; includeNone: boolean },
    ): Promise<{ in: string[] } | { notIn: string[] } | "empty" | null> {
        if (!filter.ids.length && !filter.includeNone) return null;
        if (kind === "label") {
            const tagged = await this.prisma.db.taskLabel.findMany({
                where: { projectId },
                select: { taskRef: true, labelId: true },
            });
            const byTask = new Map<string, string[]>();
            for (const row of tagged) {
                const list = byTask.get(row.taskRef) ?? [];
                list.push(row.labelId);
                byTask.set(row.taskRef, list);
            }
            const taggedIds = [...byTask.keys()];
            if (filter.ids.length && !filter.includeNone) {
                const ids = taggedIds.filter((taskRef) => filter.ids.some((id) => (byTask.get(taskRef) ?? []).includes(id)));
                return ids.length ? { in: ids } : "empty";
            }
            if (filter.includeNone && !filter.ids.length) {
                return taggedIds.length ? { notIn: taggedIds } : null;
            }
            const excluded = taggedIds.filter((taskRef) => !filter.ids.some((id) => (byTask.get(taskRef) ?? []).includes(id)));
            return excluded.length ? { notIn: excluded } : null;
        }
        const tagged = await this.prisma.db.taskAssignment.findMany({
            where: { projectId },
            select: { taskRef: true, userId: true },
        });
        const byTask = new Map<string, string[]>();
        for (const row of tagged) {
            const list = byTask.get(row.taskRef) ?? [];
            list.push(row.userId);
            byTask.set(row.taskRef, list);
        }
        const taggedIds = [...byTask.keys()];
        if (filter.ids.length && !filter.includeNone) {
            const ids = taggedIds.filter((taskRef) => filter.ids.some((id) => (byTask.get(taskRef) ?? []).includes(id)));
            return ids.length ? { in: ids } : "empty";
        }
        if (filter.includeNone && !filter.ids.length) {
            return taggedIds.length ? { notIn: taggedIds } : null;
        }
        const excluded = taggedIds.filter((taskRef) => !filter.ids.some((id) => (byTask.get(taskRef) ?? []).includes(id)));
        return excluded.length ? { notIn: excluded } : null;
    }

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

    async listComments(
        projectId: string,
        taskRef: string,
        pageQuery: { cursor?: string; limit?: number } = {},
    ): Promise<{ comments: any[]; page: PageInfo }> {
        const limit = resolvePageLimit(pageQuery.limit);
        const cursor = decodeCursor<{ t: string; id: string }>(pageQuery.cursor);
        const where: Record<string, unknown> = { projectId, taskRef };
        if (cursor) {
            const at = new Date(cursor.t);
            where.OR = [
                { createdAt: at, id: { gt: cursor.id } },
                { createdAt: { gt: at } },
            ];
        }
        const comments = await this.prisma.db.comment.findMany({
            where,
            include: { author: true },
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
            take: limit + 1,
        });
        const mapped = comments.map((c: any) => ({
            id: c.id as string,
            body: c.body as string,
            author_id: c.authorId as string,
            author_display_name: c.author.displayName as string,
            created_at: c.createdAt.toISOString() as string,
            updated_at: c.updatedAt.toISOString() as string,
        }));
        const { items, page } = pageOf(mapped, limit, (c: (typeof mapped)[number]) => ({
            t: c.created_at,
            id: c.id,
        }));
        return { comments: items, page };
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
