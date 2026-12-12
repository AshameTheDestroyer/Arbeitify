import { z } from "zod";

export const projectModeSchema = z.enum(["local", "http"]);
export const membershipRoleSchema = z.enum(["moderator", "member"]);

export const createProjectBodySchema = z.object({
    name: z.string().min(1).max(120),
    mode: projectModeSchema,
    accent: z.string().min(1).max(32).optional(),
    http_base_url: z.string().url().optional(),
    http_auth_type: z.enum(["none", "bearer", "api_key"]).optional(),
    http_auth_token: z.string().min(1).max(4000).optional(),
    http_auth_header: z.string().min(1).max(120).optional(),
});

export const updateProjectBodySchema = createProjectBodySchema.partial().extend({
    name: z.string().min(1).max(120).optional(),
});

export const addMemberBodySchema = z.object({
    user_id: z.string().min(1),
    role: membershipRoleSchema.default("member"),
});

export const updateMemberBodySchema = z.object({
    role: membershipRoleSchema,
});


export const projectSchema = z.object({
    id: z.string(),
    name: z.string(),
    mode: projectModeSchema,
    accent: z.string(),
    http_base_url: z.string().nullable(),
    capabilities: z.object({
        read: z.boolean(),
        write: z.boolean(),
    }),
    my_role: membershipRoleSchema.nullable(),
    created_at: z.string(),
});

export type CreateProjectBody = z.infer<typeof createProjectBodySchema>;
export type UpdateProjectBody = z.infer<typeof updateProjectBodySchema>;
export type UpdateMemberBody = z.infer<typeof updateMemberBodySchema>;
export type ProjectDto = z.infer<typeof projectSchema>;
