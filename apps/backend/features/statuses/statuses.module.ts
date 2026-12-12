import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { ProjectsModule } from "../projects/projects.module.js";
import { StatusesController } from "./statuses.controller.js";
import { StatusesService } from "./statuses.service.js";

@Module({
    imports: [AuthModule, ProjectsModule],
    controllers: [StatusesController],
    providers: [StatusesService],
    exports: [StatusesService],
})
export class StatusesModule {}
