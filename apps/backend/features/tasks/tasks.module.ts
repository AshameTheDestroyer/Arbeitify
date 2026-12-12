import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { ProjectsModule } from "../projects/projects.module.js";
import { HttpRemoteClient } from "./http-remote.client.js";
import { OverlayService } from "./overlay.service.js";
import { TasksController } from "./tasks.controller.js";
import { TasksFacadeService } from "./tasks.facade.service.js";

@Module({
    imports: [AuthModule, ProjectsModule],
    controllers: [TasksController],
    providers: [TasksFacadeService, OverlayService, HttpRemoteClient],
    exports: [TasksFacadeService, OverlayService, HttpRemoteClient],
})
export class TasksModule {}
