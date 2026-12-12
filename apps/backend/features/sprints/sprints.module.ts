import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { ProjectsModule } from "../projects/projects.module.js";
import { SprintsController } from "./sprints.controller.js";
import { SprintsService } from "./sprints.service.js";

@Module({
    imports: [AuthModule, ProjectsModule],
    controllers: [SprintsController],
    providers: [SprintsService],
})
export class SprintsModule {}
