import { existsSync, readFileSync, readdirSync } from "node:fs";
import { spawn, spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(backendRoot, "../..");
const envFile = path.join(backendRoot, ".env");
const pgRoot = "C:\\Program Files\\PostgreSQL";
const dockerReadyTimeoutMs = Number(process.env.DOCKER_READY_TIMEOUT_MS ?? 180_000);
const dockerPollMs = 2_000;

export function loadEnvFile() {
    if (!existsSync(envFile)) {
        return;
    }
    for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) {
            continue;
        }
        const eq = trimmed.indexOf("=");
        if (eq <= 0) {
            continue;
        }
        const key = trimmed.slice(0, eq).trim();
        let value = trimmed.slice(eq + 1).trim();
        if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1);
        }
        if (process.env[key] === undefined) {
            process.env[key] = value;
        }
    }
}

export function databasePort() {
    const url = process.env.DATABASE_URL ?? "";
    try {
        return Number(new URL(url).port || 5432);
    } catch {
        return 5432;
    }
}

function readPortFromConf(confPath) {
    if (!existsSync(confPath)) {
        return null;
    }
    const match = readFileSync(confPath, "utf8").match(/^\s*port\s*=\s*(\d+)/m);
    return match ? Number(match[1]) : null;
}

export function resolvePostgresService() {
    const override = process.env.POSTGRES_SERVICE?.trim();
    if (override) {
        return override;
    }
    const port = databasePort();
    if (!existsSync(pgRoot)) {
        throw new Error(`PostgreSQL install not found at ${pgRoot}`);
    }
    for (const version of readdirSync(pgRoot)) {
        const confPath = path.join(pgRoot, version, "data", "postgresql.conf");
        if (readPortFromConf(confPath) === port) {
            return `postgresql-x64-${version}`;
        }
    }
    throw new Error(`No PostgreSQL service found for port ${port}. Set POSTGRES_SERVICE (e.g. postgresql-x64-14).`);
}

function assertWindows() {
    if (process.platform !== "win32") {
        throw new Error("DATABASE_PROVIDER=windows currently supports Windows PostgreSQL services only.");
    }
}

function runPowerShell(command) {
    const result = spawnSync("powershell.exe", ["-NoProfile", "-Command", command], { encoding: "utf8" });
    if (result.status !== 0) {
        const detail = (result.stderr || result.stdout || "").trim();
        throw new Error(detail || `PowerShell failed: ${command}`);
    }
    return (result.stdout || "").trim();
}

function sleepMs(ms) {
    spawnSync(process.execPath, ["-e", `Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ${Math.max(0, Math.floor(ms))})`], {
        stdio: "ignore",
    });
}

function dockerDaemonReady() {
    const result = spawnSync("docker", ["info"], {
        encoding: "utf8",
        windowsHide: true,
    });
    return result.status === 0;
}

function resolveDockerDesktopPath() {
    const override = process.env.DOCKER_DESKTOP_PATH?.trim();
    if (override) {
        return override;
    }
    const candidates = [
        path.join(process.env["ProgramFiles"] ?? "C:\\Program Files", "Docker", "Docker", "Docker Desktop.exe"),
        path.join(process.env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)", "Docker", "Docker", "Docker Desktop.exe"),
        path.join(process.env.LOCALAPPDATA ?? "", "Docker", "Docker Desktop.exe"),
    ];
    return candidates.find((candidate) => candidate && existsSync(candidate)) ?? null;
}

function startDockerDesktop() {
    const exe = resolveDockerDesktopPath();
    if (!exe) {
        throw new Error("Docker daemon is not running and Docker Desktop was not found. Start Docker Desktop, wait until it is ready, then retry (or set DOCKER_DESKTOP_PATH).");
    }
    console.log(`Docker daemon is not running. Starting Docker Desktop (${exe})…`);
    const child = spawn(exe, [], {
        detached: true,
        stdio: "ignore",
        windowsHide: true,
    });
    child.unref();
}

export function ensureDockerDaemonRunning() {
    if (dockerDaemonReady()) {
        return;
    }
    if (process.platform === "win32") {
        startDockerDesktop();
    } else {
        throw new Error("Docker daemon is not running. Start Docker, wait until it is ready, then retry.");
    }
    const timeoutMs = Number.isFinite(dockerReadyTimeoutMs) && dockerReadyTimeoutMs > 0 ? dockerReadyTimeoutMs : 180_000;
    const deadline = Date.now() + timeoutMs;
    console.log(`Waiting for Docker engine (up to ${Math.round(timeoutMs / 1000)}s)…`);
    while (Date.now() < deadline) {
        sleepMs(dockerPollMs);
        if (dockerDaemonReady()) {
            console.log("Docker engine is ready.");
            return;
        }
    }
    throw new Error("Timed out waiting for Docker Desktop. Open Docker Desktop, wait until the engine is running, then retry.");
}

function runDockerCompose(args) {
    ensureDockerDaemonRunning();
    const result = spawnSync("docker", ["compose", ...args], {
        cwd: repoRoot,
        encoding: "utf8",
    });
    if (result.status !== 0) {
        const detail = (result.stderr || result.stdout || "").trim();
        throw new Error(detail || `docker compose ${args.join(" ")} failed`);
    }
    return (result.stdout || "").trim();
}

function databaseProvider() {
    const raw = (process.env.DATABASE_PROVIDER ?? "docker").trim().toLowerCase();
    if (raw === "windows" || raw === "docker") {
        return raw;
    }
    throw new Error(`Unknown DATABASE_PROVIDER="${raw}". Use docker or windows.`);
}

export function ensureDockerPostgresRunning() {
    console.log("Starting Postgres via docker compose…");
    runDockerCompose(["up", "-d", "--wait", "postgres"]);
    return "docker:postgres";
}

export function ensureDockerStackRunning() {
    console.log("Starting local Docker stack (postgres + minio)…");
    runDockerCompose(["up", "-d", "--wait", "postgres", "minio"]);
    runDockerCompose(["up", "-d", "minio-init"]);
    return "docker:stack";
}

export function ensureDockerPostgresStopped() {
    console.log("Stopping Postgres via docker compose…");
    runDockerCompose(["stop", "postgres"]);
    return "docker:postgres";
}

export function ensureServiceRunning() {
    assertWindows();
    loadEnvFile();
    const service = resolvePostgresService();
    const status = runPowerShell(`(Get-Service -Name '${service}').Status`);
    if (status !== "Running") {
        console.log(`Starting ${service}…`);
        runPowerShell(`Start-Service -Name '${service}'`);
    } else {
        console.log(`${service} already running`);
    }
    return service;
}

export function ensureServiceStopped() {
    assertWindows();
    loadEnvFile();
    const service = resolvePostgresService();
    const status = runPowerShell(`(Get-Service -Name '${service}').Status`);
    if (status !== "Stopped") {
        console.log(`Stopping ${service}…`);
        runPowerShell(`Stop-Service -Name '${service}' -Force`);
    } else {
        console.log(`${service} already stopped`);
    }
    return service;
}

export function ensureDatabaseRunning() {
    loadEnvFile();
    if (databaseProvider() === "windows") {
        return ensureServiceRunning();
    }
    return ensureDockerPostgresRunning();
}

export function ensureDevStackRunning() {
    loadEnvFile();
    if (databaseProvider() === "windows") {
        const service = ensureServiceRunning();
        try {
            ensureDockerStackRunning();
        } catch (error) {
            console.warn(`Docker stack (MinIO) skipped: ${error instanceof Error ? error.message : error}`);
        }
        return service;
    }
    return ensureDockerStackRunning();
}

export function ensureDatabaseStopped() {
    loadEnvFile();
    if (databaseProvider() === "windows") {
        return ensureServiceStopped();
    }
    return ensureDockerPostgresStopped();
}
