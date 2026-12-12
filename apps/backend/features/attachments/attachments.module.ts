import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { ProjectsModule } from "../projects/projects.module.js";
import { TasksModule } from "../tasks/tasks.module.js";
import { AttachmentsController } from "./attachments.controller.js";
import { AttachmentsService } from "./attachments.service.js";
import { ObjectStorageService } from "./object-storage.service.js";

@Module({
    imports: [AuthModule, ProjectsModule, TasksModule],
    controllers: [AttachmentsController],
    providers: [AttachmentsService, ObjectStorageService],
})
export class AttachmentsModule {}
