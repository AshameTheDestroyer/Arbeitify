import "reflect-metadata";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { json, urlencoded } from "express";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import { AppErrorFilter } from "./app-error.filter.js";

const dir = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(dir, "../.env");
if (existsSync(envPath) && typeof process.loadEnvFile === "function") {
    process.loadEnvFile(envPath);
}

async function bootstrap() {
    const app = await NestFactory.create(AppModule, { bodyParser: false });
    const requestBodyLimit = Number(process.env.REQUEST_BODY_LIMIT_BYTES ?? 1_048_576);
    app.use(json({ limit: requestBodyLimit }));
    app.use(urlencoded({ extended: true, limit: requestBodyLimit }));
    app.useGlobalFilters(new AppErrorFilter());
    const origins = (process.env.CORS_ORIGINS ?? process.env.WEB_ORIGIN ?? "http://localhost:3010")
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    app.enableCors({
        origin: origins,
        credentials: true,
    });
    const port = Number(process.env.PORT ?? 3011);
    const host = process.env.HOST ?? "0.0.0.0";
    await app.listen(port, host);
}

void bootstrap();
