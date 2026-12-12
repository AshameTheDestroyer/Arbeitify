import { Injectable } from "@nestjs/common";
import type {
    CreateProjectStatusBody,
    PageQuery,
    ReorderProjectStatusesBody,
    UpdateProjectStatusBody,
} from "@arbeitify/dto";
import { AppError, createId, decodeCursor, pageOf, resolvePageLimit } from "@arbeitify/lib";
import { PrismaService } from "../../src/prisma/prisma.service.js";
import type { RequestUser } from "../auth/auth.types.js";
import { ProjectAccessService } from "../projects/project-access.service.js";
import { DEFAULT_PROJECT_STATUSES } from "./default-statuses.js";

@Injectable()
export class StatusesService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly access: ProjectAccessService,
    ) {}

    private mapStatus(row: {
        id: string;
        key: string;
        name: string;
        color: string;
        position: number;
        isDone: boolean;
    }) {
        return {
            id: row.id,
            key: row.key,
            name: row.name,
            color: row.color,
            position: row.position,
            is_done: row.isDone,
        };
    }

    async seedDefaults(projectId: string) {
        await this.prisma.db.projectStatus.createMany({
            data: DEFAULT_PROJECT_STATUSES.map((status) => ({
                id: createId("sts"),
                projectId,
                key: status.key,
                name: status.name,
                color: status.color,
                position: status.position,
                isDone: status.isDone,
            })),
        });
    }

    async list(user: RequestUser, projectId: string, pageQuery: PageQuery = {}) {
        await this.access.requireMember(projectId, user);
        const limit = resolvePageLimit(pageQuery.limit);
        let existing = await this.prisma.db.projectStatus.count({ where: { projectId } });
        if (existing === 0) {
            await this.seedDefaults(projectId);
            existing = await this.prisma.db.projectStatus.count({ where: { projectId } });
        }
        void existing;
        const cursor = decodeCursor<{ p: number; id: string }>(pageQuery.cursor);
        const where: Record<string, unknown> = { projectId };
        if (cursor) {
            where.OR = [
                { position: cursor.p, id: { gt: cursor.id } },
                { position: { gt: cursor.p } },
            ];
        }
        const rows = await this.prisma.db.projectStatus.findMany({
            where,
            orderBy: [{ position: "asc" }, { id: "asc" }],
            take: limit + 1,
        });
        const { items, page } = pageOf(rows, limit, (row: (typeof rows)[number]) => ({ p: row.position, id: row.id }));
        return { statuses: items.map((row: (typeof items)[number]) => this.mapStatus(row)), page };
    }

    async assertValidKey(projectId: string, key: string) {
        const status = await this.prisma.db.projectStatus.findFirst({ where: { projectId, key } });
        if (!status) {
            throw new AppError({ code: "VALIDATION", message: "Unknown status for this project", status: 400 });
        }
        return status;
    }

    async create(user: RequestUser, projectId: string, body: CreateProjectStatusBody) {
        await this.access.requireModerator(projectId, user);
        const existing = await this.prisma.db.projectStatus.findFirst({ where: { projectId, key: body.key } });
        if (existing) {
            throw new AppError({ code: "VALIDATION", message: "Status key already exists", status: 400 });
        }
        const max = await this.prisma.db.projectStatus.aggregate({
            where: { projectId },
            _max: { position: true },
        });
        const position = body.position ?? ((max._max.position ?? -1) + 1);
        if (body.position !== undefined) {
            await this.prisma.db.projectStatus.updateMany({
                where: { projectId, position: { gte: position } },
                data: { position: { increment: 1 } },
            });
        }
        if (body.is_done) {
            await this.prisma.db.projectStatus.updateMany({ where: { projectId }, data: { isDone: false } });
        }
        const row = await this.prisma.db.projectStatus.create({
            data: {
                id: createId("sts"),
                projectId,
                key: body.key,
                name: body.name,
                color: body.color,
                position,
                isDone: body.is_done ?? false,
            },
        });
        return { status: this.mapStatus(row) };
    }

    async update(user: RequestUser, projectId: string, statusId: string, body: UpdateProjectStatusBody) {
        await this.access.requireModerator(projectId, user);
        const current = await this.prisma.db.projectStatus.findFirst({ where: { id: statusId, projectId } });
        if (!current) {
            throw new AppError({ code: "NOT_FOUND", message: "Status not found", status: 404 });
        }
        if (body.key && body.key !== current.key) {
            const clash = await this.prisma.db.projectStatus.findFirst({ where: { projectId, key: body.key } });
            if (clash) {
                throw new AppError({ code: "VALIDATION", message: "Status key already exists", status: 400 });
            }
            await this.prisma.db.task.updateMany({
                where: { projectId, status: current.key },
                data: { status: body.key },
            });
        }
        if (body.is_done === true) {
            await this.prisma.db.projectStatus.updateMany({
                where: { projectId, id: { not: statusId } },
                data: { isDone: false },
            });
        }
        const row = await this.prisma.db.projectStatus.update({
            where: { id: statusId },
            data: {
                key: body.key,
                name: body.name,
                color: body.color,
                position: body.position,
                isDone: body.is_done,
            },
        });
        return { status: this.mapStatus(row) };
    }

    async remove(user: RequestUser, projectId: string, statusId: string) {
        await this.access.requireModerator(projectId, user);
        const current = await this.prisma.db.projectStatus.findFirst({ where: { id: statusId, projectId } });
        if (!current) {
            throw new AppError({ code: "NOT_FOUND", message: "Status not found", status: 404 });
        }
        const count = await this.prisma.db.projectStatus.count({ where: { projectId } });
        if (count <= 1) {
            throw new AppError({ code: "VALIDATION", message: "Project needs at least one status", status: 400 });
        }
        const tasksUsing = await this.prisma.db.task.count({ where: { projectId, status: current.key } });
        if (tasksUsing > 0) {
            throw new AppError({
                code: "VALIDATION",
                message: "Move or reassign tasks before deleting this status",
                status: 400,
            });
        }
        await this.prisma.db.projectStatus.delete({ where: { id: statusId } });
        return { ok: true };
    }

    async reorder(user: RequestUser, projectId: string, body: ReorderProjectStatusesBody) {
        await this.access.requireModerator(projectId, user);
        const rows = await this.prisma.db.projectStatus.findMany({ where: { projectId } });
        if (rows.length !== body.ordered_ids.length) {
            throw new AppError({ code: "VALIDATION", message: "ordered_ids must include every status", status: 400 });
        }
        const idSet = new Set(rows.map((row: (typeof rows)[number]) => row.id));
        for (const id of body.ordered_ids) {
            if (!idSet.has(id)) {
                throw new AppError({ code: "VALIDATION", message: "Unknown status id in reorder", status: 400 });
            }
        }
        await this.prisma.db.$transaction(
            body.ordered_ids.map((id, index) =>
                this.prisma.db.projectStatus.update({
                    where: { id },
                    data: { position: index },
                }),
            ),
        );
        return this.list(user, projectId);
    }
}
