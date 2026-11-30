# Deployment, CI and production checks

This runbook describes the intended Vercel and Neon deployment. It was not executed against a real Vercel account, Neon project, Blob store or Gemini key in this checkout. The local checks and their limitations are recorded at the end.

## 1. Environments

| Environment | App | Database | Blob store | Purpose |
|---|---|---|---|---|
| Local | `npm run dev` on port 3000 | Local Postgres with pgvector, or a Neon development branch | Development store | Day-to-day work and fixture-provider tests |
| Preview | A Vercel preview deployment for a branch or pull request | A Neon branch or separate preview database | Separate preview store, never the production store | Review UI and public routes before merge |
| Production | The Vercel production deployment | The production Neon database | Private production store | Real users and reports |

Do not point a preview deployment at the production database or production Blob store. A preview inspection would write private images and test rows into data that users can see.

## 2. Neon

1. Create a Neon project and database. Choose a region close to the Vercel function region to reduce query latency.
2. Copy the **pooled** connection string to `DATABASE_URL`. Copy the **direct** connection string to `DATABASE_URL_UNPOOLED`.
3. Apply the committed migrations once with the direct URL. Migration `drizzle/0000_wandering_spot.sql` creates the `vector` extension and the HNSW index, so the database role needs permission to create the extension. Verify it:

   ```bash
   psql "$DATABASE_URL_UNPOOLED" -c "select extname from pg_extension where extname = 'vector';"
   psql "$DATABASE_URL_UNPOOLED" -c "\d reference_image"
   ```

4. Run `npm run db:seed` once to upsert crafts, features and GI/ODOP records. It is idempotent for those records, but it is not a deploy hook and should not run on every request.
5. Run `npm run verify-data` before or after seeding. It checks the reviewed JSON provenance and does not need a database connection.

The app uses the pooled URL with `prepare: false` in `src/server/db/client.ts`. The pool is intentionally small (`max: 1`) because a serverless instance can otherwise exhaust the database connection limit. Migrations use `DATABASE_URL_UNPOOLED`; they must never run from the app's request path.

## 3. Vercel

1. Connect the GitHub repository to a Vercel project. The default install command is `npm ci`, the build command is `npm run build`, and the framework preset is Next.js.
2. Use a supported Node.js version. The project requires Node.js 20.9 or newer; the CI workflow uses Node 22.
3. Add the variables in the table below separately to Production, Preview and Development. Never put a secret in `NEXT_PUBLIC_*`.
4. Set `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` to the exact public origin of that environment. A preview deployment's URL changes per commit; use a stable branch domain for preview sign-in, or test authentication on a fixed staging domain instead.
5. Create a private Vercel Blob store for each environment. The token belongs in `BLOB_READ_WRITE_TOKEN`; reference and inspection images are private objects.
6. Push to `main` for production and open pull requests for preview deployments. Vercel's Git integration owns those deployments. The GitHub Actions workflow only verifies the commit; it does not run a second deploy.

## 4. Environment variables

| Variable | Local | Preview | Production | Source and purpose |
|---|---|---|---|---|
| `DATABASE_URL` | Required | Required | Required | Neon pooled connection string used by the app |
| `DATABASE_URL_UNPOOLED` | Required | Required | Required | Neon direct connection string used by Drizzle migrations |
| `BETTER_AUTH_SECRET` | Required | Required | Required | Generate with `openssl rand -base64 32`; signs Better Auth cookies and tokens |
| `BETTER_AUTH_URL` | Required | Required | Required | Exact app origin for the environment, for example `https://parakh.example` |
| `ADMIN_EMAIL` | Optional | Optional | Optional | The first account with this address is promoted to admin; leave unset unless bootstrapping deliberately |
| `GEMINI_API_KEY` | Required | Required for AI tests | Required | Google AI Studio server key; never expose it to the browser |
| `VISION_MODEL` | Required | Required | Required | Model ID used by the vision seam, for example `gemini-3.8-flash` |
| `VISION_PROVIDER` | Optional | Optional | Optional | `gemini` is the real provider; `fixture` is only for local or CI workflow tests |
| `EMBEDDING_MODEL` | Required | Required | Required | Embedding model ID, for example `gemini-embedding-2` |
| `EMBEDDING_DIMENSIONS` | Required | Required | Required | Must remain `512` to match the vector column |
| `EMBEDDING_PROVIDER` | Optional | Optional | Optional | `gemini` is the real provider; `fixture` must never populate production references or reports |
| `BLOB_READ_WRITE_TOKEN` | Required | Required | Required | Private Vercel Blob store token for reference and inspection images |
| `NEXT_PUBLIC_APP_URL` | Required | Required | Required | Public app origin used in metadata and share links; no secret |

`src/env.ts` validates the full environment at startup and during a build. A missing variable fails the build rather than surfacing as a production error.

## 5. Migrations and release order

Migrations are a deliberate, forward-only change, not an app-start side effect.

1. Add or change the Drizzle schema and run `npm run db:generate`. Review the generated SQL; do not edit a migration that has already reached production.
2. Apply the migration to a Neon branch and run the unit, build and smoke checks against that branch.
3. Take a Neon restore point or backup that matches the retention policy.
4. Apply the migration once with the direct URL:

   ```bash
   DATABASE_URL_UNPOOLED="<direct-neon-url>" npm run db:migrate
   ```

5. Seed only when seed data changed: `npm run db:seed`, then `npm run verify-data`.
6. Deploy the application code. If the schema change is additive, the old deployment can keep serving while the new one rolls out. Use an expand/contract sequence for a rename or destructive change: add the new shape, deploy code that writes both or reads the new shape, backfill, then remove the old shape in a later release.
7. Run the smoke test below. If the application is wrong but the database is compatible, use Vercel's rollback to the previous deployment. Do not run an unplanned down-migration against production data.

The GitHub Actions workflow does not run migrations because it has no production credentials. Production migration credentials belong in the deployment operator's environment, not in a pull request workflow.

## 6. Post-deploy smoke test

Run this against the deployed origin. It checks the public pages, security headers, database-backed GI page and private report behavior without creating production data.

```bash
BASE="https://parakh.example"

for path in / /crafts /gi /inspect /privacy /sign-in; do
  code=$(curl -sS -o /dev/null -w "%{http_code}" "$BASE$path")
  printf "%s %s\n" "$code" "$path"
  test "$code" = "200"
done

curl -sSI "$BASE/" | grep -i "content-security-policy"
curl -sSI "$BASE/" | grep -i "x-content-type-options"
curl -sS -o /dev/null -w "%{http_code}\n" "$BASE/inspections/not-a-real-id"
```

Expected results: every page returns `200`; the report id returns the same not-found response as a private report; the CSP and `nosniff` headers are present. Then check manually in a browser:

- The landing page renders the verified counts and the licensed loupe image.
- `/crafts/banarasi-brocade` renders a craft page, and a verified specimen opens.
- `/gi` returns published rows from the database, not the database-unavailable state.
- Sign-in works on the environment's stable origin.
- A browser without an admin session is redirected away from `/console`; a buyer cannot invoke a curator action.
- In staging, run the fixture inspection flow and confirm that the report, share link and delete action work. Do not run fixture providers in production.

Use Neon's metrics and Vercel's function logs to check connection errors, slow queries, function timeouts, Blob failures and Gemini quota errors after the first real traffic. The rate-limit table is safe to grow during a smoke test, but it needs an operational cleanup job before sustained traffic.

## 7. CI

`.github/workflows/ci.yml` runs on every push and pull request:

- `npm ci`
- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run verify-data`
- `npm run build`

The workflow provides placeholder environment values because `src/env.ts` validates the full build environment and does not support a skip flag. The database is unreachable in CI, so public craft pages use their curated JSON fallback during static generation; this is the same fallback used by a build without a database. Playwright is not part of this workflow because the end-to-end inspection path needs a migrated database, a private Blob token and fixture providers. Run it against a disposable Neon branch or a local database.

The workflow does not deploy, does not run migrations and does not use repository secrets. Vercel deploys from GitHub separately.

## 8. Free-tier and platform limits

Check the current Vercel and Neon limits before relying on them; free-tier function duration, request body size, database storage and compute can change. The app is designed around the limits:

- Browser images are compressed before upload, and both upload routes enforce a streamed byte cap and `maxDuration`.
- Routes that use `sharp`, the Gemini SDK or Drizzle use the Node.js runtime.
- The analysis route can approach the function limit, so the client polls/refreshes the report instead of holding one long render open.
- The pooled Neon URL and `prepare: false` fit a serverless driver; the direct URL is reserved for migrations.
- The similarity query now bounds its candidate set, so cost is driven by the requested neighbours rather than the full reference table.

## 9. What was and was not verified here

Verified locally: install, typecheck, lint, unit tests, `verify-data`, production build, Lighthouse on the five required pages, axe on the report fixture, direct Chromium Web Vitals, and `EXPLAIN (ANALYZE, BUFFERS)` against a local PGlite database seeded with 2,001 synthetic vectors.

The README was replayed in a clean copy with no `node_modules`, `.next`, `.git` or local database. `npm install` passed, and so did typecheck, lint, all 114 unit tests, `verify-data`, the production build and the dev server with placeholder `.env.local` values; the landing, crafts, GI, inspect and privacy routes returned 200. The first dev run exposed a real defect: `quality={70}` was not listed in Next's `images.qualities`, so the optimiser warned and fell back to 75. Adding 70 to `next.config.ts` removed the warning and the clean build and dev run passed again. `npm run db:migrate` and `npm run db:seed` were not run because no Neon database exists; a deployment smoke test must cover them. The clean copy was nested inside the main project, so Turbopack emitted a harmless multiple-lockfile warning that a real standalone clone would not have.

Not verified here: any real Neon, Vercel, Vercel Blob or Gemini call; a real production migration, seed or deployment; the full Playwright flow; production image delivery; Neon query plans or connection pooling under load. Those require credentials and a deployed environment and are marked as remaining work rather than claimed passes.
