import { Injectable, OnModuleInit } from "@nestjs/common";
import {
    AppError,
    createId,
    createSessionToken,
    decodeCursor,
    hashPassword,
    pageOf,
    resolvePageLimit,
    verifyPassword,
} from "@arbeitify/lib";
import { PrismaService } from "../../src/prisma/prisma.service.js";
import type { AuthUser } from "./auth.types.js";

@Injectable()
export class AuthService implements OnModuleInit {
    constructor(private readonly prisma: PrismaService) {}

    async onModuleInit() {
        await this.prisma.connect();
        await this.bootstrapAdmin();
    }

    private sessionDays() {
        return Number(process.env.SESSION_DAYS ?? 14);
    }

    private cookieName() {
        return process.env.SESSION_COOKIE ?? "arbeitify_session";
    }

    getCookieName() {
        return this.cookieName();
    }

    private toUser(row: { id: string; email: string; displayName: string; isAdmin: boolean }): AuthUser {
        return {
            id: row.id,
            email: row.email,
            displayName: row.displayName,
            isAdmin: row.isAdmin,
        };
    }

    private async bootstrapAdmin() {
        const email = process.env.BOOTSTRAP_ADMIN_EMAIL;
        const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
        if (!email || !password) {
            return;
        }
        const existing = await this.prisma.db.user.findUnique({ where: { email: email.toLowerCase() } });
        if (existing) {
            return;
        }
        await this.prisma.db.user.create({
            data: {
                id: createId("usr"),
                email: email.toLowerCase(),
                passwordHash: await hashPassword(password),
                displayName: process.env.BOOTSTRAP_ADMIN_NAME ?? "Admin",
                isAdmin: true,
            },
        });
    }

    async register(input: { email: string; password: string; displayName: string }) {
        const email = input.email.toLowerCase();
        const existing = await this.prisma.db.user.findUnique({ where: { email } });
        if (existing) {
            throw new AppError({ code: "EMAIL_TAKEN", message: "Email already registered", status: 409 });
        }
        const count = await this.prisma.db.user.count();
        const user = await this.prisma.db.user.create({
            data: {
                id: createId("usr"),
                email,
                passwordHash: await hashPassword(input.password),
                displayName: input.displayName,
                isAdmin: count === 0,
            },
        });
        const session = await this.createSession(user.id);
        return { user: this.toUser(user), token: session.token, expiresAt: session.expiresAt };
    }

    async login(input: { email: string; password: string }) {
        const user = await this.prisma.db.user.findUnique({ where: { email: input.email.toLowerCase() } });
        if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
            throw new AppError({ code: "INVALID_CREDENTIALS", message: "Invalid email or password", status: 401 });
        }
        const session = await this.createSession(user.id);
        return { user: this.toUser(user), token: session.token, expiresAt: session.expiresAt };
    }

    async logout(token: string | null) {
        if (!token) {
            return;
        }
        await this.prisma.db.session.deleteMany({ where: { token } });
    }

    async userFromToken(token: string | null): Promise<AuthUser | null> {
        if (!token) {
            return null;
        }
        const session = await this.prisma.db.session.findUnique({
            where: { token },
            include: { user: true },
        });
        if (!session || session.expiresAt.getTime() < Date.now()) {
            if (session) {
                await this.prisma.db.session.deleteMany({ where: { token } });
            }
            return null;
        }
        return this.toUser(session.user);
    }

    private async createSession(userId: string) {
        const expiresAt = new Date(Date.now() + this.sessionDays() * 24 * 60 * 60 * 1000);
        return this.prisma.db.session.create({
            data: {
                token: createSessionToken(),
                userId,
                expiresAt,
            },
        });
    }

    toPublic(user: AuthUser) {
        return {
            id: user.id,
            email: user.email,
            display_name: user.displayName,
            is_admin: user.isAdmin,
        };
    }

    async listUsers(pageQuery: { cursor?: string; limit?: number } = {}) {
        const limit = resolvePageLimit(pageQuery.limit);
        const cursor = decodeCursor<{ n: string; id: string }>(pageQuery.cursor);
        const where: Record<string, unknown> = {};
        if (cursor) {
            where.OR = [
                { displayName: cursor.n, id: { gt: cursor.id } },
                { displayName: { gt: cursor.n } },
            ];
        }
        const users: { id: string; email: string; displayName: string }[] = await this.prisma.db.user.findMany({
            where,
            orderBy: [{ displayName: "asc" }, { id: "asc" }],
            select: { id: true, email: true, displayName: true },
            take: limit + 1,
        });
        const { items, page } = pageOf(users, limit, (u) => ({
            n: u.displayName,
            id: u.id,
        }));
        return {
            users: items.map((u) => ({
                id: u.id,
                email: u.email,
                display_name: u.displayName,
            })),
            page,
        };
    }
}
