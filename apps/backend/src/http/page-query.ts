import { pageQuerySchema, taskListQuerySchema, type PageQuery, type TaskListQuery, asStringList } from "@arbeitify/dto";
import { AppError } from "@arbeitify/lib";

export function parsePageQuery(raw: Record<string, unknown>): PageQuery {
    const parsed = pageQuerySchema.safeParse(raw);
    if (!parsed.success) {
        throw new AppError({ code: "VALIDATION", message: "Invalid page query", status: 400, details: parsed.error.flatten() });
    }
    return parsed.data;
}

export function parseTaskListQuery(raw: Record<string, unknown>): TaskListQuery {
    const parsed = taskListQuerySchema.safeParse(raw);
    if (!parsed.success) {
        throw new AppError({ code: "VALIDATION", message: "Invalid task list query", status: 400, details: parsed.error.flatten() });
    }
    return parsed.data;
}

export function filterIds(value: string | string[] | undefined): { ids: string[]; includeNone: boolean } {
    const list = asStringList(value);
    return {
        ids: list.filter((id) => id !== "none"),
        includeNone: list.includes("none"),
    };
}
