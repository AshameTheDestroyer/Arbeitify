import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards } from "@nestjs/common";
import { createProjectLabelBodySchema, updateProjectLabelBodySchema } from "@arbeitify/dto";
import { AppError } from "@arbeitify/lib";
import type { Request } from "express";
import { parsePageQuery } from "../../src/http/page-query.js";
import { AuthGuard } from "../auth/auth.guard.js";
import type { RequestUser } from "../auth/auth.types.js";
import { LabelsService } from "./labels.service.js";

@Controller()
@UseGuards(AuthGuard)
export class LabelsController {
    constructor(private readonly labels: LabelsService) {}

    @Get("v1/projects/:projectId/labels")
    list(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Query() query: Record<string, unknown>,
    ) {
        return this.labels.list(req.user, projectId, parsePageQuery(query));
    }

    @Post("v1/projects/:projectId/labels")
    create(@Req() req: Request & { user: RequestUser }, @Param("projectId") projectId: string, @Body() body: unknown) {
        const parsed = createProjectLabelBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        return this.labels.create(req.user, projectId, parsed.data);
    }

    @Patch("v1/projects/:projectId/labels/:labelId")
    update(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("labelId") labelId: string,
        @Body() body: unknown,
    ) {
        const parsed = updateProjectLabelBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        return this.labels.update(req.user, projectId, labelId, parsed.data);
    }

    @Delete("v1/projects/:projectId/labels/:labelId")
    remove(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("labelId") labelId: string,
    ) {
        return this.labels.remove(req.user, projectId, labelId);
    }
}
