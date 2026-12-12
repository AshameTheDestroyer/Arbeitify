import { AppError } from "@arbeitify/lib";
import type { RequestUser } from "../auth/auth.types.js";
import type { ProjectRole } from "../projects/project-access.service.js";

export function assertCanEditTaskBody(opts: {
    role: ProjectRole | "admin";
    user: RequestUser;
    createdByUserId: string | null;
}) {
    if (opts.role === "admin" || opts.role === "moderator") {
        return;
    }
    if (opts.createdByUserId && opts.createdByUserId === opts.user.id) {
        return;
    }
    throw new AppError({ code: "FORBIDDEN", message: "Cannot edit this task", status: 403 });
}

export function assertCanChangeStatus(opts: {
    role: ProjectRole | "admin";
    user: RequestUser;
    assigneeIds: string[];
}) {
    if (opts.role === "admin" || opts.role === "moderator") {
        return;
    }
    if (opts.assigneeIds.includes(opts.user.id)) {
        return;
    }
    throw new AppError({ code: "FORBIDDEN", message: "Cannot change status", status: 403 });
}

export function assertCanMutateSubtask(opts: {
    role: ProjectRole | "admin";
    user: RequestUser;
    createdByUserId: string | null;
    assigneeIds: string[];
    onlyToggleDone: boolean;
}) {
    if (opts.role === "admin" || opts.role === "moderator") {
        return;
    }
    if (opts.createdByUserId === opts.user.id) {
        return;
    }
    if (opts.onlyToggleDone && opts.assigneeIds.includes(opts.user.id)) {
        return;
    }
    throw new AppError({ code: "FORBIDDEN", message: "Cannot change subtasks", status: 403 });
}

export function assertCanManageAttachments(opts: {
    role: ProjectRole | "admin";
    user: RequestUser;
    createdByUserId: string | null;
}) {
    if (opts.role === "admin" || opts.role === "moderator") {
        return;
    }
    if (opts.createdByUserId === opts.user.id) {
        return;
    }
    throw new AppError({ code: "FORBIDDEN", message: "Cannot manage attachments", status: 403 });
}
