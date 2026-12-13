# ScanXR Backend: Architecture Rules

A modular, feature-driven Express API running on AWS Lambda. Keep it simple and conventional. Add structure only when a real need appears.

## 1. Stack

| Area | Choice |
|---|---|
| Language | TypeScript (strict), Node 22 |
| Framework | Express, wrapped with `serverless-http` |
| Deploy | Serverless Framework v4 (built-in esbuild) |
| Compute | One AWS Lambda, `arm64`, Function URL (`url: true`) |
| Database | MongoDB Atlas free M0 via Mongoose |
| Auth | JWT (`jsonwebtoken`) + `bcryptjs` |
| Package manager | pnpm |
| CI/CD | GitHub Actions on push to `main` |

## 2. Hard constraints

- **Always-free AWS only.** Lambda + Function URL + CloudWatch Logs. No API Gateway, VPC, NAT Gateway, RDS, load balancers, or provisioned concurrency.
- **CommonJS build output** (`format: cjs`). Do not set `"type": "module"` in `package.json`. Source code still uses normal `import`/`export`.
- **No top-level `await`.**
- Region `ap-south-1`, runtime `nodejs22.x`, memory 256 MB, timeout 15 s, log retention 14 days.
- Reserved concurrency of 5 on the function to cap abuse of the public URL.
- Zero spend budget enabled in AWS Billing.
- No images or large assets in the repo or deployment package.

## 3. Folder structure

```
src/
├── core/                      # shared foundation
│   ├── config/env.ts
│   ├── db/connect.ts
│   ├── errors/ApiError.ts
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   ├── error.middleware.ts     # notFound + errorHandler
│   │   └── logger.middleware.ts
│   └── utils/asyncHandler.ts
├── modules/                   # one folder per feature
│   ├── health/
│   ├── users/
│   └── auth/
├── routes/
│   ├── index.ts               # unversioned routes (/health) + mounts /v1
│   └── v1.ts                  # DB middleware + mounts feature modules
├── types/express.d.ts
├── app.ts                     # builds the Express app
├── handler.ts                 # Lambda entry (used when deployed)
└── server.ts                  # local dev entry only (app.listen), never deployed
```

A module contains only the files it needs:

```
modules/<feature>/
├── <feature>.routes.ts
├── <feature>.controller.ts
├── <feature>.service.ts
└── <feature>.model.ts
```

Tiny features can be just `routes` + `controller` (see `health`).

## 4. Layer rules

Request flow: **routes, controller, service, model**.

| Layer | Responsibility | Must not |
|---|---|---|
| Routes | Define endpoints, attach middleware | Contain logic |
| Controller | HTTP only: read request, validate input, send response | Touch the database |
| Service | Business logic | Know about `req` / `res` |
| Model | Mongoose schema | Contain business logic |

## 5. Dependency rules

- `core` never imports from `modules`.
- A module imports from `core` freely.
- A module calls another module **only through its service**, never its routes, controller, or model.
- Avoid circular imports between modules.
- `routes/index.ts` and `routes/v1.ts` only mount routers. Each module defines its own endpoints in its own `*.routes.ts`.
- Code moves into `core` when a second module needs it, not before.

## 6. Naming conventions

- Files: `<feature>.<layer>.ts` (`user.service.ts`).
- Path alias: `@/*` maps to `src/*`. Use `@/core/...` and `@/modules/...`.
- One default export per routes file (the router). Named exports for services and controllers.
- API base path `/api` (mounted in `app.ts`). Unversioned routes (`/api/health`) live in `routes/index.ts`. Feature modules are mounted in `routes/v1.ts` under `/api/v1` (for example `/api/v1/auth/login`).
- A breaking change gets a new `routes/v2.ts`. Do not edit the contract of a published version.

## 7. Routing and startup order

In `app.ts`:

1. `helmet()`, `cors()`, `express.json({ limit: '1mb' })`
2. `requestLogger`
3. `app.use('/api', routes)`
4. `notFound`
5. `errorHandler` (always last)

In `routes/index.ts`:

1. Mount `/health` (no database needed).
2. Mount `/v1`.

In `routes/v1.ts`:

1. A middleware that awaits `connectDB()` runs first.
2. Then mount all feature modules (`/auth`, `/users`, ...).

## 8. Errors

- Throw `ApiError` (`badRequest`, `unauthorized`, `forbidden`, `notFound`, `conflict`) from services and controllers.
- Wrap async handlers in `asyncHandler` so errors reach `errorHandler`.
- `errorHandler` maps `ApiError` to its status, Mongo duplicate key (`11000`) to 409, everything else to a generic 500.
- Include an error `detail` field only when the stage is not `prod`.
- Response shape: `{ "error": "message", "code": "OPTIONAL_CODE" }`.

## 9. Validation

- No validation library for now. Use plain checks (type, length, format) in controllers and throw `ApiError.badRequest`.
- Mongoose schema rules (`required`, `enum`, `unique`) provide a second layer.
- Add a library (for example zod) only when manual checks become repetitive.

## 10. Environment variables

- Read `process.env` in **one place only**: `core/config/env.ts`. Import `env` everywhere else.
- Required variables throw a clear error at startup if missing.

| Variable | Required | Notes |
|---|---|---|
| `MONGODB_URI` | Yes | Atlas connection string |
| `JWT_SECRET` | Yes | Long random string, different per stage |
| `JWT_EXPIRES_IN` | No | Default `7d` |
| `STAGE` | Auto | Set from `serverless.yml` |

- `.env` is git-ignored. Commit `.env.example` with fake values.
- AWS and Serverless keys exist only as GitHub secrets for CI.

## 11. Database

- Mongoose models are used directly in services. No repository layer.
- The connection is cached at module scope in `core/db/connect.ts` so warm Lambda invocations reuse it (`maxPoolSize: 5`, `bufferCommands: false`).
- Connect lazily, after `/health`, so the health check never depends on the database.
- Atlas network access is `0.0.0.0/0` (Lambda has no fixed IP). Protect it with a strong database user password.

## 12. Auth

- `POST /api/auth/register` and `POST /api/auth/login` return `{ token, user }`.
- Passwords are hashed with `bcryptjs`. Password field is `select: false` and never returned. Minimum 8 characters.
- `requireAuth` verifies a Bearer JWT and sets `req.user = { id, role }`.
- Roles: `user` and `admin`. Role checks happen in middleware.
- Users own their data. Queries filter by the owner id from `req.user`, never from the request body.

## 13. Logging

- Use `console.log` / `console.error`. Lambda ships them to CloudWatch.
- Request logger in `core/middleware/logger.middleware.ts`: method, path, status, duration. One line per request.
- Unexpected errors are logged in `errorHandler`.
- Business events are logged in the service that performs them.
- Never log passwords, tokens, JWTs, `Authorization` headers, or full request bodies.

## 14. Deployment

- `serverless.yml`: one function `api`, handler `src/handler.handler`, `url: true`.
- Build: Serverless v4 esbuild with `bundle: true`, `target: node22`, `format: cjs`.
- Stages: `dev` and `prod`. Use `--stage prod` for production.
- CI: GitHub Actions on push to `main`: install with a frozen lockfile, `tsc --noEmit`, then `serverless deploy --stage prod`.
- The Function URL and its public-access permissions persist across redeploys.

### Local development

- `src/server.ts` starts Express with `app.listen` for local use only. Lambda never uses it, and it must not be referenced from `serverless.yml`.
- Run with `pnpm dev` (`tsx watch --env-file=.env src/server.ts`). No `serverless-offline` plugin is needed.
- Use a local `.env` (git-ignored). Optionally point `MONGODB_URI` at a local MongoDB from Docker Compose.

## 15. Security basics

- `helmet()` always on. Restrict `cors()` to the frontend origin once it exists.
- The Function URL is public, so every non-public route needs `requireAuth`.
- Secrets live in environment variables or GitHub secrets, never in the repo.
- Rotate any key that is ever committed or shared.

## 16. Do not (until a real need appears)

- Repository layers, dependency injection containers, or generic base classes
- Validation libraries, ORMs other than Mongoose, or logging libraries
- Docker for Lambda (needs paid ECR storage)
- Multiple AWS accounts or Atlas clusters to multiply free tiers (violates provider terms)
- Splitting into multiple Lambdas without a clear reason (different memory, timeout, or a background job)
- Extra npm packages for things the platform already does

## 17. Adding a new feature

1. Create `src/modules/<name>/` with only the files you need.
2. Write the model, then service, then controller, then routes.
3. Mount the router in `src/routes/v1.ts` (it already runs the database middleware first).
4. Add `requireAuth` where the data is private.
5. Run `pnpm typecheck`, then push to `main`.