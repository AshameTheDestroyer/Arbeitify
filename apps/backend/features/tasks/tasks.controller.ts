import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, Req, UseGuards } from "@nestjs/common";
import {
    assignBodySchema,
    commentBodySchema,
    createEpicBodySchema,
    createTaskBodySchema,
    patchStatusBodySchema,
    patchSubtaskBodySchema,
    reorderTasksBodySchema,
    setTaskLabelsBodySchema,
    updateEpicBodySchema,
    updateTaskBodySchema,
} from "@arbeitify/dto";
import { AppError } from "@arbeitify/lib";
import type { Request } from "express";
import { parsePageQuery, parseTaskListQuery } from "../../src/http/page-query.js";
import { AuthGuard } from "../auth/auth.guard.js";
import type { RequestUser } from "../auth/auth.types.js";
import { TasksFacadeService } from "./tasks.facade.service.js";

@Controller()
@UseGuards(AuthGuard)
export class TasksController {
    constructor(private readonly tasks: TasksFacadeService) {}

    @Get("v1/projects/:projectId/epics")
    listEpics(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Query() query: Record<string, unknown>,
    ) {
        return this.tasks.listEpics(req.user, projectId, parsePageQuery(query));
    }

    @Post("v1/projects/:projectId/epics")
    createEpic(@Req() req: Request & { user: RequestUser }, @Param("projectId") projectId: string, @Body() body: unknown) {
        const parsed = createEpicBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        return this.tasks.createEpic(req.user, projectId, parsed.data);
    }

    @Patch("v1/projects/:projectId/epics/:epicId")
    updateEpic(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("epicId") epicId: string,
        @Body() body: unknown,
    ) {
        const parsed = updateEpicBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        return this.tasks.updateEpic(req.user, projectId, epicId, parsed.data);
    }

    @Delete("v1/projects/:projectId/epics/:epicId")
    deleteEpic(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("epicId") epicId: string,
    ) {
        return this.tasks.deleteEpic(req.user, projectId, epicId);
    }

    @Get("v1/projects/:projectId/tasks")
    listTasks(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Query() query: Record<string, unknown>,
    ) {
        return this.tasks.listTasks(req.user, projectId, parseTaskListQuery(query));
    }

    @Post("v1/projects/:projectId/tasks")
    createTask(@Req() req: Request & { user: RequestUser }, @Param("projectId") projectId: string, @Body() body: unknown) {
        const parsed = createTaskBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        return this.tasks.createTask(req.user, projectId, parsed.data);
    }

    @Get("v1/projects/:projectId/tasks/:taskId")
    getTask(@Req() req: Request & { user: RequestUser }, @Param("projectId") projectId: string, @Param("taskId") taskId: string) {
        return this.tasks.getTask(req.user, projectId, taskId);
    }

    @Patch("v1/projects/:projectId/tasks/:taskId")
    updateTask(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("taskId") taskId: string,
        @Body() body: unknown,
    ) {
        const parsed = updateTaskBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        return this.tasks.updateTask(req.user, projectId, taskId, parsed.data);
    }

    @Delete("v1/projects/:projectId/tasks/:taskId")
    deleteTask(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("taskId") taskId: string,
    ) {
        return this.tasks.deleteTask(req.user, projectId, taskId);
    }

    @Put("v1/projects/:projectId/tasks/reorder")
    reorderTasks(@Req() req: Request & { user: RequestUser }, @Param("projectId") projectId: string, @Body() body: unknown) {
        const parsed = reorderTasksBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        return this.tasks.reorderTasks(req.user, projectId, parsed.data.status, parsed.data.ordered_ids);
    }

    @Patch("v1/projects/:projectId/tasks/:taskId/status")
    patchStatus(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("taskId") taskId: string,
        @Body() body: unknown,
    ) {
        const parsed = patchStatusBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        return this.tasks.patchStatus(req.user, projectId, taskId, parsed.data.status);
    }

    @Patch("v1/projects/:projectId/tasks/:taskId/subtasks")
    patchSubtask(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("taskId") taskId: string,
        @Body() body: unknown,
    ) {
        const parsed = patchSubtaskBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        return this.tasks.patchSubtask(req.user, projectId, taskId, parsed.data);
    }

    @Post("v1/projects/:projectId/tasks/:taskId/assignees")
    setAssignees(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("taskId") taskId: string,
        @Body() body: unknown,
    ) {
        const parsed = assignBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        return this.tasks.setAssignees(req.user, projectId, taskId, parsed.data.user_ids);
    }

    @Post("v1/projects/:projectId/tasks/:taskId/labels")
    setLabels(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("taskId") taskId: string,
        @Body() body: unknown,
    ) {
        const parsed = setTaskLabelsBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        return this.tasks.setLabels(req.user, projectId, taskId, parsed.data.label_ids);
    }

    @Get("v1/projects/:projectId/tasks/:taskId/comments")
    listComments(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("taskId") taskId: string,
        @Query() query: Record<string, unknown>,
    ) {
        return this.tasks.listComments(req.user, projectId, taskId, parsePageQuery(query));
    }

    @Post("v1/projects/:projectId/tasks/:taskId/comments")
    addComment(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("taskId") taskId: string,
        @Body() body: unknown,
    ) {
        const parsed = commentBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        return this.tasks.addComment(req.user, projectId, taskId, parsed.data.body);
    }

    @Delete("v1/projects/:projectId/tasks/:taskId/comments/:commentId")
    deleteComment(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("taskId") taskId: string,
        @Param("commentId") commentId: string,
    ) {
        return this.tasks.deleteComment(req.user, projectId, taskId, commentId);
    }
}
