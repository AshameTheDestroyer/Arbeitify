import { Controller, Delete, Get, Param, Post, Req, Res, UploadedFile, UseGuards, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { AppError } from "@arbeitify/lib";
import type { Request, Response } from "express";
import { memoryStorage } from "multer";
import { AuthGuard } from "../auth/auth.guard.js";
import type { RequestUser } from "../auth/auth.types.js";
import { AttachmentsService } from "./attachments.service.js";

@Controller()
@UseGuards(AuthGuard)
export class AttachmentsController {
    constructor(private readonly attachments: AttachmentsService) {}

    @Post("v1/projects/:projectId/tasks/:taskId/attachments")
    @UseInterceptors(
        FileInterceptor("file", {
            storage: memoryStorage(),
            limits: { fileSize: Number(process.env.UPLOAD_MAX_BYTES ?? 10_485_760) },
        }),
    )
    upload(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("taskId") taskId: string,
        @UploadedFile() file?: Express.Multer.File,
    ) {
        if (!file) {
            throw new AppError({ code: "VALIDATION", message: "file required", status: 400 });
        }
        return this.attachments.upload(req.user, projectId, taskId, {
            originalname: file.originalname,
            mimetype: file.mimetype,
            size: file.size,
            buffer: file.buffer,
        });
    }

    @Delete("v1/projects/:projectId/tasks/:taskId/attachments/:attachmentId")
    remove(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("taskId") taskId: string,
        @Param("attachmentId") attachmentId: string,
    ) {
        return this.attachments.remove(req.user, projectId, taskId, attachmentId);
    }

    @Get("v1/projects/:projectId/tasks/:taskId/attachments/:attachmentId/content")
    async content(
        @Req() req: Request & { user: RequestUser },
        @Param("projectId") projectId: string,
        @Param("taskId") taskId: string,
        @Param("attachmentId") attachmentId: string,
        @Res() res: Response,
    ) {
        const object = await this.attachments.content(req.user, projectId, taskId, attachmentId);
        res.setHeader("Content-Type", object.contentType);
        res.send(object.body);
    }
}
