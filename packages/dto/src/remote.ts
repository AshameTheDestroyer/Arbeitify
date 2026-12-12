import { z } from "zod";
import { pageInfoSchema } from "./page.js";
import { attachmentSchema, subtaskSchema, taskPrioritySchema, taskStatusSchema } from "./task.js";

export const remoteCapabilitiesSchema = z.object({
    read: z.boolean(),
    write: z.boolean().optional().default(false),
});

export const remoteEpicSchema = z.object({
    id: z.string(),
    title: z.string(),
    description: z.string().nullable().optional(),
});

export const remoteTaskSchema = z.object({
    id: z.string(),
    title: z.string(),
    summary: z.string().nullable().optional(),
    status: taskStatusSchema,
    priority: taskPrioritySchema,
    epic_id: z.string().nullable().optional(),
    depends_on: z.array(z.string()).optional().default([]),
    subtasks: z.array(subtaskSchema).optional().default([]),
    attachments: z.array(attachmentSchema).optional().default([]),
});

export const remotePageSchema = pageInfoSchema;

export const remoteEpicListSchema = z.object({
    epics: z.array(remoteEpicSchema),
    page: remotePageSchema,
});

export const remoteTaskListSchema = z.object({
    tasks: z.array(remoteTaskSchema),
    page: remotePageSchema,
});

export type RemoteCapabilities = z.infer<typeof remoteCapabilitiesSchema>;
export type RemoteTask = z.infer<typeof remoteTaskSchema>;
export type RemoteEpicList = z.infer<typeof remoteEpicListSchema>;
export type RemoteTaskList = z.infer<typeof remoteTaskListSchema>;
