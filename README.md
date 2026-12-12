# Arbeitify

Jira-like work tracking monorepo: Next.js frontend, NestJS backend, Prisma, PostgreSQL, MinIO.

## Quick start

```bash
pnpm install
pnpm docker:up
cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env.local
pnpm --filter @arbeitify/backend prisma:generate
pnpm --filter @arbeitify/backend prisma:migrate
pnpm dev:backend
pnpm dev:frontend
```

- Frontend: http://localhost:3010
- Backend: http://localhost:3011
- Bootstrap admin: `admin@arbeitify.local` / `adminadmin`

Remote adapter contract: [docs/remote-json-contract.md](docs/remote-json-contract.md)
