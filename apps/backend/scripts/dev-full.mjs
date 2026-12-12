import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { ensureDevStackRunning, loadEnvFile } from "./postgres-service.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(root, "package.json"));
const prisma = require.resolve("prisma/build/index.js");
const children = [];

function pipeLabeled(stream, label, target) {
    if (!stream) {
        return;
    }
    stream.on("data", (chunk) => {
        const text = String(chunk);
        for (const line of text.split(/\r?\n/)) {
            if (line.length === 0) {
                continue;
            }
            target.write(`[${label}] ${line}\n`);
        }
    });
}

function runBackend(args) {
    const child = spawn(process.execPath, args, {
        cwd: root,
        stdio: "inherit",
        env: process.env,
    });
    children.push(child);
    return child;
}

function runStudio(args) {
    const child = spawn(process.execPath, args, {
        cwd: root,
        stdio: ["ignore", "pipe", "pipe"],
        env: process.env,
    });
    pipeLabeled(child.stdout, "studio", process.stderr);
    pipeLabeled(child.stderr, "studio", process.stderr);
    children.push(child);
    return child;
}

function shutdown(code = 0) {
    for (const child of children) {
        child.kill();
    }
    process.exit(code);
}

for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => shutdown(0));
}

try {
    loadEnvFile();
    ensureDevStackRunning();
} catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
}

process.stderr.write("[dev:full] prisma migrate deploy\n");
const migrate = spawn(process.execPath, [prisma, "migrate", "deploy"], {
    cwd: root,
    stdio: "inherit",
    env: process.env,
});

migrate.on("exit", (code) => {
    if (code !== 0) {
        console.error("prisma migrate deploy failed");
        shutdown(code ?? 1);
        return;
    }

    process.stderr.write("[dev:full] starting prisma studio (logs prefixed [studio])\n");
    const studio = runStudio([prisma, "studio"]);
    studio.on("exit", (studioCode) => {
        if (studioCode && studioCode !== 0) {
            process.stderr.write(`[studio] exited ${studioCode}\n`);
        }
    });

    process.stderr.write("[dev:full] starting backend (dev)\n");
    const dev = runBackend([path.join(root, "scripts", "dev.mjs")]);
    dev.on("exit", (devCode) => shutdown(devCode ?? 0));
});
