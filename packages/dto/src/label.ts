import { z } from "zod";

export const projectLabelSchema = z.object({
    id: z.string(),
    name: z.string(),
    color: z.string(),
    position: z.number().int(),
});

export const createProjectLabelBodySchema = z.object({
    name: z.string().min(1).max(80),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
    position: z.number().int().min(0).optional(),
});

export const updateProjectLabelBodySchema = z.object({
    name: z.string().min(1).max(80).optional(),
    color: z
        .string()
        .regex(/^#[0-9A-Fa-f]{6}$/)
        .optional(),
    position: z.number().int().min(0).optional(),
});

export const setTaskLabelsBodySchema = z.object({
    label_ids: z.array(z.string()),
});

export type ProjectLabelDto = z.infer<typeof projectLabelSchema>;
export type CreateProjectLabelBody = z.infer<typeof createProjectLabelBodySchema>;
export type UpdateProjectLabelBody = z.infer<typeof updateProjectLabelBodySchema>;
