import { z } from "zod";

export const projectStatusSchema = z.object({
    id: z.string(),
    key: z.string(),
    name: z.string(),
    color: z.string(),
    position: z.number().int(),
    is_done: z.boolean(),
});

export const createProjectStatusBodySchema = z.object({
    key: z
        .string()
        .min(1)
        .max(64)
        .regex(/^[a-z][a-z0-9_]*$/, "key must be lowercase snake_case"),
    name: z.string().min(1).max(80),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
    is_done: z.boolean().optional(),
    position: z.number().int().min(0).optional(),
});

export const updateProjectStatusBodySchema = z.object({
    key: z
        .string()
        .min(1)
        .max(64)
        .regex(/^[a-z][a-z0-9_]*$/)
        .optional(),
    name: z.string().min(1).max(80).optional(),
    color: z
        .string()
        .regex(/^#[0-9A-Fa-f]{6}$/)
        .optional(),
    is_done: z.boolean().optional(),
    position: z.number().int().min(0).optional(),
});

export const reorderProjectStatusesBodySchema = z.object({
    ordered_ids: z.array(z.string()).min(1),
});

export type ProjectStatusDto = z.infer<typeof projectStatusSchema>;
export type CreateProjectStatusBody = z.infer<typeof createProjectStatusBodySchema>;
export type UpdateProjectStatusBody = z.infer<typeof updateProjectStatusBodySchema>;
export type ReorderProjectStatusesBody = z.infer<typeof reorderProjectStatusesBodySchema>;
