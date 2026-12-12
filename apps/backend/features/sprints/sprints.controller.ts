import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from "@nestjs/common";
import { createSprintBodySchema, updateSprintBodySchema } from "@arbeitify/dto";
import { AppError } from "@arbeitify/lib";
import type { Request } from "express";
import { parsePageQuery } from "../../src/http/page-query.js";
import { AuthGuard } from "../auth/auth.guard.js";
import type { RequestUser } from "../auth/auth.types.js";
import { SprintsService } from "./sprints.service.js";

@Controller()
@UseGuards(AuthGuard)
export class SprintsController {
    constructor(private readonly sprints: SprintsService) {}

    @Get("v1/projects/:projectId/sprints")
    list(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Query() query: Record<string, unknown>,
    ) {
        return this.sprints.list(req.user, projectId, parsePageQuery(query));
    }

    @Post("v1/projects/:projectId/sprints")
    create(@Req() req: Request & { user: RequestUser }, @Param("projectId") projectId: string, @Body() body: unknown) {
        const parsed = createSprintBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        return this.sprints.create(req.user, projectId, parsed.data);
    }

    @Patch("v1/projects/:projectId/sprints/:sprintId")
    update(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("sprintId") sprintId: string,
        @Body() body: unknown,
    ) {
        const parsed = updateSprintBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        return this.sprints.update(req.user, projectId, sprintId, parsed.data);
    }

    @Delete("v1/projects/:projectId/sprints/:sprintId")
    remove(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("sprintId") sprintId: string,
    ) {
        return this.sprints.remove(req.user, projectId, sprintId);
    }
}
