import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from "@nestjs/common";
import { addMemberBodySchema, apiPaths, createProjectBodySchema, updateMemberBodySchema, updateProjectBodySchema } from "@arbeitify/dto";
import { AppError } from "@arbeitify/lib";
import type { Request } from "express";
import { parsePageQuery } from "../../src/http/page-query.js";
import { AuthGuard } from "../auth/auth.guard.js";
import type { RequestUser } from "../auth/auth.types.js";
import { ProjectsService } from "./projects.service.js";

@Controller()
@UseGuards(AuthGuard)
export class ProjectsController {
    constructor(private readonly projects: ProjectsService) {}

    @Get(apiPaths.projects.replace(/^\//, ""))
    list(@Req() req: Request & { user: RequestUser }, @Query() query: Record<string, unknown>) {
        return this.projects.listForUser(req.user, parsePageQuery(query));
    }

    @Post(apiPaths.projects.replace(/^\//, ""))
    create(@Req() req: Request & { user: RequestUser }, @Body() body: unknown) {
        const parsed = createProjectBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        return this.projects.create(req.user, parsed.data);
    }

    @Get("v1/projects/:projectId")
    get(@Req() req: Request & { user: RequestUser }, @Param("projectId") projectId: string) {
        return this.projects.get(req.user, projectId);
    }

    @Patch("v1/projects/:projectId")
    update(@Req() req: Request & { user: RequestUser }, @Param("projectId") projectId: string, @Body() body: unknown) {
        const parsed = updateProjectBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        return this.projects.update(req.user, projectId, parsed.data);
    }

    @Get("v1/projects/:projectId/members")
    members(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Query() query: Record<string, unknown>,
    ) {
        return this.projects.listMembers(req.user, projectId, parsePageQuery(query));
    }

    @Post("v1/projects/:projectId/members")
    addMember(@Req() req: Request & { user: RequestUser }, @Param("projectId") projectId: string, @Body() body: unknown) {
        const parsed = addMemberBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        return this.projects.addMember(req.user, projectId, parsed.data.user_id, parsed.data.role);
    }

    @Patch("v1/projects/:projectId/members/:userId")
    updateMember(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("userId") userId: string,
        @Body() body: unknown,
    ) {
        const parsed = updateMemberBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        return this.projects.updateMemberRole(req.user, projectId, userId, parsed.data.role);
    }

    @Delete("v1/projects/:projectId/members/:userId")
    removeMember(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("userId") userId: string,
    ) {
        return this.projects.removeMember(req.user, projectId, userId);
    }

    @Get("v1/projects/:projectId/capabilities")
    capabilities(@Req() req: Request & { user: RequestUser }, @Param("projectId") projectId: string) {
        return this.projects.capabilities(req.user, projectId);
    }
}
