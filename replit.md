# أقدر؟

منصة توعوية تساعد الموظفين في الكويت على فهم أثر المصاريف والأقساط الحالية أو المقترحة على دخلهم الشهري.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/aqdar run dev` — run the Aqdar web app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- The Aqdar web app currently needs no secrets, database, or backend connection. Existing API environment requirements are separate.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Aqdar web: React, Vite, TypeScript, Wouter
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/aqdar/src/pages/BudgetPages.tsx` — the five budget screens
- `artifacts/aqdar/src/features/budget/model.ts` — KWD arithmetic, assessment rules, and monthly forecasts
- `artifacts/aqdar/src/features/budget/BudgetSession.tsx` — temporary in-memory budget state
- `artifacts/aqdar/src/features/budget/model.test.ts` — calculation and threshold tests

## Architecture decisions

- Store money as integer fils to avoid floating-point rounding in calculations.
- Keep budget data in React memory only; it resets when the page reloads or closes.
- Keep the user-approved assessment thresholds centralized; present them as educational indicators, not official or credit-approval standards.
- Include an existing installment through its final-payment month, then exclude it from later forecast months.

## Product

The MVP lets a user enter monthly salary and essential expenses, manage current installments and commitments, assess a new installment by amount and duration, view a month-by-month forecast, and compare multiple “what if?” options.

## User preferences

- Keep the existing Aqdar identity and Arabic right-to-left interface.
- Build only the seven MVP features in the supplied requirements.
- Do not connect Supabase, add authentication, or persist financial data until the user explicitly approves a later phase.
- Use the user's agreed remaining-income thresholds from the central model, and do not describe them as official standards.

## Gotchas

- All financial data is temporary and is lost on reload; do not add LocalStorage or cookies for financial values.
- A zero or invalid salary must not produce a percentage rating.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
