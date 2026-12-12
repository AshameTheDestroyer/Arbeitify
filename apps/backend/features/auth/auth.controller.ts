import { Body, Controller, Get, Post, Query, Req, Res, UseGuards } from "@nestjs/common";
import { apiPaths, loginBodySchema, registerBodySchema } from "@arbeitify/dto";
import { AppError } from "@arbeitify/lib";
import type { Request, Response } from "express";
import { parsePageQuery } from "../../src/http/page-query.js";
import { AuthGuard } from "./auth.guard.js";
import { AuthService } from "./auth.service.js";
import type { RequestUser } from "./auth.types.js";

@Controller()
export class AuthController {
    constructor(private readonly auth: AuthService) {}

    private setCookie(res: Response, token: string, expiresAt: Date) {
        const secure = process.env.COOKIE_SECURE === "true" ? "; Secure" : "";
        res.setHeader(
            "Set-Cookie",
            `${this.auth.getCookieName()}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Expires=${expiresAt.toUTCString()}${secure}`,
        );
    }

    private clearCookie(res: Response) {
        res.setHeader("Set-Cookie", `${this.auth.getCookieName()}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
    }

    @Post(apiPaths.authRegister.replace(/^\//, ""))
    async register(@Body() body: unknown, @Res({ passthrough: true }) res: Response) {
        const parsed = registerBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        const result = await this.auth.register({
            email: parsed.data.email,
            password: parsed.data.password,
            displayName: parsed.data.display_name,
        });
        this.setCookie(res, result.token, result.expiresAt);
        return { user: this.auth.toPublic(result.user) };
    }

    @Post(apiPaths.authLogin.replace(/^\//, ""))
    async login(@Body() body: unknown, @Res({ passthrough: true }) res: Response) {
        const parsed = loginBodySchema.safeParse(body);
        if (!parsed.success) {
            throw new AppError({ code: "VALIDATION", message: "Invalid input", status: 400, details: parsed.error.flatten() });
        }
        const result = await this.auth.login(parsed.data);
        this.setCookie(res, result.token, result.expiresAt);
        return { user: this.auth.toPublic(result.user) };
    }

    @Post(apiPaths.authLogout.replace(/^\//, ""))
    async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
        await this.auth.logout((req as any).sessionToken ?? null);
        this.clearCookie(res);
        return { ok: true };
    }

    @Get(apiPaths.authMe.replace(/^\//, ""))
    @UseGuards(AuthGuard)
    me(@Req() req: Request & { user: RequestUser }) {
        return { user: this.auth.toPublic(req.user) };
    }

    @Get(apiPaths.users.replace(/^\//, ""))
    @UseGuards(AuthGuard)
    listUsers(@Query() query: Record<string, unknown>) {
        return this.auth.listUsers(parsePageQuery(query));
    }
}
