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

## Marketplace domain (server)

Modules: `auth`, `users` (profiles), `seller-verification` (KYC), `categories`, `settings`, `bid-increments`, `listings`, `bids`, `wallet`, `admin` (user suspension). Key rules:

- **RBAC**: `users.role` is `user | moderator | admin` (staff only — selling is a capability, not a role). The role claim rides in the access token; `requireRole(...)` gates routes, `optionalAuth` populates `req.user` on public routes. The `ADMIN_EMAIL` env account is promoted at startup/signup (`lib/bootstrap-admin.ts`).
- **Suspension**: admin-only; revokes all sessions **and** writes a Redis denylist key (`lib/suspension.ts`) checked by `requireAuth`, so live access tokens die instantly. Public queries (browse, profiles, detail) filter out suspended sellers rather than mutating their listings.
- **Selling requires verification**: users upload an ID image (stored under `storage/private/kyc`, never statically served — streamed via auth-gated route with `no-store`); admin/moderator approve → `users.seller_verified_at` badge.
- **Uploads** (`lib/image-upload.ts`): multer memory → sharp re-encode to WebP (strips EXIF, kills polyglots, caps dimensions) → UUID filename in `storage/images/*` (public, served at `/static/images` with immutable caching). Path-traversal guard in `lib/storage.ts`. `STORAGE_DIR` env sets the root; dirs are created at startup.
- **Listings**: integer NPR prices; hidden `reservePrice` (public responses only get `hasReserve`/`reserveMet`); statuses `draft → (pending_review → rejected?) → scheduled/active → ended|sold|cancelled`. Publish validates completeness (incl. ≥1 image) and honors the admin pre-moderation toggle. Edit lock: full edit until live; active with 0 bids = content only (schedule frozen); after first bid = description + adding images only. Delete only for never-live/cancelled. A 30s scheduler tick (`lib/listing-scheduler.ts`) activates due scheduled listings and ends expired ones.
- **Bid increments**: admin-managed ladder (`resolveIncrement()` in `modules/bid-increments`) — strictly ascending bounds, single trailing catch-all (`upToAmount: null`).
- **Bidding** (`modules/bids`): eBay proxy model — the submitted `maxAmount` is a private ceiling; the pure engine (`bids.engine.ts`) raises the visible price only as needed, ties keep the earlier bidder, and a ceiling covering the hidden reserve jumps the price to the reserve. Every placement runs in a transaction holding the listing row lock (`SELECT … FOR UPDATE`), so bids per auction are serialized; anti-snipe extension applies to price/leader-changing bids inside the window. `bids.seq` (unique per listing) orders history — `createdAt` can't order an auto-raise vs its trigger. A bidder has one bid per auction conceptually (re-submitting raises the ceiling); the public endpoint returns a **leaderboard** (one masked row per bidder — per-listing HMAC aliases via `bidderAliasFor`, keyed with `AUTH_ACCESS_TOKEN_SECRET`); ceilings are only shown to their owner and staff. Retraction is admin-only: voids the row, **replays** remaining submissions through the same engine (auto rows regenerated, fresh seq range; funds-aware — a replayed leader who can no longer cover their max is voided too), and writes `audit_logs`.
- **Wallet** (`modules/wallet`): `users.balance` (int NPR) + append-only `wallet_transactions` ledger; eSewa is NOT integrated — admins credit/debit manually (`POST /admin/users/:id/balance`, reason required, audited; debits capped at available). Bidding is balance-gated: the max must fit `balance − holds`, and the **leader's max is locked** in `wallet_holds` (one hold per listing, released on outbid). Lock order everywhere: listing row first, then user row — violating it deadlocks. Auction close lives in `BidsService.finalizeDueListings()` (per-listing tx, not bulk SQL): sold ⇒ capture final price into `escrows` (admin releases to seller / refunds buyer via `/admin/escrows`), else release the hold.
- **Seeding**: `lib/bootstrap-defaults.ts` idempotently seeds the settings row, default ladder and default category taxonomy on startup (only fills empty tables).
- Staff routers are separate exports mounted under `/admin/*` in `v1.router.ts` — **specific `/admin/...` mounts must precede the admin-only `/admin` router**, whose `requireRole("admin")` would otherwise block moderators.
- Migrations: the journal was baselined (DB originally created via `push`); always use `drizzle-kit generate` + `migrate` now.

## Client structure

- Route group `(site)` wraps everything except `/`, `/login`, `/signup` with the sticky `SiteHeader`. Pages: `/listings` (+`[id]`), `/sell` (+`[id]/edit`), `/my-listings`, `/users/[id]`, `/settings` (+`/verification`), `/dashboard`, `/admin/*` (role-gated layout; moderators see verifications + listing review only).
- `lib/types.ts` holds all API entity types + label maps + `formatPrice` (Rs). `lib/api.ts` `apiFetch` handles JSON and FormData bodies and surfaces `pagination`. Server actions live per domain in `lib/actions/{auth,profile,listings,verification,admin,bids}.ts`; shared `FormState` in `lib/form-state.ts`.
- Bidding UI: listing detail renders `BidPanel` (place/update max-bid form + leading/outbid banners + wallet gating from the viewer's `BidContext`) and the masked `BidLeaderboard` (static fetch on load — live updates/notifications are a future WebSocket feature). `/wallet` shows balance cards + ledger. Staff: unmasked bids + retract at `/admin/listings/[id]/bids`, balance adjust on `/admin/users`, escrow decisions at `/admin/escrows`.
- `proxy.ts` never redirects server-action POSTs (`next-action` header) — an action receiving a redirect renders Next's error page; dead sessions surface as an inline 401 message instead.
- Images are served by Express; build URLs with `mediaUrl()` (`NEXT_PUBLIC_STATIC_URL`). Exception: private KYC docs go through the route handler at `/admin/verifications/[id]/document` so the browser never talks to the API.
- `params`/`searchParams` are Promises in Next 16 — always `await` them.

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
