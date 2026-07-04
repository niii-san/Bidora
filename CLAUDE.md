# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository layout

- `server/` — Express + TypeScript API (port 8080).
- `client/` — Next.js 16 (App Router, TS, Tailwind v4 + shadcn/ui) frontend (port 3000). Note `client/AGENTS.md`: Next 16 has breaking changes (e.g. middleware is `src/proxy.ts`, `cookies()` is async) — check `client/node_modules/next/dist/docs/` before writing Next.js code from memory.

## Commands

Server (from `server/`):

```bash
npm run dev      # nodemon + ts-node, watches src/**/*.ts
npm run build    # tsc -> dist/
npm start        # node dist/server.js
npm run lint     # eslint flat config (eslint.config.js)
npx drizzle-kit generate   # generate migration from schema changes
npx drizzle-kit migrate    # apply migrations
```

Client (from `client/`):

```bash
npm run dev      # next dev on :3000
npm run build    # next build (also the type-check)
npm run lint
```

There is no test suite in either package.

## Runtime requirements

- Server: copy `.env.sample` to `.env`; every variable in `src/config/env.ts` is required — startup throws if any is missing. Postgres (`POSTGRES_DATABASE_URL`) and Redis (ioredis defaults, localhost:6379) must both be running before the server listens.
- Client: `.env.local` needs `SERVER_API_URL` (default `http://localhost:8080/api/v1`). The browser never calls the Express API directly — all API traffic goes through Next.js server actions / server components / the proxy.

## Server architecture

Layered module pattern under `src/modules/<name>/` (auth is the template). Each module has:

- `*.router.ts` — Express routes, bound to controller methods
- `*.controller.ts` — request-shape validation (builds `ErrorDetail[]`, throws `HttpError`), wraps handlers in `asyncHandler`, sets/clears cookies
- `*.service.ts` — business logic/rules
- `*.repository.ts` — Drizzle queries; receives `pgdb` and `pgSchema` via constructor
- `*.composition.ts` — manual DI: instantiates repository → service → controller and exports the controller singleton. **Import concrete config modules here (e.g. `../../config/redis-client`), not the `config` barrel** — the barrel re-exports `start-server`, which imports `app`, which imports the routers: a circular import that leaves barrel exports undefined at composition time.
- `*.dto.ts` / `*.types.ts` — input shapes

Modules are mounted in `src/routers/v1.router.ts`, mounted at `/api/v1` in `app.ts`.

Cross-cutting conventions:

- **Response envelope**: every response goes through `HttpSuccess` / `HttpError` (`src/utils/http.ts`) — `{ success, statusCode, message, data|errors, meta }`. `req.meta` comes from `requestContextMiddleware` and must be passed into `HttpSuccess`.
- **Errors**: throw `HttpError(statusCode, errorCode, message, errors[])` anywhere; `errorHandlerMiddleware` serializes it (plus stack/request context in development). Error codes live in `src/constants/error.const.ts`, validation limits + messages in `src/constants/app-requirements.constant.ts` — don't hardcode either.
- **DB**: schema tables in `src/db/schema/`, re-exported via its `index.ts`; `src/db/index.ts` exports `pgdb`, `pgSchema`, `DrizzleDB`/`PgSchemaType`. IDs are app-generated UUIDs, not DB defaults.
- Barrel `index.ts` files everywhere — import from the barrel (except the composition/circular case above) and re-export new files through it.

## Auth design (both sides — keep these invariants)

- Tokens are JWTs in **httpOnly cookies** (`accessToken` 15m, `refreshToken` 7d). They are never put in response bodies; API responses return only the sanitized user (`sanitizeUser` — never expose `password`, `loginAttempts`, `lastLoginAttemptAt`).
- **Refresh rotation**: refresh JWTs carry a `jti` allowlisted in Redis (`AuthTokenStore`). `/auth/refresh` consumes the jti (single use) and issues a new pair; presenting an already-consumed token is treated as theft and revokes **all** the user's sessions.
- **Timing-attack protection**: login for an unknown email does a bcrypt compare against a module-level dummy hash so it costs the same as a real comparison. Keep exactly one bcrypt compare on every login path, and keep the "Invalid email address or password" message identical for unknown-email and wrong-password. bcrypt cost is 12.
- **Lockout**: `AUTH_ALLOWED_LOGIN_ATTEMPTS` failures lock the account for the window in `AppRequirements.auth.lockout`; counting uses an atomic SQL increment.
- Client side: server actions (`client/src/lib/actions/auth.ts`) call the API via `apiFetch` (forwards incoming cookies) and mirror the API's `Set-Cookie` headers with `applyAuthCookies`. `src/proxy.ts` (Next 16's middleware) guards `/dashboard`, redirects logged-in users off `/login`/`/signup`, and silently refreshes when only the refresh token remains — rewriting the forwarded request's cookie header so the same render sees the new token.
- Client validation in `client/src/lib/validation.ts` mirrors `AppRequirements` for instant feedback; the API stays the source of truth. Field errors flow back as `ErrorDetail[]` and map onto inputs via `fieldErrors`.

## Theme

Emerald green + warm stone neutrals, defined as CSS variables in `client/src/app/globals.css` (light + `.dark`). Primary is emerald at ~oklch(0.52 0.125 164) so white text passes AA; use the semantic tokens (`bg-primary`, `text-muted-foreground`, `bg-accent`, …), never raw palette classes.

## Code style

Server Prettier: 4-space indent, double quotes, no trailing commas (`server/.prettierrc`); client follows the shadcn/create-next-app 2-space style. Both tsconfigs are `strict`.
