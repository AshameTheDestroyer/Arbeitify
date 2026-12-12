import { z } from "zod";

export const taskStatusSchema = z.string().min(1).max(64);
export const taskPrioritySchema = z.enum(["High", "Medium", "Low"]);


export const subtaskSchema = z.object({
    id: z.string(),
    text: z.string(),
    done: z.boolean(),
});

export const attachmentSchema = z.object({
    id: z.string(),
    filename: z.string(),
    mime_type: z.string(),
    size: z.number().int().nonnegative().optional(),
    url: z.string(),
});

export const taskSchema = z.object({
    id: z.string(),
    title: z.string(),
    summary: z.string().nullable().optional(),
    status: taskStatusSchema,
    priority: taskPrioritySchema,
    epic_id: z.string().nullable(),
    depends_on: z.array(z.string()).default([]),
    subtasks: z.array(subtaskSchema).default([]),
    attachments: z.array(attachmentSchema).default([]),
    created_by_user_id: z.string().nullable(),
    assignee_ids: z.array(z.string()).default([]),
    label_ids: z.array(z.string()).default([]),
});

export const epicSchema = z.object({
    id: z.string(),
    title: z.string(),
    description: z.string().nullable().optional(),
    sprint_id: z.string().nullable().optional().default(null),
});

export const createEpicBodySchema = z.object({
    title: z.string().min(1).max(200),
    description: z.string().max(4000).optional(),
    sprint_id: z.string().nullable().optional(),
});

export const updateEpicBodySchema = createEpicBodySchema.partial();

export const createTaskBodySchema = z.object({
    title: z.string().min(1).max(200),
    summary: z.string().max(8000).optional(),
    status: taskStatusSchema.optional(),
    priority: taskPrioritySchema.optional(),
    epic_id: z.string().nullable().optional(),
    position: z.number().int().min(0).optional(),
    subtasks: z
        .array(
            z.object({
                text: z.string().min(1).max(500),
                done: z.boolean().optional(),
            }),
        )
        .optional(),
});

export const updateTaskBodySchema = createTaskBodySchema.partial();

export const reorderTasksBodySchema = z.object({
    status: taskStatusSchema,
    ordered_ids: z.array(z.string()).min(1),
});


export const patchStatusBodySchema = z.object({
    status: taskStatusSchema,
});

export const patchSubtaskBodySchema = z.object({
    id: z.string().optional(),
    text: z.string().min(1).max(500).optional(),
    done: z.boolean().optional(),
    delete: z.boolean().optional(),
});

export const assignBodySchema = z.object({
    user_ids: z.array(z.string()).min(0),
});

export const commentBodySchema = z.object({
    body: z.string().min(1).max(4000),
});

export const commentSchema = z.object({
    id: z.string(),
    body: z.string(),
    author_id: z.string(),
    author_display_name: z.string(),
    created_at: z.string(),
    updated_at: z.string(),
});

export const sprintSchema = z.object({
    id: z.string(),
    name: z.string(),
    starts_at: z.string().nullable(),
    ends_at: z.string().nullable(),
    status: z.enum(["planned", "active", "closed"]),
    epic_ids: z.array(z.string()).default([]),
});

export const createSprintBodySchema = z.object({
    name: z.string().min(1).max(120),
    starts_at: z.string().datetime().nullable().optional(),
    ends_at: z.string().datetime().nullable().optional(),
    status: z.enum(["planned", "active", "closed"]).optional(),
});

export const updateSprintBodySchema = createSprintBodySchema.partial();

export type TaskDto = z.infer<typeof taskSchema>;
export type EpicDto = z.infer<typeof epicSchema>;
export type CommentDto = z.infer<typeof commentSchema>;
export type SprintDto = z.infer<typeof sprintSchema>;
export type CreateEpicBody = z.infer<typeof createEpicBodySchema>;
export type UpdateEpicBody = z.infer<typeof updateEpicBodySchema>;
export type CreateTaskBody = z.infer<typeof createTaskBodySchema>;
export type UpdateTaskBody = z.infer<typeof updateTaskBodySchema>;
export type ReorderTasksBody = z.infer<typeof reorderTasksBodySchema>;
export type CreateSprintBody = z.infer<typeof createSprintBodySchema>;
export type UpdateSprintBody = z.infer<typeof updateSprintBodySchema>;
