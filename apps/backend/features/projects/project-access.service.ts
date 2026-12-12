import { Injectable } from "@nestjs/common";
import { AppError } from "@arbeitify/lib";
import { PrismaService } from "../../src/prisma/prisma.service.js";
import type { RequestUser } from "../auth/auth.types.js";

export type ProjectRole = "moderator" | "member";

@Injectable()
export class ProjectAccessService {
    constructor(private readonly prisma: PrismaService) {}

    async getProjectOrThrow(projectId: string) {
        const project = await this.prisma.db.project.findUnique({ where: { id: projectId } });
        if (!project) {
            throw new AppError({ code: "NOT_FOUND", message: "Project not found", status: 404 });
        }
        return project;
    }

    async getMembership(projectId: string, userId: string) {
        return this.prisma.db.projectMembership.findUnique({
            where: { projectId_userId: { projectId, userId } },
        });
    }

    async requireMember(projectId: string, user: RequestUser): Promise<{ project: any; role: ProjectRole | "admin" }> {
        const project = await this.getProjectOrThrow(projectId);
        if (user.isAdmin) {
            return { project, role: "admin" };
        }
        const membership = await this.getMembership(projectId, user.id);
        if (!membership) {
            throw new AppError({ code: "FORBIDDEN", message: "Not a project member", status: 403 });
        }
        return { project, role: membership.role as ProjectRole };
    }

    async requireModerator(projectId: string, user: RequestUser) {
        const access = await this.requireMember(projectId, user);
        if (access.role === "member") {
            throw new AppError({ code: "FORBIDDEN", message: "Moderator required", status: 403 });
        }
        return access;
    }

    isModeratorLike(role: ProjectRole | "admin") {
        return role === "admin" || role === "moderator";
    }

    parseCapabilities(project: { capabilitiesJson: string; mode: string }) {
        try {
            const parsed = JSON.parse(project.capabilitiesJson) as { read?: boolean; write?: boolean };
            if (project.mode === "local") {
                return { read: true, write: true };
            }
            return { read: parsed.read !== false, write: Boolean(parsed.write) };
        } catch {
            return { read: true, write: project.mode === "local" };
        }
    }

    requireWritable(project: { capabilitiesJson: string; mode: string }) {
        const caps = this.parseCapabilities(project);
        if (!caps.write) {
            throw new AppError({ code: "REMOTE_READONLY", message: "Remote project does not allow writes", status: 403 });
        }
        return caps;
    }
}
