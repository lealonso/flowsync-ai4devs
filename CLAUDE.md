# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

FlowSync is a course practice project: a team task-management app. It's a monorepo with two independent apps that are developed and run separately:

- `backend/` — API built on **AdonisJS 7**, SQLite (via `better-sqlite3`/Lucid ORM).
- `frontend/` — **React 19 + Vite 8** SPA (currently the unmodified Vite starter template — no app UI has been built yet; only `App.tsx`/`main.tsx` boilerplate exists).

There is no root-level package.json — each app has its own dependencies and must be worked on from within its own directory.

## Commands

### Backend (`cd backend`)

```bash
npm install
cp .env.example .env
node ace generate:key      # populates APP_KEY in .env
node ace migration:run
npm run dev                # serves with HMR at http://localhost:3333
```

- `npm run build` — production build (`node ace build`)
- `npm test` / `node ace test` — run Japa test suites (`node ace test unit` / `node ace test functional` to run one suite; suites are defined in `adonisrc.ts`)
- `npm run lint` — eslint
- `npm run format` — prettier --write
- `npm run typecheck` — `tsc --noEmit`
- `node ace migration:run` / `node ace migration:rollback` — apply/undo migrations
- `node ace make:controller|make:model|make:migration|make:validator ...` — AdonisJS scaffolding

### Frontend (`cd frontend`, in a separate terminal — the backend keeps running)

```bash
npm install
npm run dev        # http://localhost:5173
```

- `npm run build` — `tsc -b && vite build`
- `npm run lint` — oxlint
- `npm run preview` — preview the production build

## Backend architecture (AdonisJS 7)

**Subpath imports**: the backend uses Node subpath imports instead of relative paths, defined in `backend/package.json` under `imports`. Always import via these aliases, e.g. `#models/user`, `#controllers/*`, `#validators/*`, `#middleware/*`, `#transformers/*`, `#database/*`, `#start/*`, `#config/*`. These map to `.js` build output even though source files are `.ts` — this is normal for AdonisJS's ESM setup.

**Request flow**: `start/routes.ts` → controllers in `app/controllers/`. Routes are grouped under `/api/v1`, with `auth` (signup/login, unauthenticated) and `account` (profile/logout, behind `middleware.auth()`) subgroups. Controllers reference generated route/controller bindings via `#generated/controllers` (from `@tuyau/core`, which auto-generates a typed registry — see `.adonisjs/client/` — do not hand-edit generated files).

**Auth**: dual-guard setup in `config/auth.ts` — `api` guard (default) uses opaque access tokens (`@adonisjs/auth/access_tokens`, `DbAccessTokensProvider`) for stateless API auth; `web` guard uses sessions. `User` model (`app/models/user.ts`) composes `withAuthFinder` for credential verification (`User.verifyCredentials`) and exposes `User.accessTokens` for token issuance/revocation. Controllers call `auth.getUserOrFail()` / `auth.authenticateUsing()`.

**DB schema generation**: `database/schema.ts` is **auto-generated** from migrations (header says "DO NOT EDIT manually") — regenerate by running `node ace migration:run`. Models like `User` extend the generated `*Schema` base classes from `#database/schema` rather than declaring columns directly. `database/schema_rules.ts` lets you customize codegen per-column but is currently empty.

**Validation**: request validation uses VineJS validators in `app/validators/` (e.g. `signupValidator`, `loginValidator` in `user.ts`), invoked via `request.validateUsing(...)` in controllers.

**Response shape**: all API responses go through a custom `ctx.serialize(...)` helper (defined in `providers/api_provider.ts`, a custom provider that augments `HttpContext`). It wraps responses in `{ data: ... }` for consistency. Use `serialize.withoutWrapping(...)` to skip the wrapper. Transformers in `app/transformers/` (extending `BaseTransformer`) define which model fields are exposed per response (e.g. `UserTransformer` picks `id, fullName, email, createdAt, updatedAt, initials`; `password` is excluded at the schema level via `serializeAs: null`).

**Middleware stack** (`start/kernel.ts`): server-level middleware (JSON forcing, CORS) runs on every request; router-level middleware (bodyparser, session, shield, auth initialization, silent auth) runs on routed requests. Named middleware (currently just `auth`) must be explicitly applied per-route/group.

**CORS**: in development, all origins are allowed (`app.inDev`); in production the allowlist is empty by default and must be configured explicitly (see `CORS_ORIGIN` note in `.env.example`).

**Testing**: Japa-based, configured in `tests/bootstrap.ts` and `adonisrc.ts`. Two suites: `unit` (`tests/unit/**/*.spec.ts`) and `functional` (`tests/functional/**/*.spec.ts`, starts an HTTP test server via `testUtils.httpServer()`). Plugins include `dbAssertions`, `apiClient`, `sessionApiClient`, and `authApiClient` for testing authenticated flows. No test files exist yet.

## Frontend

Standard Vite + React 19 + TypeScript template (`@vitejs/plugin-react`), linted with `oxlint` (config in `.oxlintrc.json`). No routing, state management, or API client has been introduced yet — treat `App.tsx` as a placeholder to be replaced, not a pattern to extend.

## Reglas de proceso

- Antes de tocar código: crear una rama nueva (`git checkout -b feat/<slug>`). Nunca commitear directo en `main` o `s1/start`.
- Al cerrar la tarea: usar la skill `/commit`, luego `gh pr create` con una descripción completa de los cambios en el cuerpo del PR.
- Después de abrir el PR: usar el subagente `adversarial-reviewer` sobre él antes de darlo por terminado.
- No repitas ese resumen en el chat: la sesión se va a perder, el PR no. Responde solo con la URL del PR.
