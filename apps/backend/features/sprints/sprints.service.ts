import { Injectable } from "@nestjs/common";
import { AppError, createId, decodeCursor, pageOf, resolvePageLimit } from "@arbeitify/lib";
import type { CreateSprintBody, PageQuery, UpdateSprintBody } from "@arbeitify/dto";
import { PrismaService } from "../../src/prisma/prisma.service.js";
import type { RequestUser } from "../auth/auth.types.js";
import { ProjectAccessService } from "../projects/project-access.service.js";

@Injectable()
export class SprintsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly access: ProjectAccessService,
    ) {}

    private map(sprint: any) {
        return {
            id: sprint.id,
            name: sprint.name,
            starts_at: sprint.startsAt?.toISOString() ?? null,
            ends_at: sprint.endsAt?.toISOString() ?? null,
            status: sprint.status,
            epic_ids: (sprint.epics ?? []).map((e: any) => e.id),
        };
    }

    async list(user: RequestUser, projectId: string, pageQuery: PageQuery = {}) {
        await this.access.requireMember(projectId, user);
        const limit = resolvePageLimit(pageQuery.limit);
        const cursor = decodeCursor<{ t: string; id: string }>(pageQuery.cursor);
        const where: Record<string, unknown> = { projectId };
        if (cursor) {
            const at = new Date(cursor.t);
            where.OR = [
                { createdAt: at, id: { lt: cursor.id } },
                { createdAt: { lt: at } },
            ];
        }
        const sprints = await this.prisma.db.sprint.findMany({
            where,
            include: { epics: { select: { id: true } } },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: limit + 1,
        });
        const { items, page } = pageOf(sprints, limit, (s: any) => ({ t: s.createdAt.toISOString(), id: s.id }));
        return { sprints: items.map((s: any) => this.map(s)), page };
    }

    async create(user: RequestUser, projectId: string, body: CreateSprintBody) {
        await this.access.requireModerator(projectId, user);
        const sprint = await this.prisma.db.sprint.create({
            data: {
                id: createId("spr"),
                projectId,
                name: body.name,
                startsAt: body.starts_at ? new Date(body.starts_at) : null,
                endsAt: body.ends_at ? new Date(body.ends_at) : null,
                status: body.status ?? "planned",
            },
            include: { epics: { select: { id: true } } },
        });
        return { sprint: this.map(sprint) };
    }

    async update(user: RequestUser, projectId: string, sprintId: string, body: UpdateSprintBody) {
        await this.access.requireModerator(projectId, user);
        const existing = await this.prisma.db.sprint.findFirst({ where: { id: sprintId, projectId } });
        if (!existing) {
            throw new AppError({ code: "NOT_FOUND", message: "Sprint not found", status: 404 });
        }
        const sprint = await this.prisma.db.sprint.update({
            where: { id: sprintId },
            data: {
                name: body.name ?? undefined,
                startsAt: body.starts_at === undefined ? undefined : body.starts_at ? new Date(body.starts_at) : null,
                endsAt: body.ends_at === undefined ? undefined : body.ends_at ? new Date(body.ends_at) : null,
                status: body.status ?? undefined,
            },
            include: { epics: { select: { id: true } } },
        });
        return { sprint: this.map(sprint) };
    }

    async remove(user: RequestUser, projectId: string, sprintId: string) {
        await this.access.requireModerator(projectId, user);
        const sprint = await this.prisma.db.sprint.findFirst({ where: { id: sprintId, projectId } });
        if (!sprint) {
            throw new AppError({ code: "NOT_FOUND", message: "Sprint not found", status: 404 });
        }
        await this.prisma.db.sprint.delete({ where: { id: sprintId } });
        return { ok: true };
    }
}
