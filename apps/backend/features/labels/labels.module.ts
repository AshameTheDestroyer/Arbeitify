import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { ProjectsModule } from "../projects/projects.module.js";
import { LabelsController } from "./labels.controller.js";
import { LabelsService } from "./labels.service.js";

@Module({
    imports: [AuthModule, ProjectsModule],
    controllers: [LabelsController],
    providers: [LabelsService],
    exports: [LabelsService],
})
export class LabelsModule {}
