# Parakh: phase 0 plan

Status: draft for review. Phase 0 produces documents only. No scaffold, dependency install, migration or deployment has been run.

Project: Parakh, an inspection assistant for GI-registered Indian handicrafts.
Team: Vikram Singh (47, K2P24MC), Mohit Chaudhary (45, K2P24MC).
Course: INT257 Modern Web Application Development.
Submission deadline: {{SUBMISSION_DEADLINE}}. Viva: {{VIVA_DATE}}.
Experience: {{MY_EXPERIENCE}}. Hours per week: {{HOURS_PER_WEEK}}.

## 1. Restatement

Parakh is an inspection assistant for buyers of Indian handicrafts. A buyer photographs an object at several angles. The app compares the photos with verified reference specimens, checks the craft's documented features with a vision model, and returns a report of indicators, one band (Consistent, Mixed, Inconsistent, Inconclusive), GI information from a verified database, and next steps. Curators maintain crafts, features, GI records and specimens through a role-gated console with an audit log. Success against the rubric means a complete buyer and curator flow, a responsive and accessible interface, visible Next.js routing and rendering choices, real database and authentication work, a measured performance and deployment story, and a codebase the team can defend in the viva. The three biggest risks are an insufficient licensed reference corpus, false reassurance from the vision model, and scope that outgrows the available hours.

### What earns the marks

| Criterion | Marks | Evidence we will point to |
|---|---|---|
| Functionality | 20 | Sign-up and sign-in, role-gated console, full inspection flow, real reads and writes, no dead buttons |
| User interface | 20 | One design system, usable at 360 px, keyboard operation, deliberate loading and error states, the loupe |
| Viva and presentation | 45 | Small modules, a decisions log, viva notes, a demo the team can explain without reading code |
| Video | 5 | The shot-by-shot script in `docs/DEMO_SCRIPT.md`, recorded in Phase 8 |
| Documentation | 10 | README and `docs/PROJECT_REPORT.md` covering every guideline item |

### Three biggest risks

1. The reference corpus. Four crafts with four specimens each and two angles per specimen is 32 licensed images, each with provenance and a curator check. This is the slowest part of the project and the easiest to fake badly.
2. False reassurance. A vision model can describe a convincing copy as consistent with the references. The false-reassurance rate is the safety metric, not overall accuracy.
3. Time. The plan assumes roughly 8 to 10 hours per person per week for ten weeks. The placeholders above must be filled before the cut list is final.

## 2. Challenges to the plan

### 2.1 The ODOP label does not fit all four crafts

ODOP is a Department for Promotion of Industry and Internal Trade initiative in which each state selects at least one product per district. It is not a synonym for a Geographical Indication. The official record matters:

- The Rajasthan government's answer in Parliament (13 March 2026) states that blue pottery is not an ODOP product in Rajasthan.
- The Jammu and Kashmir entries in the DPIIT product list include Kani shawls for Budgam and Basholi Pashmina for Kathua, not "Kashmir Pashmina" as a district product.
- Channapatna toys appear as an ODOP product for Ramanagara, Karnataka, in the Government e Marketplace ODOP listing. Verify this against the Karnataka state list.
- Banarasi brocade needs the same district-level check in the Uttar Pradesh ODOP list before it carries an ODOP badge.

The product therefore says "GI-registered crafts and ODOP products where the official list includes them". The database stores an ODOP record separately from the GI record, and neither is shown without a source URL and a verification date. This is a small correction now and a serious credibility problem if missed.

### 2.2 The reference corpus is too large for the default scope

The default of four crafts, six specimens per craft and two images per specimen is 48 images. Each needs a licence check, a manifest, a checksum, a curator review and an embedding. We recommend four specimens per craft, 32 images, with six as a stretch. Four specimens still give the retrieval step more than one neighbour and make a margin rule meaningful.

If the corpus is thinner than that, the engine can still run, but the report should say the craft has limited reference coverage. Do not pad the corpus with unlicensed marketplace photos.

### 2.3 A photograph cannot carry the claims the word "authenticity" suggests

The app can compare visible structure, colour, motif and surface. It cannot confirm fibre content, dye chemistry, workshop of origin, the age of an object, or whether a skilled copy was made by hand. The report must say this every time, not in a footnote. The word "authenticity" stays in the project title because the brief uses it; the interface uses "inspection" and "indicators".

### 2.4 Free-tier model use and privacy

Gemini 3.8 Flash and Gemini Embedding 2 have free tiers, confirmed on the pricing page on 14 November 2026. The free tier is recorded as "used to improve our products". University project images are not sensitive, but a real buyer's photographs could be. The privacy page must state this, and the demo should use our own or licensed images. A paid tier or a local model is the correct path for real use.

### 2.5 Platform limits shape the upload flow

Vercel Hobby functions allow 300 seconds and a 4.5 MB request body. Blob storage includes 1 GB. The plan therefore compresses images on the client, accepts at most four images, strips EXIF on the server, and splits the work into a create step and an analyse step. This is not only a workaround; it gives the report page something to stream while the vision call runs.

### 2.6 The team has to defend every abstraction

The project uses embeddings, cosine distance, HNSW, sessions, Server Actions and route handlers. Each one needs a viva answer and a real reason to exist. We will keep the seams to `embedImage`, `analyseWithVision` and `storage`, and avoid extra libraries where the platform already does the job.

### Cut list, in order

Drop these first if hours run short:

1. English-only interface.
2. Google sign-in. Email and password only.
3. Share links. Reports stay private.
4. Admin user management. Keep the curator console and the audit log view.
5. Kashmir Pashmina. Three crafts are easier to photograph and license than four.
6. Four specimens per craft down to three.
7. Loupe grid and synchronised pan. Keep a magnifier and a side-by-side view.
8. Public JSON API beyond crafts and GI records.
9. Confusion matrix. Keep craft accuracy and the false-reassurance rate on a small set.
10. The fourth capture angle. Keep overall, macro and reverse.

Do not cut: authentication, role checks, the inspection flow, the report language rules, provenance checks, the README, deployment, or the viva notes.

## 3. Stack confirmation

| Concern | Decision | Reason |
|---|---|---|
| Framework | Next.js 16.4.6, App Router, React 19.3.1, TypeScript strict | Required by the course; the App Router gives route groups, streaming and Server Actions in one model. |
| Styling | Tailwind CSS 4.3.5 with tokens in CSS | Tokens live with the styles, not in a config file; Tailwind v4 is the scaffold default. |
| Database | PostgreSQL on Neon with the `vector` extension | Managed Postgres with pgvector on a free tier; no separate vector service to explain. |
| ORM | Drizzle ORM 0.45.4 and drizzle-kit 0.31.11 | Typed schema, SQL-shaped migrations, first-class vector columns. |
| Driver | `postgres` 4.1.1 (postgres.js), `prepare: false` | Interactive transactions work; the pooled Neon connection needs `prepare: false`. |
| Auth | Better Auth 1.7.23, email and password | Current Next.js 16 support, a Drizzle adapter, and a role field we control. |
| Storage | Vercel Blob 2.9.0, one private store | Already on Vercel, private stores are supported, one credential. Public reference images are served through a read-only route. |
| Validation | Zod 4.6.7 | One schema language for forms, env, route handlers and model output. |
| Vision | Google Gemini 3.8 Flash through `@google/genai` 3.3.0 | Free tier for image input and structured output; model ID comes from env. |
| Embeddings | Google Gemini Embedding 2 at 512 dimensions | Image input, 512-d output is supported and normalized; one key covers vision and embeddings. |
| Tests | Vitest 5.1.0, Playwright 1.65.1 | Unit tests for scoring and schemas; two end-to-end paths. |
| Quality | ESLint flat config, Prettier 3.10.1, `tsc --noEmit`, GitHub Actions | The checks the course and `knowledge.md` expect. |
| Hosting | Vercel Hobby and Neon free | Non-commercial university project; deployment link and preview deployments. |

### Storage

We use one private Vercel Blob store. Reference images are public content but are read through `GET /api/v1/reference-images/[id]`, which streams the blob with a long-lived immutable cache header. Inspection images are read through an authenticated route with `Cache-Control: private, no-cache`. One store means one token and one access model. The Hobby allowance is 1 GB, so the seed corpus stays small and inspection images are deleted on request; automatic pruning is a Phase 6 task.

Cloudinary was the alternative. It has generous transformations and a free tier, but it adds a second account, a second SDK, and a separate access model for private assets. Vercel Blob is enough for this project.

### Vision and embeddings

Gemini 3.8 Flash is free for input and output at the time of writing. It accepts images and supports structured output. The exact `@google/genai` call is confirmed in Spike B against the installed package, not from memory.

Gemini Embedding 2 accepts images and returns a normalized vector with a configurable dimension. We request 512 dimensions. This replaces the CLIP default in `knowledge.md` for three reasons: one provider and one key for both model calls, no 90 MB ONNX model inside a 300-second function, and 512 dimensions keeps the HNSW index small. The `embedImage` seam keeps a local CLIP implementation as a fallback if the embedding quality is poor on the validation set. That change is logged in `docs/DECISIONS.md`.

The free tier may use inputs to improve the provider's products. The privacy page states this. The project does not send personal data in the demo.

### Database driver

`postgres.js` supports interactive transactions, which the verification workflow and "delete my data" need. The Neon pooled connection runs through PgBouncer, so the client is created with `prepare: false`. Migrations use the direct connection string. The Neon HTTP driver is rejected because it cannot run interactive transactions.

### Versions captured on 14 November 2026

These are the versions `npm view <package> version` returned. They are pinned with `--save-exact`.

| Package | Version | Role |
|---|---|---|
| `next` | 16.4.6 | Framework, from the scaffold |
| `react`, `react-dom` | 19.3.1 | UI runtime, from the scaffold |
| `tailwindcss`, `@tailwindcss/postcss` | 4.3.5 | Styling, from the scaffold |
| `drizzle-orm` | 0.45.4 | Schema and queries |
| `drizzle-kit` | 0.31.11 | Migrations |
| `postgres` | 4.1.1 | Database driver |
| `better-auth` | 1.7.23 | Authentication |
| `zod` | 4.6.7 | Validation |
| `@vercel/blob` | 2.9.0 | Storage |
| `@google/genai` | 3.3.0 | Gemini client |
| `sharp` | 0.35.5 | Decode, orient, strip EXIF, quality metrics |
| `vitest` | 5.1.0 | Unit tests |
| `@playwright/test` | 1.65.1 | End-to-end tests |
| `prettier` | 3.10.1 | Formatting |
| `eslint-config-prettier` | 10.1.8 | Stop ESLint and Prettier fighting |
| `tsx` | 4.23.15 | Run TypeScript scripts |
| `dotenv` | 18.0.10 | Load env for scripts |
| `@types/node` | 24.19.2 | Match the Node 24 runtime |
| `server-only` | 0.0.1 | Guard server modules |

TypeScript and ESLint are installed by the scaffold. The registry latest for TypeScript is 7.0.2, but we will record the scaffold's tested version and upgrade only with a reason. We do not force a toolchain version that Next.js has not tested.

### Scaffold command

Run from the project root, not inside `docs/`:

```bash
npx create-next-app@16.4.6 . \
  --no-agents-md \
  --empty \
  --ts \
  --tailwind \
  --eslint \
  --app \
  --src-dir \
  --import-alias "@/*" \
  --use-npm \
  --disable-git \
  --yes
```

`--no-agents-md` stops Next.js writing `AGENTS.md`. `--empty` avoids the starter landing page and its unused assets. `--disable-git` is used because the folder is not yet a git repository and the student will initialise it deliberately.

After the scaffold, add `agentRules: false` to `next.config.ts` as `knowledge.md` requires. Confirm the key against the bundled Next.js docs before saving. If Next.js writes an `AGENTS.md` or `CLAUDE.md` despite the flag, delete it and tell the team.

### Install commands

Do not run these in Phase 0.

```bash
npm install --save-exact \
  @google/genai@3.3.0 \
  @vercel/blob@2.9.0 \
  better-auth@1.7.23 \
  drizzle-orm@0.45.4 \
  postgres@4.1.1 \
  sharp@0.35.5 \
  zod@4.6.7 \
  server-only@0.0.1

npm install --save-dev --save-exact \
  drizzle-kit@0.31.11 \
  vitest@5.1.0 \
  @playwright/test@1.65.1 \
  prettier@3.10.1 \
  eslint-config-prettier@10.1.8 \
  tsx@4.23.15 \
  dotenv@18.0.10 \
  @types/node@24.19.2
```

`@next/bundle-analyzer` is added in Phase 7. `prettier-plugin-tailwindcss` is skipped until class ordering becomes noisy; it is not needed for correctness.

## 4. Spike plan

Both spikes are run by the team before Phase 1 commits to the design. Each has a timebox of two hours. Neither is committed as production code; the useful parts move into `scripts/` later.

### Spike A: a 512-d image embedding into pgvector

Goal: prove that one image produces a 512-number vector, that the vector stores in Neon, and that a cosine query returns the matching image first.

Steps:

1. Create a Neon free project and a database. Enable the extension with `CREATE EXTENSION IF NOT EXISTS vector;`.
2. Create a throwaway table:

   ```sql
   CREATE TABLE spike_image (
     id text PRIMARY KEY,
     label text NOT NULL,
     embedding vector(512) NOT NULL
   );
   CREATE INDEX spike_image_embedding_idx
     ON spike_image USING hnsw (embedding vector_cosine_ops);
   ```

3. Use three images: a reference, a resized and re-encoded copy of it, and an image of a different craft.
4. Call Gemini Embedding 2 with `outputDimensionality: 512` and an inline image part. Print the length and the L2 norm.
5. Insert the three vectors. Query:

   ```sql
   SELECT label, 1 - (embedding <=> $1::vector) AS similarity
   FROM spike_image
   ORDER BY embedding <=> $1::vector
   LIMIT 3;
   ```

6. Run `EXPLAIN` with `SET enable_seqscan = off`. With three rows the planner will normally choose a sequential scan, so the test of the index is the forced plan, not the default plan.

Pass condition: 512 values, norm 1 within 0.01, the resized copy ranks first with cosine similarity above 0.90, the different craft ranks lower, and the forced plan shows the HNSW index.

Fallback: if Gemini Embedding 2 is unavailable or the quality is poor, run the same spike with local CLIP through `@huggingface/transformers` and `Xenova/clip-vit-base-patch32`, which also returns 512 dimensions. If HNSW is not chosen, the query still returns correct results; keep the index and repeat the plan check with a larger corpus in Phase 7.

What it proves: the vector dimension, normalization, the cosine operator, the Drizzle column type and the HNSW syntax are real in the installed versions rather than remembered.

### Spike B: vision output that survives Zod

Goal: prove that the vision model can read two photos and a feature checklist and return JSON that passes a strict schema without inventing GI facts.

Steps:

1. Get a free Google AI Studio key. Put it in `.env.local`; do not paste it into chat or commit it.
2. Pick two images from the licensed set or our own photographs, plus a three-feature checklist for one craft. Include one feature the photos cannot show.
3. Prompt the model with: the craft name, the feature IDs and descriptions, the photo angles, and the rules. Require JSON only. Do not offer a band or a GI field in the schema.
4. Parse with the Zod schema in `docs/ARCHITECTURE.md`. On failure, retry once with the validation error appended. On the second failure, mark every feature `not_assessable`.
5. Record latency, token usage, the raw JSON and the parsed result.

Pass condition: the first or repaired reply parses; every `featureId` exists in the checklist; the unshowable feature is `not_assessable`; no observation contains "genuine", "fake", "authentic" or a GI number; no field outside the schema; latency under 30 seconds.

Fallback: try `gemini-3.6-flash`, then `gemini-3.5-flash-lite`. If structured output remains unreliable, use JSON mode plus Zod and one repair, then move to another provider behind the same `analyseWithVision` seam. A paid provider is not adopted without a decision entry.

What it proves: the prompt contract, the schema, the repair path and the model's willingness to say "could not be assessed".

## 5. Repository and documentation setup

### Initial file tree

```text
.
├── .agents/skills/                 fifteen project skills
├── .github/workflows/ci.yml        lint, typecheck, test, verify-data
├── .env.example
├── .gitignore
├── README.md
├── CHANGELOG.md
├── knowledge.md
├── next.config.ts
├── package.json
├── package-lock.json
├── postcss.config.mjs
├── tsconfig.json
├── eslint.config.mjs
├── drizzle.config.ts
├── vitest.config.mts
├── playwright.config.ts
├── data/
│   ├── crafts.json
│   ├── features.json
│   ├── gi-records.json
│   ├── odop-records.json
│   └── specimens/<craft>/<specimen-id>.json
├── docs/
│   ├── PLAN.md
│   ├── DECISIONS.md
│   ├── ARCHITECTURE.md
│   ├── DESIGN.md
│   ├── DATA_SOURCES.md
│   ├── EVALUATION.md
│   ├── VIVA_NOTES.md
│   ├── DEMO_SCRIPT.md
│   └── PROJECT_REPORT.md
├── drizzle/                        migrations and meta
├── public/
├── scripts/
│   ├── seed.ts
│   ├── verify-data.ts
│   └── embed-references.ts
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   ├── (auth)/
│   │   ├── (app)/
│   │   ├── (console)/
│   │   └── api/v1/
│   ├── features/
│   │   ├── inspections/
│   │   ├── crafts/
│   │   ├── specimens/
│   │   ├── gi/
│   │   └── accounts/
│   ├── server/
│   │   ├── db/
│   │   ├── auth/
│   │   ├── ai/
│   │   └── storage/
│   ├── lib/
│   ├── styles/
│   ├── env.ts
│   └── proxy.ts
└── tests/
    ├── unit/
    ├── e2e/
    └── fixtures/
```

The tree is a target, not a checklist. A feature folder owns only the files it needs.

### `.gitignore`

```gitignore
# dependencies
node_modules/

# Next.js output
.next/
out/
build/
dist/
next-env.d.ts

# tests and coverage
coverage/
playwright-report/
test-results/

# local environment (never commit secrets)
.env
.env.*
!.env.example

# tooling and editors
.vercel/
.freebuff/
.idea/
.vscode/
*.tsbuildinfo
*.log
npm-debug.log*
.DS_Store
Thumbs.db

# raw reference images and permission letters stay out of git
data/reference/
data/private/
```

`drizzle/` is committed. The image manifests under `data/specimens/` are committed; the images themselves live in Blob storage.

### `.env.example`

```dotenv
# NODE_ENV is set by Next.js; it is not configured here.

# Postgres on Neon. Use the pooled connection string for the app.
DATABASE_URL=""

# Use the direct connection string for drizzle-kit migrations.
DATABASE_URL_UNPOOLED=""

# Better Auth signing secret. Generate with: openssl rand -base64 32
BETTER_AUTH_SECRET=""

# Better Auth base URL. Local development uses port 3000.
BETTER_AUTH_URL="http://localhost:3000"

# Google AI Studio key. Free tier. Never expose this to the browser.
GEMINI_API_KEY=""

# Vision model ID for the inspection call.
VISION_MODEL="gemini-3.8-flash"

# Embedding model ID for reference and inspection images.
EMBEDDING_MODEL="gemini-embedding-2"

# Embedding size. Must match the vector column in Phase 1.
EMBEDDING_DIMENSIONS="512"

# Vercel Blob token for the private reference and inspection store.
BLOB_READ_WRITE_TOKEN=""

# Public app URL, used for metadata and share links.
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

Every variable is parsed once in `src/env.ts` with Zod. A missing or malformed variable fails at startup with its name. Validation is strict: there is no `SKIP_ENV_VALIDATION` escape hatch. CI supplies explicit dummy values.

### GitHub Actions skeleton

```yaml
name: ci

on:
  push:
    branches: [main]
  pull_request:

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm test
      - run: npm run verify-data
```

The build job is added in Phase 7, when a Neon branch and a Blob token exist for CI. It will run migrations and the seed against that branch before `npm run build`. A build without a database cannot generate the static craft pages, so a dummy environment is not a useful check.

### `package.json` scripts

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint .",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "verify-data": "tsx scripts/verify-data.ts",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:seed": "tsx scripts/seed.ts",
    "db:studio": "drizzle-kit studio",
    "format": "prettier --write .",
    "format:check": "prettier --check ."
  }
}
```

`db:push` is omitted on purpose. Migrations are generated and reviewed; nothing is pushed straight at a database.

### First five commits

1. `chore: add project knowledge and agent skills`
   Files: `knowledge.md`, `02_SKILLS_GUIDE.md`, `.agents/skills/`.
2. `docs: add phase 0 plan, scope and risk register`
   Files: `docs/PLAN.md`.
3. `docs: record stack, storage and model decisions`
   Files: `docs/DECISIONS.md`.
4. `docs: add data model, route map and engine design`
   Files: `docs/ARCHITECTURE.md`.
5. `docs: add design plan and reference data sources`
   Files: `docs/DESIGN.md`, `docs/DATA_SOURCES.md`.

`.gitignore` and `.env.example` are created in Phase 0b and committed before the scaffold, as a separate setup commit. Initialise git first with `git init -b main`. Do not commit yet.

## 6. Risk register

| Risk | Likelihood | Impact | Mitigation | Early warning |
|---|---|---|---|---|
| Not enough licensed reference images | High | High | Start with four specimens per craft; use museum open access and our own photos; written permission from one emporium; drop to three crafts if needed | Fewer than two images per specimen after two weeks |
| Vision model gives false reassurance | Medium | High | Strict schema, checklist, `not_assessable`, deterministic scoring, lookalike evaluation, report language rules | Lookalikes banded Consistent above 10 percent |
| Free-tier limits or model deprecation | Medium | Medium | Model IDs in env; one seam per provider; Spike B records the exact model; fallback to another Gemini model | 429 responses or a model removed from the list |
| Scope exceeds available hours | High | High | Cut list; one phase at a time; no optional extras until Phase 8 | A phase slips by more than one week |
| Function timeout or body limit | Low | Medium | Client compression, four images, 4.5 MB body check, 300 s Hobby limit, two-step analysis | Upload fails at the edge with 413 |
| Blob storage cap (1 GB) | Medium | Medium | Small corpus, WebP output, delete on request, retention plan | Blob usage above 70 percent |
| GI or ODOP facts wrong | Medium | High | Publish only records with a source URL and verification date; curator review; `verify-data` fails incomplete records | A publishable record with a null source |
| Buyer reaches a curator action | Low | High | Role checks in the DAL and every action, not only `proxy.ts`; tests | A 200 response from a console action for a buyer |
| User photos leak or persist too long | Medium | High | Private store, authorised route, EXIF strip, delete-on-request, privacy page, no image paths in logs | A blob URL without an auth check |
| Migration drift between local and production | Medium | Medium | Generated migrations, reviewed SQL, direct URL for migrations, Neon branch test | Schema diff or a failed migration |
| Team cannot explain an abstraction | Medium | High | Viva checkpoint each phase, `docs/VIVA_NOTES.md`, keep seams to three, teach-back before submission | A module with no viva note |
| ODOP badge applied to a non-ODOP craft | Medium | High | Separate ODOP table, source URL and date, no badge without a record | A craft page with an ODOP label but no source |

## 7. Questions for you

1. What are the real submission deadline, viva date and hours per week for each of you? The cut list depends on them.
2. How comfortable are you with TypeScript, Next.js App Router and SQL? This sets how much explanation goes into `docs/VIVA_NOTES.md` and how small the first commits should be.
3. Will you create a free Google AI Studio key now? It is needed for both spikes. Do not paste it into chat; put it in `.env.local` when the project exists.
4. Do you have access to physical pieces or an emporium or cooperative that will let us photograph them? This is the difference between a weak corpus and a defensible one.
5. Should we keep all four crafts at four specimens each, or drop Kashmir Pashmina to three crafts and use the time for better references and evaluation?
6. The brief says "ODOP" but the official lists do not cover all four crafts. Is it acceptable to present the product as "GI-registered crafts, with ODOP products where the official list includes them"? This is the honest framing, and it changes the UI copy and the data model.

## 8. What Phase 0 does not decide

- The exact Next.js cache API calls. The bundled docs in `node_modules/next/dist/docs/` are read in Phase 0b before any route is written.
- The exact Gemini request shape. Spike B confirms it against `@google/genai@3.3.0` types.
- The final scoring thresholds. The config in `docs/ARCHITECTURE.md` is a first draft, calibrated in Phase 5 on a validation split.
- The final reference image list. Phase 1 fills the manifests and `docs/DATA_SOURCES.md`.
