# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

FlowSync is a team task-management app used as a training/practice project. It's a monorepo with two independent apps, each with its own `package.json` and lockfile:

- `backend/` — AdonisJS 7 API (TypeScript, ESM)
- `frontend/` — React 19 + Vite (currently the unmodified Vite/React scaffold; no API integration yet)

This is early-stage: the backend only implements auth (signup/login/logout/profile) and the frontend has no routing, API client wiring, or UI beyond the Vite template.

## Common commands

Run each app from its own directory (`backend/` or `frontend/`), not the repo root — there is no root `package.json`.

### Backend (`backend/`)

```bash
npm install
cp .env.example .env
node ace generate:key      # first-time setup only
node ace migration:run     # first-time setup only
npm run dev                # serve with HMR, http://localhost:3333
npm run build               # node ace build
npm run test                # node ace test
npm run lint                 # eslint .
npm run format               # prettier --write .
npm run typecheck            # tsc --noEmit
```

Run a single test file with `node ace test <path/to/file.spec.ts>`; see `adonisrc.ts` `tests.suites` for the `unit` and `functional` suite globs (`tests/unit/**` and `tests/functional/**`).

### Frontend (`frontend/`)

```bash
npm install
npm run dev       # http://localhost:5173
npm run build      # tsc -b && vite build
npm run lint        # oxlint
npm run preview
```

Run backend and frontend dev servers in separate terminals — the frontend expects the backend at `http://localhost:3333`.

## Backend architecture (AdonisJS 7)

- **Import aliases**: modules are imported via `#` subpath imports defined in `backend/package.json` `imports` (e.g. `#models/*`, `#controllers/*`, `#validators/*`, `#transformers/*`, `#database/*`, `#middleware/*`). Always use these instead of relative paths across app boundaries.
- **Generated schema (`database/schema.ts`)**: Lucid model column definitions (`UserSchema`, `AuthAccessTokenSchema`) are auto-generated from migrations via `node ace migration:run` (schema generation is enabled in `config/database.ts`). **Never hand-edit `database/schema.ts`** — it's regenerated from `database/migrations/*`. Real models (e.g. `app/models/user.ts`) extend the generated schema classes with `compose()` and add behavior (mixins, computed getters, associations) on top. `database/schema_rules.ts` lets you customize generation (types, decorators) per column.
- **Controllers are resolved via a generated registry**: `start/routes.ts` imports `controllers` from `#generated/controllers` (built into the gitignored `.adonisjs/` directory) rather than importing controller classes directly. Controllers/routes/events are indexed automatically (see `hooks.init` in `adonisrc.ts`, using `indexEntities` + Tuyau's `generateRegistry()`). If you add a new controller, it gets picked up automatically the next time the app boots/dev-serves — no manual registration needed in most cases.
- **Tuyau**: generates a typed API client registry (`.adonisjs/client/registry/`) from the route table, mapping route names (e.g. `auth.new_account.store`) to methods/patterns/types. This is what a type-safe frontend client or Japa's `apiClient()` test plugin consumes. The whole `.adonisjs/` directory is generated/gitignored — don't edit it, and regenerate by running the app or `node ace migration:run`/`serve`.
- **Serialization**: `providers/api_provider.ts` registers `ctx.serialize(data)` / `ctx.serialize.withoutWrapping(data)` on `HttpContext`, wrapping all API JSON responses in `{ data: ... }`. Controllers use transformers (e.g. `UserTransformer extends BaseTransformer<User>`, in `app/transformers/`) to whitelist which model fields get serialized — use `serialize()` and a transformer for any new endpoint rather than returning raw model instances.
- **Auth**: dual-guard setup in `config/auth.ts` — `api` guard (`tokensGuard`, default, stateless bearer tokens via `DbAccessTokensProvider`) and `web` guard (`sessionGuard`, cookie sessions). `User.accessTokens` (in `app/models/user.ts`) issues/revokes tokens. The `auth` named middleware (`start/kernel.ts` → `app/middleware/auth_middleware.ts`) guards routes; see `router.group(...).use(middleware.auth())` in `start/routes.ts` for the pattern to protect new route groups.
- **Validation**: request bodies are validated with VineJS validators in `app/validators/` (e.g. `signupValidator`, `loginValidator` in `app/validators/user.ts`), called via `request.validateUsing(...)` in controllers.
- **Routes**: all API routes are namespaced under `/api/v1` and grouped/named (e.g. `.prefix('auth').as('auth')`) in `start/routes.ts` — route names become the keys used by the Tuyau client registry, so keep prefix/group naming intentional.
- **Database**: SQLite (`better-sqlite3`) by default, file at `tmp/db.sqlite3`, configured in `config/database.ts` (commented-out configs show how to switch to pg/mysql/mssql/libsql).
- **Middleware stack**: server-level middleware (CORS, JSON forcing, container bindings) runs on every request; router-level middleware (bodyparser, session, shield/CSRF, auth initialization, silent auth) runs only on matched routes — see `start/kernel.ts` for the exact order, which matters if adding new global middleware.

## Frontend architecture

Standard Vite + React 19 + TypeScript template, linted with `oxlint` (config in `frontend/.oxlintrc.json`, plugins: react/typescript/oxc). No router, state management, or backend integration has been added yet — treat `src/App.tsx` as scaffold to be replaced, not a pattern to preserve.


## Reglas de proceso

- Antes de tocar código: crear una rama nueva (`git checkout -b feat/<slug>`). Nunca commitear directo en `main` o `s1/start`.
- Al cerrar la tarea: usar la skill `/commit`, luego `gh pr create` con una descripción completa de los cambios en el cuerpo del PR.
- Después de abrir el PR: usar el subagente `adversarial-reviewer` sobre él antes de darlo por terminado.
- No repitas ese resumen en el chat: la sesión se va a perder, el PR no. Responde solo con la URL del PR.
