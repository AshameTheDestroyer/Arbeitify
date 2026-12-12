import { Injectable, OnModuleDestroy, OnModuleInit } from "@nestjs/common";

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
    private client: any = null;
    private connecting: Promise<void> | null = null;

    async connect() {
        if (this.client) {
            return;
        }
        if (!process.env.DATABASE_URL) {
            return;
        }
        if (!this.connecting) {
            this.connecting = this.openClient().finally(() => {
                this.connecting = null;
            });
        }
        await this.connecting;
    }

    private async openClient() {
        const clientUrl = new URL("../generated/prisma/client.js", import.meta.url).href;
        const [{ PrismaClient }, { PrismaPg }] = await Promise.all([import(clientUrl), import("@prisma/adapter-pg")]);
        const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL as string });
        const client = new PrismaClient({ adapter });
        await client.$connect();
        this.client = client;
    }

    async onModuleInit() {
        await this.connect();
    }

    async onModuleDestroy() {
        if (this.client) {
            await this.client.$disconnect();
        }
    }

    get db(): any {
        if (!this.client) {
            throw new Error("Prisma client is not connected. Set DATABASE_URL.");
        }
        return this.client;
    }
}
