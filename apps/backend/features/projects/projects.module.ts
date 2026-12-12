import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { HttpRemoteClient } from "../tasks/http-remote.client.js";
import { ProjectAccessService } from "./project-access.service.js";
import { ProjectsController } from "./projects.controller.js";
import { ProjectsService } from "./projects.service.js";

@Module({
    imports: [AuthModule],
    controllers: [ProjectsController],
    providers: [ProjectsService, ProjectAccessService, HttpRemoteClient],
    exports: [ProjectsService, ProjectAccessService, HttpRemoteClient],
})
export class ProjectsModule {}
