import { z } from "zod";

export const DEFAULT_PAGE_LIMIT = 40;
export const MAX_PAGE_LIMIT = 100;

export const pageInfoSchema = z.object({
    next_cursor: z.string().nullable(),
    has_more: z.boolean(),
});

export const pageQuerySchema = z.object({
    cursor: z.string().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(MAX_PAGE_LIMIT).optional(),
});

export const listFilterNone = "none" as const;

export const taskListQuerySchema = pageQuerySchema.extend({
    status: z.string().min(1).max(64).optional(),
    q: z.string().max(200).optional(),
    epic_id: z.union([z.string(), z.array(z.string())]).optional(),
    sprint_id: z.union([z.string(), z.array(z.string())]).optional(),
    label_id: z.union([z.string(), z.array(z.string())]).optional(),
    assignee_id: z.union([z.string(), z.array(z.string())]).optional(),
});

export type PageInfo = z.infer<typeof pageInfoSchema>;
export type PageQuery = z.infer<typeof pageQuerySchema>;
export type TaskListQuery = z.infer<typeof taskListQuerySchema>;

export function emptyPageInfo(): PageInfo {
    return { next_cursor: null, has_more: false };
}

export function asStringList(value: string | string[] | undefined): string[] {
    if (value === undefined) return [];
    return Array.isArray(value) ? value : [value];
}
