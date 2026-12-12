import { Injectable } from "@nestjs/common";
import { AppError, createId } from "@arbeitify/lib";
import type { CreateSprintBody } from "@arbeitify/dto";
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
            task_ids: (sprint.tasks ?? []).map((t: any) => t.taskRef),
        };
    }

    async list(user: RequestUser, projectId: string) {
        await this.access.requireMember(projectId, user);
        const sprints = await this.prisma.db.sprint.findMany({
            where: { projectId },
            include: { tasks: true },
            orderBy: { createdAt: "desc" },
        });
        return { sprints: sprints.map((s: any) => this.map(s)) };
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
            include: { tasks: true },
        });
        return { sprint: this.map(sprint) };
    }

    async setTasks(user: RequestUser, projectId: string, sprintId: string, taskIds: string[]) {
        await this.access.requireModerator(projectId, user);
        const sprint = await this.prisma.db.sprint.findFirst({ where: { id: sprintId, projectId } });
        if (!sprint) {
            throw new AppError({ code: "NOT_FOUND", message: "Sprint not found", status: 404 });
        }
        await this.prisma.db.sprintTask.deleteMany({ where: { sprintId } });
        if (taskIds.length) {
            await this.prisma.db.sprintTask.createMany({
                data: taskIds.map((taskRef) => ({ id: createId("spt"), sprintId, taskRef })),
            });
        }
        const updated = await this.prisma.db.sprint.findUnique({ where: { id: sprintId }, include: { tasks: true } });
        return { sprint: this.map(updated) };
    }
}
