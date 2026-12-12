import { randomBytes } from "node:crypto";

export function createId(prefix = ""): string {
    const id = randomBytes(16).toString("hex");
    return prefix ? `${prefix}_${id}` : id;
}

export function createSessionToken(): string {
    return randomBytes(32).toString("base64url");
}
