import { Module } from "@nestjs/common";
import { PrismaModule } from "./prisma/prisma.module.js";
import { HealthModule } from "../features/health/health.module.js";
import { AuthModule } from "../features/auth/auth.module.js";
import { ProjectsModule } from "../features/projects/projects.module.js";
import { TasksModule } from "../features/tasks/tasks.module.js";
import { SprintsModule } from "../features/sprints/sprints.module.js";
import { AttachmentsModule } from "../features/attachments/attachments.module.js";

@Module({
    imports: [PrismaModule, HealthModule, AuthModule, ProjectsModule, TasksModule, SprintsModule, AttachmentsModule],
})
export class AppModule {}
