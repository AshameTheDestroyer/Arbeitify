import { Injectable } from "@nestjs/common";
import type { CreateProjectLabelBody, PageQuery, UpdateProjectLabelBody } from "@arbeitify/dto";
import { AppError, createId, decodeCursor, pageOf, resolvePageLimit } from "@arbeitify/lib";
import { PrismaService } from "../../src/prisma/prisma.service.js";
import type { RequestUser } from "../auth/auth.types.js";
import { ProjectAccessService } from "../projects/project-access.service.js";

@Injectable()
export class LabelsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly access: ProjectAccessService,
    ) {}

    private map(row: { id: string; name: string; color: string; position: number }) {
        return {
            id: row.id,
            name: row.name,
            color: row.color,
            position: row.position,
        };
    }

    async list(user: RequestUser, projectId: string, pageQuery: PageQuery = {}) {
        await this.access.requireMember(projectId, user);
        const limit = resolvePageLimit(pageQuery.limit);
        const cursor = decodeCursor<{ p: number; id: string }>(pageQuery.cursor);
        const where: Record<string, unknown> = { projectId };
        if (cursor) {
            where.OR = [
                { position: cursor.p, id: { gt: cursor.id } },
                { position: { gt: cursor.p } },
            ];
        }
        const rows = await this.prisma.db.projectLabel.findMany({
            where,
            orderBy: [{ position: "asc" }, { id: "asc" }],
            take: limit + 1,
        });
        const { items, page } = pageOf(rows, limit, (row: (typeof rows)[number]) => ({ p: row.position, id: row.id }));
        return { labels: items.map((row: (typeof items)[number]) => this.map(row)), page };
    }

    async create(user: RequestUser, projectId: string, body: CreateProjectLabelBody) {
        await this.access.requireModerator(projectId, user);
        const clash = await this.prisma.db.projectLabel.findFirst({ where: { projectId, name: body.name } });
        if (clash) {
            throw new AppError({ code: "VALIDATION", message: "Label name already exists", status: 400 });
        }
        const max = await this.prisma.db.projectLabel.aggregate({
            where: { projectId },
            _max: { position: true },
        });
        const position = body.position ?? ((max._max.position ?? -1) + 1);
        const row = await this.prisma.db.projectLabel.create({
            data: {
                id: createId("lbl"),
                projectId,
                name: body.name,
                color: body.color,
                position,
            },
        });
        return { label: this.map(row) };
    }

    async update(user: RequestUser, projectId: string, labelId: string, body: UpdateProjectLabelBody) {
        await this.access.requireModerator(projectId, user);
        const current = await this.prisma.db.projectLabel.findFirst({ where: { id: labelId, projectId } });
        if (!current) {
            throw new AppError({ code: "NOT_FOUND", message: "Label not found", status: 404 });
        }
        if (body.name && body.name !== current.name) {
            const clash = await this.prisma.db.projectLabel.findFirst({ where: { projectId, name: body.name } });
            if (clash) {
                throw new AppError({ code: "VALIDATION", message: "Label name already exists", status: 400 });
            }
        }
        const row = await this.prisma.db.projectLabel.update({
            where: { id: labelId },
            data: {
                name: body.name ?? undefined,
                color: body.color ?? undefined,
                position: body.position ?? undefined,
            },
        });
        return { label: this.map(row) };
    }

    async remove(user: RequestUser, projectId: string, labelId: string) {
        await this.access.requireModerator(projectId, user);
        const current = await this.prisma.db.projectLabel.findFirst({ where: { id: labelId, projectId } });
        if (!current) {
            throw new AppError({ code: "NOT_FOUND", message: "Label not found", status: 404 });
        }
        await this.prisma.db.projectLabel.delete({ where: { id: labelId } });
        return { ok: true };
    }
}
