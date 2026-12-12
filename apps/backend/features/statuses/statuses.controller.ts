import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, Req, UseGuards } from "@nestjs/common";
import {
    createProjectStatusBodySchema,
    reorderProjectStatusesBodySchema,
    updateProjectStatusBodySchema,
} from "@arbeitify/dto";
import { AppError } from "@arbeitify/lib";
import type { Request } from "express";
import { parsePageQuery } from "../../src/http/page-query.js";
import { AuthGuard } from "../auth/auth.guard.js";
import type { RequestUser } from "../auth/auth.types.js";
import { StatusesService } from "./statuses.service.js";

@Controller()
@UseGuards(AuthGuard)
export class StatusesController {
    constructor(private readonly statuses: StatusesService) {}

    @Get("v1/projects/:projectId/statuses")
    list(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Query() query: Record<string, unknown>,
    ) {
        return this.statuses.list(req.user, projectId, parsePageQuery(query));
    }

    @Post("v1/projects/:projectId/statuses")
    create(@Req() req: Request & { user: RequestUser }, @Param("projectId") projectId: string, @Body() body: unknown) {
        const parsed = createProjectStatusBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        return this.statuses.create(req.user, projectId, parsed.data);
    }

    @Patch("v1/projects/:projectId/statuses/:statusId")
    update(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("statusId") statusId: string,
        @Body() body: unknown,
    ) {
        const parsed = updateProjectStatusBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        return this.statuses.update(req.user, projectId, statusId, parsed.data);
    }

    @Delete("v1/projects/:projectId/statuses/:statusId")
    remove(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("statusId") statusId: string,
    ) {
        return this.statuses.remove(req.user, projectId, statusId);
    }

    @Put("v1/projects/:projectId/statuses/reorder")
    reorder(@Req() req: Request & { user: RequestUser }, @Param("projectId") projectId: string, @Body() body: unknown) {
        const parsed = reorderProjectStatusesBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        return this.statuses.reorder(req.user, projectId, parsed.data);
    }
}
