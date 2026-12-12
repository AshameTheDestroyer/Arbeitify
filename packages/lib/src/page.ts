import { AppError } from "./errors.js";

export const DEFAULT_PAGE_LIMIT = 40;
export const MAX_PAGE_LIMIT = 100;

export type PageInfo = {
    next_cursor: string | null;
    has_more: boolean;
};

export function resolvePageLimit(limit?: number, fallback = DEFAULT_PAGE_LIMIT): number {
    const value = limit ?? fallback;
    if (!Number.isFinite(value)) return fallback;
    return Math.min(MAX_PAGE_LIMIT, Math.max(1, Math.trunc(value)));
}

export function encodeCursor(payload: unknown): string {
    return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

export function decodeCursor<T>(cursor: string | undefined | null): T | null {
    if (!cursor) return null;
    try {
        const json = Buffer.from(cursor, "base64url").toString("utf8");
        return JSON.parse(json) as T;
    } catch {
        throw new AppError({ code: "VALIDATION", message: "Invalid cursor", status: 400 });
    }
}

export function pageOf<T>(rows: readonly T[], limit: number, cursorOf: (row: T) => unknown): { items: T[]; page: PageInfo } {
    const hasMore = rows.length > limit;
    const items = (hasMore ? rows.slice(0, limit) : [...rows]) as T[];
    const last = items[items.length - 1];
    return {
        items,
        page: {
            next_cursor: hasMore && last !== undefined ? encodeCursor(cursorOf(last)) : null,
            has_more: hasMore,
        },
    };
}

export function emptyPageInfo(): PageInfo {
    return { next_cursor: null, has_more: false };
}
