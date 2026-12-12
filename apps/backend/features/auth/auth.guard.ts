import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { AppError } from "@arbeitify/lib";
import type { Request } from "express";
import { AuthService } from "./auth.service.js";

function readToken(req: Request, cookieName: string): string | null {
    const auth = req.headers.authorization;
    if (typeof auth === "string" && auth.toLowerCase().startsWith("bearer ")) {
        return auth.slice(7).trim() || null;
    }
    const cookie = req.headers.cookie;
    if (!cookie) {
        return null;
    }
    for (const part of cookie.split(";")) {
        const [rawKey, ...rest] = part.trim().split("=");
        if (rawKey === cookieName) {
            return decodeURIComponent(rest.join("="));
        }
    }
    return null;
}

@Injectable()
export class AuthGuard implements CanActivate {
    constructor(private readonly auth: AuthService) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const req = context.switchToHttp().getRequest<Request & { user?: unknown }>();
        const token = readToken(req, this.auth.getCookieName());
        const user = await this.auth.userFromToken(token);
        if (!user) {
            throw new AppError({ code: "UNAUTHORIZED", message: "Please sign in", status: 401 });
        }
        req.user = user;
        (req as any).sessionToken = token;
        return true;
    }
}
