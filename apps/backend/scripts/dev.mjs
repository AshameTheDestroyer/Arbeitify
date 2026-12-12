import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(root, "package.json"));
const tsc = require.resolve("typescript/bin/tsc");
const node = process.execPath;
const envFile = path.join(root, ".env");
const children = new Set();
let appChild = null;
let restartingApp = false;
let appGeneration = 0;

function track(child) {
    children.add(child);
    child.on("exit", () => {
        children.delete(child);
    });
    return child;
}

function killTree(pid) {
    if (!pid) {
        return;
    }
    if (process.platform === "win32") {
        spawnSync("taskkill", ["/pid", String(pid), "/T", "/F"], {
            stdio: "ignore",
            windowsHide: true,
        });
        return;
    }
    try {
        process.kill(-pid, "SIGKILL");
    } catch {
        try {
            process.kill(pid, "SIGKILL");
        } catch {
            return;
        }
    }
}

function pipeChild(child, label) {
    const forward = (chunk, target) => {
        const text = String(chunk);
        for (const line of text.split(/\r?\n/)) {
            if (line.length === 0) {
                continue;
            }
            target.write(label ? `[${label}] ${line}\n` : `${line}\n`);
        }
    };
    child.stdout?.on("data", (chunk) => forward(chunk, process.stdout));
    child.stderr?.on("data", (chunk) => forward(chunk, process.stderr));
}

function run(args, { stdio = "inherit", label = null, env = process.env } = {}) {
    const child = spawn(node, args, {
        cwd: root,
        stdio,
        env,
        detached: process.platform !== "win32",
    });
    if (stdio === "pipe" || (Array.isArray(stdio) && stdio.includes("pipe"))) {
        pipeChild(child, label);
    }
    return track(child);
}

function appArgs() {
    const args = [];
    if (existsSync(envFile)) {
        args.push(`--env-file=${envFile}`);
    }
    args.push("dist/src/main.js");
    return args;
}

function waitForPortFree(port, timeoutMs = 15_000) {
    const started = Date.now();
    return new Promise((resolve) => {
        const attempt = () => {
            const socket = net.connect({ host: "127.0.0.1", port });
            socket.once("connect", () => {
                socket.destroy();
                if (Date.now() - started >= timeoutMs) {
                    resolve(false);
                    return;
                }
                setTimeout(attempt, 150);
            });
            socket.once("error", () => {
                socket.destroy();
                resolve(true);
            });
        };
        attempt();
    });
}

function readPortFromEnv() {
    if (!existsSync(envFile)) {
        return 3001;
    }
    try {
        const match = readFileSync(envFile, "utf8").match(/^PORT=(\d+)\s*$/m);
        return match ? Number(match[1]) : 3001;
    } catch {
        return 3001;
    }
}

async function startApp() {
    const generation = ++appGeneration;
    const port = readPortFromEnv();
    if (appChild && !appChild.killed) {
        restartingApp = true;
        killTree(appChild.pid);
        appChild = null;
    }

    let free = await waitForPortFree(port);
    if (!free && process.platform === "win32") {
        console.error(`[dev] port ${port} still busy after kill; forcing listener cleanup`);
        spawnSync(
            "powershell",
            [
                "-NoProfile",
                "-Command",
                `Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }`,
            ],
            { stdio: "ignore", windowsHide: true },
        );
        free = await waitForPortFree(port, 5_000);
    }
    if (!free) {
        console.error(`[dev] could not free port ${port}; Nest may fail to bind`);
    }
    restartingApp = false;

    if (generation !== appGeneration) {
        return;
    }

    appChild = run(appArgs(), { stdio: "inherit" });
    appChild.on("exit", (code) => {
        if (restartingApp || generation !== appGeneration) {
            return;
        }
        shutdown(code ?? 0);
    });
}

function shutdown(code = 0) {
    restartingApp = true;
    if (appChild?.pid) {
        killTree(appChild.pid);
    }
    for (const child of children) {
        if (child.pid) {
            killTree(child.pid);
        }
    }
    process.exit(code);
}

for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => shutdown(0));
}

const boot = run([tsc, "-p", "tsconfig.json"]);
boot.on("exit", (code) => {
    if (code !== 0) {
        console.error("Initial TypeScript build failed");
        shutdown(code ?? 1);
        return;
    }

    void startApp();

    const watch = run([tsc, "-p", "tsconfig.json", "--watch", "--preserveWatchOutput"], {
        stdio: ["ignore", "pipe", "pipe"],
    });

    let rebuildTimer = null;
    let readyCount = 0;
    function onTscChunk(chunk) {
        const text = String(chunk);
        process.stdout.write(text);
        if (!/Found 0 errors\. Watching for file changes\./.test(text)) {
            return;
        }
        readyCount += 1;
        if (readyCount === 1) {
            return;
        }
        clearTimeout(rebuildTimer);
        rebuildTimer = setTimeout(() => {
            console.log("[dev] restarting backend after compile");
            void startApp();
        }, 250);
    }

    watch.stdout?.on("data", onTscChunk);
    watch.stderr?.on("data", onTscChunk);
});
