import { z } from "zod";

export const registerBodySchema = z.object({
    email: z.string().email(),
    password: z.string().min(8).max(128),
    display_name: z.string().min(1).max(80),
});

export const loginBodySchema = z.object({
    email: z.string().email(),
    password: z.string().min(1).max(128),
});

export const userSchema = z.object({
    id: z.string(),
    email: z.string().email(),
    display_name: z.string(),
    is_admin: z.boolean(),
});

export const publicUserSchema = z.object({
    id: z.string(),
    email: z.string().email(),
    display_name: z.string(),
});

export type RegisterBody = z.infer<typeof registerBodySchema>;
export type LoginBody = z.infer<typeof loginBodySchema>;
export type UserDto = z.infer<typeof userSchema>;
export type PublicUserDto = z.infer<typeof publicUserSchema>;
