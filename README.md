# Linear-lite

A lightweight project tracker.

## Quick Start

```bash
docker-compose up -d        # start Postgres
pnpm install
pnpm prisma migrate deploy  # run migrations
pnpm dev                    # start dev server at http://localhost:3000
```

## One-liner boot

```bash
docker-compose up && pnpm install && pnpm prisma migrate deploy && pnpm dev
```

## Environment

Copy `.env` and adjust as needed:

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | Postgres connection string |
| `JWT_ACCESS_SECRET` | Secret for signing 15-minute access tokens |
| `JWT_REFRESH_SECRET` | Secret for signing 30-day refresh tokens |

## Tests

```bash
pnpm test          # unit tests (Vitest)
pnpm test:e2e      # E2E tests (Playwright) — requires running server
```

## Stack

Next.js 14 App Router · TypeScript · Prisma · Postgres · Tailwind · jose · Zod · pg-boss · Vitest · Playwright
