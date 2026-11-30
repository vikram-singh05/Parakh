# Parakh

**Photo-based inspection assistant for Indian handicrafts.** Compare visible details with curator-verified reference pieces and see what a photograph can — and cannot — prove.

Parakh produces a bounded report with feature observations, one calculated band, nearest references, GI information, next steps and explicit limits. It does **not** certify an object as authentic or fake, and it does not replace a conservator, laboratory or the GI authority.

## What it looks like

| Landing page                                                                                                               | Inspection capture                                                                                                              | Craft record                                                                                                                                         |
| -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| [![Landing page with a Banarasi brocade reference photograph](docs/screenshots/landing.png)](docs/screenshots/landing.png) | [![Three required photograph slots in the inspection capture flow](docs/screenshots/inspect.png)](docs/screenshots/inspect.png) | [![Banarasi brocade craft record with GI status and visible-feature guidance](docs/screenshots/craft-detail.png)](docs/screenshots/craft-detail.png) |

These are real screenshots from a local run, not mockups. The public pages use the curated JSON fallback when no database is connected; the report and curator flows need the external services listed below.

## Quick start

Requires Node.js 20.9 or newer. The full inspection flow also needs PostgreSQL with pgvector, a private Vercel Blob store and a Gemini API key.

```bash
git clone https://github.com/vikram-singh05/Parakh.git
cd Parakh
npm install
cp .env.example .env.local
# Fill .env.local from the table in Setup, then:
npm run dev
```

Open <http://localhost:3000>. Public craft pages build from the reviewed JSON files without a database; `/gi`, sign-in, uploads and reports need the real services. See [Setup](#setup) for the complete configuration and [How to use Parakh](#how-to-use-parakh) for the buyer and curator flows.

Built with Next.js 16, React 19, TypeScript, Tailwind CSS 4, PostgreSQL/Neon with pgvector, Drizzle ORM, Better Auth, Vercel Blob and Gemini. The interface is English-only. The [project report](docs/Parakh_Project_Report.pdf) is included in the repository.

## What this project does

There are three kinds of users:

- **Buyer** — captures five photograph angles, receives a comparison report, can share it read-only, print it, save it as PDF and request a curator review.
- **Curator** — maintains craft and GI records, creates reference specimens with provenance and licences, uploads private reference images, verifies records created by another curator, and answers review requests.
- **Admin** — has curator access plus the audit log.

The important product rule is that the report separates **what the photographs show** from **what they cannot show**. A band is calculated by versioned code from visible-feature indicators and reference similarity; the vision model never chooses the band. A “consistent” result is not an authenticity certificate.

<details>
<summary>Main routes</summary>

| Route                                                  | What it is for                                        |
| ------------------------------------------------------ | ----------------------------------------------------- |
| `/`                                                    | Landing page and craft register summary               |
| `/crafts`                                              | Craft register                                        |
| `/crafts/[slug]`                                       | Craft detail, GI record and verified reference pieces |
| `/gi`                                                  | Published GI records and search                       |
| `/inspect`                                             | Buyer capture flow                                    |
| `/inspections`                                         | Guest or signed-in inspection history                 |
| `/inspections/[id]`                                    | Report, sharing, deletion and review request          |
| `/inspections/[id]/print`                              | Print-quality report; use the browser’s Save as PDF   |
| `/console`                                             | Curator dashboard                                     |
| `/console/crafts`, `/console/gi`, `/console/specimens` | Curator data work                                     |
| `/console/reviews`                                     | Pending expert-review requests                        |
| `/console/audit`                                       | Admin-only audit log                                  |
| `/offline`                                             | Offline fallback for the public encyclopedia          |

</details>

## Setup

### 1. Prerequisites

- Node.js **20.9 or newer** (Node 22 is a good choice)
- npm
- A PostgreSQL database with the `vector` extension — Neon is the intended provider
- A private Vercel Blob store
- A Google AI Studio API key for Gemini

If you do not have the external services yet, you can still run the public pages: craft pages fall back to the reviewed JSON files during a build without a database. `/gi`, sign-in, uploads and reports need the real services.

### 2. Install

```bash
git clone https://github.com/vikram-singh05/Parakh.git
cd Parakh
npm install
```

If you received the project as a folder, open a terminal in that folder and run `npm install`.

### 3. Create the environment file

```bash
cp .env.example .env.local
```

Fill `.env.local` with your own values. Never commit `.env.local` or paste a real key into a document, screenshot or chat.

| Variable                | What to put there                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------ |
| `DATABASE_URL`          | Neon **pooled** connection string                                                    |
| `DATABASE_URL_UNPOOLED` | Neon **direct** connection string, used by migrations                                |
| `BETTER_AUTH_SECRET`    | Output of `openssl rand -base64 32`                                                  |
| `BETTER_AUTH_URL`       | Exact local or deployed origin, e.g. `http://localhost:3000`                         |
| `ADMIN_EMAIL`           | Optional. Put your email here before the first sign-up to make that account an admin |
| `GEMINI_API_KEY`        | Server-only Google AI Studio key                                                     |
| `VISION_MODEL`          | `gemini-3.8-flash`                                                                   |
| `VISION_PROVIDER`       | `gemini` normally; `fixture` only for local/CI workflow tests                        |
| `EMBEDDING_MODEL`       | `gemini-embedding-2`                                                                 |
| `EMBEDDING_DIMENSIONS`  | `512` — this must match the database vector column                                   |
| `EMBEDDING_PROVIDER`    | `gemini` normally; `fixture` only for local/CI workflow tests                        |
| `BLOB_READ_WRITE_TOKEN` | Token for a **private** Vercel Blob store                                            |
| `NEXT_PUBLIC_APP_URL`   | Public app origin, e.g. `http://localhost:3000`                                      |

`src/env.ts` validates the environment at startup. A missing required value fails the build instead of becoming a broken page later.

### 4. Prepare the database

Create the Neon project, copy both connection strings into `.env.local`, then run:

```bash
npm run db:migrate
npm run db:seed
npm run verify-data
```

- `db:migrate` applies the committed SQL migrations. The latest one is `drizzle/0005_inspection-review.sql`.
- `db:seed` loads the curated craft, feature, GI and ODOP records. It is idempotent for those records.
- `verify-data` checks that nothing claims a source, licence or verification it does not have.

Only run `npm run db:generate` after changing the Drizzle schema. Review the generated SQL before applying it.

### 5. Start the app

```bash
npm run dev
```

Open <http://localhost:3000>.

For a production-like local run, especially to test the PWA service worker:

```bash
npm run build
npm start
```

The service worker registers only in production, not in `npm run dev`.

### First account and roles

1. Open `/sign-up` and create an account.
2. If you set `ADMIN_EMAIL` before signing up, that account becomes an admin automatically.
3. A new account is a `buyer` by default. To make another account a curator, update its role in the database:

```sql
update "user" set role = 'curator' where email = 'person@example.com';
```

There is deliberately no public role-management form. Sign out and back in after changing a role.

## How to use Parakh

### Buyer: run an inspection

1. Open `/inspect`.
2. Add the three required photographs: **overall**, **macro** and **reverse**.
3. Optionally add **border** and **label**.
4. Select **Compare with references**.
5. Wait for the report. The page updates as the analysis finishes.
6. Read the band, visible features, nearest verified references, GI card, next steps and limits.

Tips for useful photographs:

- Use daylight or light the object from one side.
- Keep the whole object in the overall frame.
- Fill the macro frame with one surface detail.
- Photograph the reverse, not only the front.
- Do not edit or filter the images.

A guest can run one inspection per day. An account keeps history across devices and raises the allowance.

### Buyer: share, print or request review

On a completed report:

- **Share link** — creates a read-only link. Sharing is off by default; anyone with the enabled link can read the report and its photographs but cannot edit or delete it.
- **Print or save as PDF** — opens `/inspections/[id]/print`. In the browser dialog choose **Save as PDF**. The printout uses the same limits and next-step copy as the screen report.
- **Ask a curator to review this report** — available to a signed-in owner after the comparison is complete. Curators answer from `/console/reviews`; the note appears on the report and does not change the band.

### Curator: add a reference piece

1. Sign in with a curator or admin account.
2. Open `/console/specimens/new`.
3. Enter the craft, provenance, licence, credit line and source details.
4. Upload at least one private reference image.
5. A **different** curator or an admin must verify the draft. You cannot verify your own record.
6. After verification, the piece can appear on the public craft page and in retrieval.

The verification and its audit entry are written together. Curator writes are role-checked on the server; the browser cannot choose its own role.

### Curator: answer a review request

1. Open `/console/reviews`.
2. Open the linked report; curator/admin read access is read-only.
3. Read the evidence and limits.
4. Enter a short note (20–2,000 characters) and submit.

The note is an observation, not a certificate. It is stored with the request and shown to the owner.

### Admin: audit trail

Open `/console/audit`. It shows the latest audit rows for curator and verification actions. Curators who are not admins cannot open this page.

### PWA and offline encyclopedia

1. Run a production build: `npm run build && npm start` (or use a deployment).
2. Open the site in a supported browser and use the browser’s **Install** action.
3. Visit `/crafts` and `/gi` while online so those pages enter the cache.
4. Open `/offline` to see the fallback.

The service worker caches the public shell and public craft/GI pages. It never caches `/inspections`, report images, `/console`, `/account`, `/sign-in` or `/api/`. A page that has never been visited while online falls back to `/offline`.

## Project map

```text
src/app/                 App Router routes and layouts
  (public)/              Public pages: landing, crafts, GI, inspect, reports, offline
  (console)/             Curator and admin screens
  api/v1/                Upload and analysis route handlers
src/features/            Feature components, queries, actions and policies
src/server/              Database schema, auth, AI seams, storage and logging
messages/en.json         Visible UI copy
data/crafts/             Curated craft records
data/specimens/          Specimen manifests and provenance
drizzle/                 Committed SQL migrations
tests/unit/              Vitest tests
tests/e2e/               Playwright tests
docs/                    Architecture, decisions, evaluation, demo and viva notes
docs/screenshots/        Real screenshots of the public pages from a local run
```

Key design pieces:

- `src/server/ai/scoring.ts` computes the band. The model only returns feature observations.
- `src/server/ai/reference-search.ts` performs the bounded pgvector similarity query.
- `src/features/inspections/access-policy.ts` owns owner, guest-token, share-token and curator read rules.
- `src/features/inspections/report-copy.ts` is the shared limits and next-steps source for the screen and print reports.
- `public/sw.js` and `public/manifest.webmanifest` implement the offline public encyclopedia.

## Commands

| Command                      | Purpose                                                             |
| ---------------------------- | ------------------------------------------------------------------- |
| `npm run dev`                | Development server on port 3000                                     |
| `npm run build`              | Production build                                                    |
| `npm start`                  | Run the production build                                            |
| `npm run lint`               | ESLint                                                              |
| `npm run typecheck`          | TypeScript with `tsc --noEmit`                                      |
| `npm test`                   | Unit tests once                                                     |
| `npm run test:watch`         | Unit tests in watch mode                                            |
| `npm run test:e2e`           | Playwright tests; needs a migrated, seeded database and Blob token  |
| `npm run verify-data`        | Check GI/specimen provenance rules                                  |
| `npm run eval -- --validate` | Validate the evaluation dataset contract                            |
| `npm run eval -- --run`      | Run the held-out evaluation (needs data, database, Blob and Gemini) |
| `npm run db:migrate`         | Apply migrations with the direct URL                                |
| `npm run db:seed`            | Seed crafts, features, GI and ODOP records                          |
| `npm run db:generate`        | Generate a migration after a schema change                          |
| `npm run db:studio`          | Open Drizzle Studio                                                 |
| `npm run format`             | Format with Prettier                                                |
| `npm run format:check`       | Check formatting                                                    |

## Build and test

Run these from the project root:

```bash
npm run format:check
npm run typecheck
npm run lint
npm test
npm run build
```

Expected result: formatting passes, no TypeScript or ESLint errors, all unit tests pass, and the production build completes. The current checkout has **114 passing unit tests across 20 files**. Build-time public craft pages use the curated JSON fallback when a database is not reachable; that is expected for a clean build, not a build failure.

Before a demo or submission:

- Confirm `.env.local` is **not** included in the submitted folder or archive.
- Exclude `node_modules/`, `.next/` and local logs; submit the source, `package-lock.json`, migrations, data and docs instead.
- Check that `ADMIN_EMAIL` is either set deliberately or blank.
- Open `/`, `/crafts`, one craft detail, `/gi`, `/inspect`, `/privacy` and `/offline` once.
- If you have a database, run `npm run verify-data` and check `/gi` shows published records rather than the database-unavailable state.
- If you have a Blob token, upload one reference image and verify the private image loads only for a verified specimen.
- Do not claim a held-out accuracy result; the evaluation set is not in this checkout.

## Troubleshooting

**`/gi` says “The register did not answer.”**  
The page is alive but its PostgreSQL query failed. Check `DATABASE_URL`, whether the database is running, and whether migrations and `db:seed` have been applied. Craft pages still use the curated JSON fallback.

**Sign-in or sign-up fails.**  
Check `BETTER_AUTH_URL` and `BETTER_AUTH_SECRET`. The auth URL must match the origin in the browser, including the port. Restart the dev server after changing `.env.local`.

**The console says 403 or shows no pages.**  
The signed-in account is a buyer. Set `ADMIN_EMAIL` before the first sign-up, or promote a curator with the SQL shown above, then sign out and back in.

**An upload fails.**  
Check `BLOB_READ_WRITE_TOKEN` and that the Blob store is private. Both reference and inspection image routes enforce file signatures, EXIF removal and a byte cap.

**The PWA does not register in development.**  
That is intentional. `PwaRegister` only runs in production. Use `npm run build && npm start`.

**Port 3000 is already in use.**  
Start on another port, for example `npm run dev -- -p 3001`, and update `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` to the same origin.

**The build complains about a missing environment variable.**  
`src/env.ts` validates the full environment. Fill the variable in `.env.local`; do not add a skip flag. The CI workflow uses explicit placeholder values for a build-only check.

## Known limitations

- The scoring and quality thresholds are first-pass values, not calibrated on a labelled evaluation set. The report shows the scoring version so a result can be read against the rules that produced it.
- The held-out evaluation is designed and its harness is tested, but it has not been run because `data/eval` has no images or curator labels in this checkout. No accuracy, agreement or false-reassurance number is claimed.
- No real Vercel, Neon or Blob deployment is included. The local build, unit tests and browser checks are real; production migrations, live uploads and a deployed smoke test were not run here.

<details>
<summary>More scope notes</summary>

- The CSP still needs `'unsafe-inline'` for Next.js and the current Tailwind output. Framing, objects, cross-origin forms and non-self connections are blocked.
- The loupe was checked by type/build, not by a full pointer and keyboard interaction sweep.
- There is no role-management screen. Roles are promoted deliberately through SQL, not through a browser field.
- PDF export is the protected print view plus the browser’s Save as PDF. No PDF binary is generated or stored.
- The review queue migration and request/response flow were not exercised against a migrated database in this checkout.
- The PWA manifest and service worker are unit-checked and were served by the production build, but the app was not installed on a physical device and a full offline transition was not exercised. Pages must be visited online once before they can be read offline.
- The interface is English-only. There is no language switcher or second message catalogue.

</details>

## Documentation

- `docs/ARCHITECTURE.md` — system context, data model, routes, inspection engine
- `docs/Parakh_Project_Report.pdf` — final print-ready project report (A4); the editable source is `docs/PROJECT_REPORT.md`
- `docs/DECISIONS.md` — dated architecture and product decisions
- `docs/DEPLOYMENT.md` — Neon/Vercel setup, migration order and smoke test
- `docs/EVALUATION.md` — held-out dataset contract and metrics
- `docs/PROJECT_REPORT.md` — course report
- `docs/DEMO_SCRIPT.md` — short demo storyboard
- `docs/VIVA_NOTES.md` — module notes, checkpoints and fixes
- `docs/DESIGN.md` — design tokens, typography and layout
- `docs/DATA_SOURCES.md` — provenance, sources and licences
- `docs/AI_USAGE.md` — how AI assistance was used and reviewed

## Team

Vikram Singh (roll 47, K2P24MC) and Mohit Chaudhary (roll 45, K2P24MC)  
INT257 Modern Web Application Development
