# Tahi Tees

Inventory and orders for Tahi Tees, a **fictional** T-shirt trader in Quezon City. All data is made up and seeded on first boot.

Next.js (App Router) · TypeScript · Tailwind · Postgres + Drizzle.

- Money is shown in ₱ with two decimals; dates in Asia/Manila time.
- Stock changes only when a purchase order is received or a sales order is confirmed. The rules are plain functions in `src/lib/stock.ts`, tested in `src/lib/stock.test.ts`.
- Migrations and the seed run in `src/instrumentation.ts` under a Postgres advisory lock.
- The app boots, and `next build` passes, without `DATABASE_URL`.

```bash
pnpm install
pnpm typecheck && pnpm lint && pnpm test
DATABASE_URL=postgres://... pnpm dev
node scripts/smoke.mjs http://localhost:3000
```

`GET /api/health` returns `{ db, migration, seeded }`.
