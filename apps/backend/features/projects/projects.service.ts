import { Injectable } from "@nestjs/common";
import { AppError, createId, decodeCursor, pageOf, resolvePageLimit } from "@arbeitify/lib";
import type { CreateProjectBody, PageQuery, UpdateProjectBody } from "@arbeitify/dto";
import { PrismaService } from "../../src/prisma/prisma.service.js";
import type { RequestUser } from "../auth/auth.types.js";
import { ProjectAccessService } from "./project-access.service.js";
import { HttpRemoteClient } from "../tasks/http-remote.client.js";
import { DEFAULT_PROJECT_STATUSES } from "../statuses/default-statuses.js";

@Injectable()
export class ProjectsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly access: ProjectAccessService,
        private readonly remote: HttpRemoteClient,
    ) {}

    private mapProject(project: any, myRole: string | null) {
        const capabilities = this.access.parseCapabilities(project);
        return {
            id: project.id,
            name: project.name,
            mode: project.mode,
            accent: project.accent,
            http_base_url: project.httpBaseUrl,
            capabilities,
            my_role: myRole,
            created_at: project.createdAt.toISOString(),
        };
    }

    async listForUser(user: RequestUser, pageQuery: PageQuery = {}) {
        const limit = resolvePageLimit(pageQuery.limit);
        const cursor = decodeCursor<{ t: string; id: string }>(pageQuery.cursor);
        if (user.isAdmin) {
            const where: Record<string, unknown> = {};
            if (cursor) {
                const at = new Date(cursor.t);
                where.OR = [
                    { createdAt: at, id: { lt: cursor.id } },
                    { createdAt: { lt: at } },
                ];
            }
            const projects = await this.prisma.db.project.findMany({
                where,
                orderBy: [{ createdAt: "desc" }, { id: "desc" }],
                take: limit + 1,
            });
            const { items, page } = pageOf(projects, limit, (project: any) => ({
                t: project.createdAt.toISOString(),
                id: project.id,
            }));
            return {
                projects: await Promise.all(
                    items.map(async (project: any) => {
                        const membership = await this.access.getMembership(project.id, user.id);
                        return this.mapProject(project, membership?.role ?? "moderator");
                    }),
                ),
                page,
            };
        }
        const where: Record<string, unknown> = { userId: user.id };
        if (cursor) {
            const at = new Date(cursor.t);
            where.OR = [
                { createdAt: at, id: { lt: cursor.id } },
                { createdAt: { lt: at } },
            ];
        }
        const memberships = await this.prisma.db.projectMembership.findMany({
            where,
            include: { project: true },
            orderBy: [{ createdAt: "desc" }, { id: "desc" }],
            take: limit + 1,
        });
        const { items, page } = pageOf(memberships, limit, (m: any) => ({
            t: m.createdAt.toISOString(),
            id: m.id,
        }));
        return {
            projects: items.map((m: any) => this.mapProject(m.project, m.role)),
            page,
        };
    }

    async create(user: RequestUser, body: CreateProjectBody) {
        if (body.mode === "http" && !body.http_base_url) {
            throw new AppError({ code: "VALIDATION", message: "http_base_url required for http projects", status: 400 });
        }
        const id = createId("prj");
        let capabilitiesJson = JSON.stringify({ read: true, write: true });
        if (body.mode === "http" && body.http_base_url) {
            try {
                const caps = await this.remote.fetchCapabilities({
                    baseUrl: body.http_base_url,
                    authType: body.http_auth_type ?? "none",
                    token: body.http_auth_token,
                    headerName: body.http_auth_header,
                });
                capabilitiesJson = JSON.stringify(caps);
            } catch {
                capabilitiesJson = JSON.stringify({ read: true, write: false });
            }
        }
        const project = await this.prisma.db.project.create({
            data: {
                id,
                name: body.name,
                mode: body.mode,
                accent: body.accent ?? "teal",
                httpBaseUrl: body.http_base_url ?? null,
                httpAuthType: body.http_auth_type ?? (body.mode === "http" ? "none" : null),
                httpAuthToken: body.http_auth_token ?? null,
                httpAuthHeader: body.http_auth_header ?? null,
                capabilitiesJson,
                memberships: {
                    create: {
                        id: createId("mem"),
                        userId: user.id,
                        role: "moderator",
                    },
                },
                statuses: {
                    create: DEFAULT_PROJECT_STATUSES.map((status) => ({
                        id: createId("sts"),
                        key: status.key,
                        name: status.name,
                        color: status.color,
                        position: status.position,
                        isDone: status.isDone,
                    })),
                },
            },
        });
        return { project: this.mapProject(project, "moderator") };
    }

    async get(user: RequestUser, projectId: string) {
        const { project, role } = await this.access.requireMember(projectId, user);
        return { project: this.mapProject(project, role === "admin" ? "moderator" : role) };
    }

    async update(user: RequestUser, projectId: string, body: UpdateProjectBody) {
        await this.access.requireModerator(projectId, user);
        const data: Record<string, unknown> = {};
        if (body.name !== undefined) data.name = body.name;
        if (body.accent !== undefined) data.accent = body.accent;
        if (body.http_base_url !== undefined) data.httpBaseUrl = body.http_base_url;
        if (body.http_auth_type !== undefined) data.httpAuthType = body.http_auth_type;
        if (body.http_auth_token !== undefined) data.httpAuthToken = body.http_auth_token;
        if (body.http_auth_header !== undefined) data.httpAuthHeader = body.http_auth_header;
        if (body.mode === "http" || body.http_base_url) {
            const current = await this.access.getProjectOrThrow(projectId);
            const baseUrl = (body.http_base_url ?? current.httpBaseUrl) as string;
            if (baseUrl) {
                try {
                    const caps = await this.remote.fetchCapabilities({
                        baseUrl,
                        authType: (body.http_auth_type ?? current.httpAuthType ?? "none") as string,
                        token: (body.http_auth_token ?? current.httpAuthToken) as string | undefined,
                        headerName: (body.http_auth_header ?? current.httpAuthHeader) as string | undefined,
                    });
                    data.capabilitiesJson = JSON.stringify(caps);
                } catch {
                    data.capabilitiesJson = JSON.stringify({ read: true, write: false });
                }
            }
        }
        const project = await this.prisma.db.project.update({ where: { id: projectId }, data });
        const membership = await this.access.getMembership(projectId, user.id);
        return { project: this.mapProject(project, user.isAdmin ? "moderator" : (membership?.role ?? null)) };
    }

    async listMembers(user: RequestUser, projectId: string, pageQuery: PageQuery = {}) {
        await this.access.requireMember(projectId, user);
        const limit = resolvePageLimit(pageQuery.limit);
        const cursor = decodeCursor<{ t: string; id: string }>(pageQuery.cursor);
        const where: Record<string, unknown> = { projectId };
        if (cursor) {
            const at = new Date(cursor.t);
            where.OR = [
                { createdAt: at, id: { gt: cursor.id } },
                { createdAt: { gt: at } },
            ];
        }
        const members = await this.prisma.db.projectMembership.findMany({
            where,
            include: { user: true },
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
            take: limit + 1,
        });
        const { items, page } = pageOf(members, limit, (m: any) => ({
            t: m.createdAt.toISOString(),
            id: m.id,
        }));
        return {
            members: items.map((m: any) => ({
                user_id: m.userId,
                email: m.user.email,
                display_name: m.user.displayName,
                role: m.role,
            })),
            page,
        };
    }

    async addMember(user: RequestUser, projectId: string, userId: string, role: "moderator" | "member") {
        await this.access.requireModerator(projectId, user);
        const target = await this.prisma.db.user.findUnique({ where: { id: userId } });
        if (!target) {
            throw new AppError({ code: "NOT_FOUND", message: "User not found", status: 404 });
        }
        const membership = await this.prisma.db.projectMembership.upsert({
            where: { projectId_userId: { projectId, userId: target.id } },
            create: { id: createId("mem"), projectId, userId: target.id, role },
            update: { role },
            include: { user: true },
        });
        return {
            member: {
                user_id: membership.userId,
                email: membership.user.email,
                display_name: membership.user.displayName,
                role: membership.role,
            },
        };
    }

    async updateMemberRole(user: RequestUser, projectId: string, memberUserId: string, role: "moderator" | "member") {
        await this.access.requireModerator(projectId, user);
        const membership = await this.access.getMembership(projectId, memberUserId);
        if (!membership) {
            throw new AppError({ code: "NOT_FOUND", message: "Membership not found", status: 404 });
        }
        if (membership.role === "moderator" && role === "member") {
            if (memberUserId === user.id) {
                throw new AppError({ code: "FORBIDDEN", message: "Cannot demote yourself", status: 403 });
            }
            const moderators = await this.prisma.db.projectMembership.count({
                where: { projectId, role: "moderator" },
            });
            if (moderators <= 1) {
                throw new AppError({ code: "FORBIDDEN", message: "Cannot demote the last moderator", status: 403 });
            }
        }
        const updated = await this.prisma.db.projectMembership.update({
            where: { projectId_userId: { projectId, userId: memberUserId } },
            data: { role },
            include: { user: true },
        });
        return {
            member: {
                user_id: updated.userId,
                email: updated.user.email,
                display_name: updated.user.displayName,
                role: updated.role,
            },
        };
    }

    async removeMember(user: RequestUser, projectId: string, memberUserId: string) {
        await this.access.requireModerator(projectId, user);
        const membership = await this.access.getMembership(projectId, memberUserId);
        if (!membership) {
            throw new AppError({ code: "NOT_FOUND", message: "Membership not found", status: 404 });
        }
        if (membership.role === "moderator") {
            const moderators = await this.prisma.db.projectMembership.count({
                where: { projectId, role: "moderator" },
            });
            if (moderators <= 1) {
                throw new AppError({ code: "FORBIDDEN", message: "Cannot remove the last moderator", status: 403 });
            }
        }
        await this.prisma.db.projectMembership.delete({
            where: { projectId_userId: { projectId, userId: memberUserId } },
        });
        return { ok: true };
    }

    async capabilities(user: RequestUser, projectId: string) {
        const { project } = await this.access.requireMember(projectId, user);
        return { capabilities: this.access.parseCapabilities(project) };
    }
}
