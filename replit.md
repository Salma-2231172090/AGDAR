# أقدر؟

منصة توعوية تساعد الموظفين في الكويت على فهم أثر المصاريف والأقساط الحالية أو المقترحة على دخلهم الشهري.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/aqdar run dev` — run the Aqdar web app
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- The Aqdar web app connects directly to Supabase Auth and the `public` schema using `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Never use a Service Role Key in the browser.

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
- Persist budget data in Supabase under the active Auth user ID. Keep financial values out of LocalStorage and Cookies; the Supabase Auth SDK may persist only its own session tokens.
- Keep the user-approved assessment thresholds centralized; present them as educational indicators, not official or credit-approval standards.
- Include an existing installment through its final-payment month, then exclude it from later forecast months.

## Product

The MVP lets a user enter monthly salary and essential expenses, manage current installments and commitments, assess a new installment by amount and duration, view a month-by-month forecast, and compare multiple “what if?” options.

## User preferences

- Keep the existing Aqdar identity and Arabic right-to-left interface.
- Build only the seven MVP features in the supplied requirements.
- Use Supabase Anonymous Sign-in for guest mode and email/password Auth for permanent accounts. Preserve the current user ID when a guest verifies an email and sets a password.
- Use the user's agreed remaining-income thresholds from the central model, and do not describe them as official standards.

## Gotchas

- Guest data is saved to Supabase under the guest user ID; access can be lost if the Auth session is lost. Do not claim that reloading alone deletes financial data.
- Never persist financial values in LocalStorage or Cookies. The Supabase Auth SDK may store its authentication session.
- A zero or invalid salary must not produce a percentage rating.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
