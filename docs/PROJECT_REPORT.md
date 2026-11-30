<div class="cover">

<p class="cover-kicker">INT257 · Modern Web Application Development</p>

# Parakh

<p class="cover-subtitle">Photograph-based inspection notes for Indian handicrafts</p>

<p class="cover-note">A web application that compares visible details with verified reference pieces and states the limits of photographic evidence.</p>

<table class="cover-meta">
<tr><th>Submitted by</th><td>Vikram Singh (Roll 47, K2P24MC)<br>Mohit Chaudhary (Roll 45, K2P24MC)</td></tr>
<tr><th>Course</th><td>INT257 Modern Web Application Development</td></tr>
<tr><th>Submission date</th><td>30 November 2026</td></tr>
<tr><th>Project type</th><td>Full-stack web application</td></tr>
</table>

</div>

<div class="page-break"></div>

## Declaration

We declare that this project report and the accompanying application are our own work. We have acknowledged the sources, libraries, datasets and reference material used in the project. AI assistance was used for planning, drafting, implementation support and documentation review; its role and the checks applied to it are recorded in `docs/AI_USAGE.md`. We remain responsible for the code, the data and every claim in this report.

| Name | Roll number | Signature | Date |
| --- | --- | --- | --- |
| Vikram Singh | 47, K2P24MC |  | 30 November 2026 |
| Mohit Chaudhary | 45, K2P24MC |  | 30 November 2026 |

## Acknowledgement

We thank our course faculty for the project brief and for the emphasis on building a complete, testable web application rather than a visual prototype. We also acknowledge the open documentation of Next.js, Better Auth, Drizzle ORM, PostgreSQL, pgvector, Vercel Blob and Google Gemini, which we checked while implementing the system. The landing photograph is a licensed reference image credited in the application and in `docs/DATA_SOURCES.md`; it is not presented as a verified specimen.

<div class="page-break"></div>

## Abstract

Parakh is an inspection assistant for Indian handicrafts. A buyer photographs an object from several angles and receives a report that compares the visible features with curator-verified reference pieces. The report contains a small set of feature observations, one calculated band, the nearest references, the relevant Geographical Indication (GI) record, next steps and a clear statement of what a photograph cannot establish.

The project addresses a narrow but practical problem. GI registration protects a craft name; it does not prove that a particular object was made by an authorised producer. A buyer often has a seller's claim and a few photographs, while the details that distinguish a handmade piece — a supplementary weft on the reverse, a selvedge, a border construction — are easy to miss. Parakh does not try to turn photographs into a certificate. It makes the visible evidence easier to inspect and refuses to overstate it.

The application is built with Next.js 16, React 19, TypeScript, Tailwind CSS, PostgreSQL with pgvector, Drizzle ORM, Better Auth, private Vercel Blob storage and the Gemini API. It includes a public craft and GI register, a buyer capture and report flow, read-only sharing, history and deletion, a curator console with provenance and four-eyes verification, an audit log, a print-quality report that can be saved as PDF, a curator review queue and an installable offline encyclopedia. A held-out evaluation harness and metric tests are included, but no labelled evaluation dataset is present in this submission, so the report makes no visual-accuracy claim.

## Table of contents

1. Introduction
2. Background and design principles
3. System analysis and design
4. Implementation
5. Testing and verification
6. Results and discussion
7. Limitations and future work
8. Conclusion
9. References
10. Appendix A — Local setup
11. Appendix B — Submission checks

<div class="page-break"></div>

## 1. Introduction

### 1.1 Context

Indian handicrafts are sold through a mixture of local workshops, emporia, exhibitions and online marketplaces. Geographical Indication registration gives a craft name legal protection in a defined region, but the registration is about the registered good, not about every object offered under that name. A buyer examining a textile or craft object usually has three sources of information: the seller's description, the price and what can be seen in a photograph.

Photographs are useful. They can show a weave structure, a print registration, a border, a finish or a label. They cannot show fibre composition, dye chemistry, the metal content of a zari thread, the workshop, the maker, the age or the legal chain of custody. A responsible inspection tool should make that distinction visible rather than hiding it behind a single “authentic” or “fake” answer.

### 1.2 Problem statement

Build a web application that helps a buyer inspect the visible details of a handicraft against verified reference pieces, while keeping the result honest about the limits of photographic evidence. The application must support a complete workflow: capture, validation, retrieval, bounded visual analysis, a readable report, sharing, curator verification and a public reference register.

The system should also demonstrate the practical concerns of a modern web application: authentication, role-based authorization, private file storage, database transactions, input validation, error handling, accessibility, performance and a deployment path.

### 1.3 Objectives

1. Build a complete Next.js application with public, guest-accessible, authenticated and role-gated areas.
2. Ask for the photograph angles that actually distinguish one craft from its nearest neighbour.
3. Validate every upload on the server: file signature, size, EXIF removal, dimensions and image quality.
4. Store reference and inspection images privately and enforce ownership or share-token access on every read.
5. Retrieve visually similar verified references with pgvector and a per-craft margin rule.
6. Use a vision model only to describe a fixed checklist of visible features, never to choose the final band.
7. Calculate the band and confidence with a pure, versioned scoring function that can be tested and explained.
8. Give curators a provenance-first workflow with a second-person verification rule and an audit trail.
9. Make the limits of the report explicit on screen, in the print view and in the offline experience.
10. Record what was tested and what was not, rather than presenting an unrun evaluation as a result.

### 1.4 Scope

The reference register covers four craft traditions: Banarasi brocade, Kanchipuram silk, Pashmina and Bagru hand block print. The application supports the inspection journey, the curator register, GI provenance, reference-image verification, sharing, printing and an offline public encyclopedia.

The application does not process payments, ship goods, verify a seller's identity, authenticate a physical GI tag, test fibre or dye, or issue a certificate. These are product boundaries, not missing screens.

## 2. Background and design principles

### 2.1 Why a photograph is not a certificate

A photograph records reflected light. It can preserve a pattern, a surface texture and a construction detail, but it cannot establish the material composition or the history of an object. A convincing visual match can still be a copy, and a poorly lit photograph of a genuine piece can look inconsistent. The report therefore uses four bands instead of a binary verdict:

- **Consistent with the nearest references** — the visible features and the nearest references mostly agree.
- **Mixed signals** — some visible features agree and some do not.
- **Conflicts with the nearest references** — the visible features conflict with the nearest references.
- **Not enough visible evidence** — the supplied views are too thin for a firm comparison.

Each band is a statement about the photographs, not about the object's legal status.

### 2.2 Design principles

**Evidence before reassurance.** The report shows the feature observations and the limits beside the band. It does not hide uncertainty in small print.

**The model describes; the code decides.** The vision model receives a fixed feature checklist and returns structured observations. A pure function applies versioned thresholds to the similarity, coverage and indicator weights. The model has no field for a band, a GI number or an authenticity claim.

**Private by default.** Inspection images and reports are not public assets. Sharing is off until the owner creates a read-only link. Curator reads are role-checked on the server.

**Provenance is a gate.** A reference piece appears publicly only after its source, licence, credit line and images pass verification. A GI record is publishable only with an official source and a checked date.

**A small system that can be defended.** The project uses a single Next.js deployment and a small set of external services. Each boundary has a reason, a test and a stated limitation.

## 3. System analysis and design

### 3.1 Actors and use cases

| Actor | Main use cases |
| --- | --- |
| Guest buyer | Capture an inspection, view the report, open an enabled share link, read the public register |
| Signed-in buyer | Keep inspection history, request a curator review, manage sharing and deletion |
| Curator | Create and edit craft/GI records, create specimen drafts, upload private reference images, verify another curator's record, answer review requests |
| Admin | Perform curator actions and read the audit log |

### 3.2 Architecture

Parakh is one Next.js application. Public pages and the signed-in shell are server components. Mutations use Server Actions, except multipart uploads and the longer analysis call, which use route handlers. Better Auth owns identity. PostgreSQL stores durable facts. Vercel Blob stores image bytes. Gemini is accessed through two server-side seams: `embedImage()` and `analyseWithVision()`.

```text
Browser
  │  HTTPS
  ▼
Next.js App Router
  ├── Public pages and report views
  ├── Server Actions (forms, sharing, review, curator writes)
  ├── Route handlers (uploads, analysis, private images)
  ├── Better Auth session and role checks
  ├── Drizzle ORM ──────────────► PostgreSQL + pgvector
  ├── Private Blob client ──────► Vercel Blob
  └── AI seams ─────────────────► Gemini embedding + vision
```

The application has no separate backend service. The server is the authorization boundary; `src/proxy.ts` only redirects a visitor without a session cookie and is not treated as security.

### 3.3 Data model

The main tables are:

| Group | Tables | Purpose |
| --- | --- | --- |
| Identity | `user`, `session`, `account`, `verification` | Better Auth sessions and accounts |
| Craft register | `craft`, `feature`, `gi_record`, `odop_record` | Craft text, visible-feature checklist and provenance records |
| Reference corpus | `specimen`, `reference_image` | Curator-created reference objects and private image embeddings |
| Inspection | `inspection`, `inspection_image`, `inspection_match`, `inspection_indicator` | Owner or guest inspection, stored views, nearest-reference matches and feature observations |
| Review and audit | `inspection_review`, `audit_log`, `rate_limit` | Curator notes, curator action history and fixed-window limits |

The schema is split across `src/server/db/schema/`. Migrations are committed in `drizzle/`; the latest review migration is `drizzle/0005_inspection-review.sql`. The app uses the pooled Neon connection string at runtime and the direct URL only for migrations.

### 3.4 Routes

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Landing page and register summary |
| `/crafts`, `/crafts/[slug]` | Public | Craft register and verified reference pieces |
| `/gi` | Public | Published GI records and search |
| `/inspect` | Public | Buyer capture journey |
| `/inspections` | Guest token or session | Inspection history |
| `/inspections/[id]` | Owner, guest token, enabled share token, curator or admin | Report, sharing, deletion and review request |
| `/inspections/[id]/print` | Same as report | Print-quality report; browser Save as PDF |
| `/console/*` | Curator or admin | Craft, GI, specimen and review workflows |
| `/console/audit` | Admin | Audit log |
| `/offline` | Public | Offline encyclopedia fallback |

### 3.5 Security model

- Passwords are handled by Better Auth; the application never stores a plaintext password.
- Roles are server-owned. A browser cannot submit a role, and there is no public role form.
- Every private page, query and Server Action checks the session or role on the server. A layout guard is not the only check.
- Inspection access is a pure decision over owner id, guest-token hash, share state and share token. The page, image route and analysis route use the same policy.
- Uploads check magic bytes, enforce a streamed byte cap, re-encode with `sharp` to remove EXIF and enforce dimensions.
- Private images are served only through authenticated routes. The Blob store is private.
- Mutation routes check the request origin. Unexpected failures log a reference id and return a safe message.
- The CSP restricts framing, objects, cross-origin forms and non-self connections. It still allows inline scripts and styles for the current Next.js and Tailwind output; a nonce policy is future work.

## 4. Implementation

### 4.1 Buyer capture and report

The browser compresses each photograph before upload. `POST /api/v1/inspections` checks the origin, quota, signature, byte cap, EXIF removal and quality. It embeds the accepted images, searches verified references, applies the craft margin rule, stores private images and inserts the inspection, images and matches in one database transaction.

The report renders the band and limits first, then streams the indicator list, stored photographs, loupe and nearest references behind `Suspense`. The owner can create a read-only share link, delete the inspection or ask a curator to review a completed report. A guest can run one inspection per day; an account keeps history and raises the allowance.

### 4.2 Retrieval and scoring

The retrieval query in `src/server/ai/reference-search.ts` limits candidate vectors in a CTE before joining verified specimen and craft rows, so the HNSW index can be used before the joins. Cosine distance is converted to similarity in SQL. `src/server/ai/similarity.ts` aggregates matches per craft and refuses to name a craft when the best similarity or the margin over the runner-up is too low.

`src/server/ai/scoring.ts` is the only place that selects a band. Its inputs are the craft result, the weighted indicator verdicts and the image-quality result. The thresholds and the version live in `scoring-config.ts`; every inspection stores the scoring version and model ids. A “consistent” result is a comparison with the nearest references, not a certificate.

### 4.3 Vision boundary

The vision schema in `src/server/ai/vision-schema.ts` contains a schema version and a bounded indicator list. Each indicator has a known feature id, a verdict, a confidence and an observation capped at 280 characters. There is no band, GI fact or seller judgement in the schema. After parsing, the server checks known features, duplicate ids and forbidden conclusion language. A validation failure gets one repair request; a second failure becomes one `not_assessable` indicator per feature. The report stays honest rather than inventing evidence.

### 4.4 Curator workflow

A curator creates a draft specimen with source, licence and credit information and uploads at least one private reference image. The upload route validates the file, strips metadata, embeds it on the server and stores it privately. A different curator or an administrator verifies the draft. The verification action uses a pure state machine and a conditional database update inside a transaction that also writes the audit row. A creator cannot verify their own record, and an administrator is not exempt from the four-eyes rule.

### 4.5 Report, PDF and expert review

The screen report and the print route share their limits and next-step copy through `getReportLocaleCopy()`. The print view uses the same access check and components as the screen report. It is an HTML print view; the browser's Print dialog produces the PDF. No PDF binary is stored by the server.

An owner can request one curator note on a completed inspection. The request is unique per inspection and uses `onConflictDoNothing()` to prevent a double submit. A curator or administrator answers from `/console/reviews`; the note and its audit row are written together. The note does not change the calculated band.

### 4.6 Offline encyclopedia

`public/manifest.webmanifest` provides install metadata and icons. `public/sw.js` precaches the public shell, `/crafts`, `/gi` and `/offline`, serves public navigations network-first with a cache fallback and caches built static assets. It explicitly ignores `/api/`, `/console`, `/inspections`, `/account` and `/sign-in`, so private reports and curator tools are never served from the shared cache. The service worker registers only in production. A public page must be visited once while online before it is available offline.

### 4.7 Interface and accessibility

The interface uses a paper-and-ink palette, a serif display face and restrained rules. The capture page labels required and optional views and reports progress as text, not only a progress bar. The report uses a definition list for confidence and band reasons, labelled sections and text alternatives for images. The loupe is keyboard-operable and states that it is a viewing aid, not a measurement. The submission is English-only; there is no language switcher.

## 5. Testing and verification

### 5.1 Automated checks

The final submission checks were run from the project root:

| Check | Command | Result |
| --- | --- | --- |
| Formatting | `npm run format:check` | Passed |
| TypeScript | `npm run typecheck` | Passed |
| Lint | `npm run lint` | Passed |
| Unit tests | `npm test` | 20 files, 114 tests passed |
| Production build | `npm run build` | Passed |

The unit suite covers the specimen state machine, GI source rules, optional specimen fields, role checks, inspection access, public-GI serialization, image signatures and EXIF handling, the quality gate, scoring, the craft margin rule, the one-repair vision path, evaluation metric arithmetic, English copy safety, shared print limits, the review schema and PWA boundaries. The tests do not require a database or paid provider call.

### 5.2 Public route smoke test

A production server was started with placeholder build variables and the public routes were checked over HTTP:

| Route | Status |
| --- | --- |
| `/` | 200 |
| `/crafts` | 200 |
| `/crafts/banarasi-brocade` | 200 |
| `/gi` | 200, database-unavailable state without Postgres |
| `/inspect` | 200 |
| `/privacy` | 200 |
| `/offline` | 200 |
| `/manifest.webmanifest` | 200, `application/manifest+json` |
| `/sw.js` | 200, JavaScript |

The English shell was checked in Chromium: `lang="en"`, no language switcher and no Hindi copy. The production build restored static/ISR markers for `/`, `/crafts` and `/crafts/[slug]` after the locale cookie was removed.

### 5.3 What was not run

The following require services or a device that are not present in this checkout:

- a real Neon/Postgres migration and seed;
- a real Gemini embedding or vision call;
- a private Vercel Blob upload;
- the full Playwright inspection flow and the report axe assertion;
- a real Vercel deployment and post-deploy smoke test;
- a physical-device PWA install and a full offline transition;
- a held-out evaluation, because `data/eval` has no labelled images.

These are reported as limitations, not as passes.

## 6. Results and discussion

### 6.1 Functional outcome

The project delivers the complete path from public register to buyer capture, report, share/print, curator verification and review. The public pages remain usable without a database by falling back to the curated craft files; `/gi`, auth and uploads require the configured services. The report is readable without JavaScript for its server-rendered content, and the print view keeps the same limits statement as the screen report.

### 6.2 Security and privacy outcome

The sensitive paths are server-checked. Private inspection images are not public URLs. The analysis route is owner-only. A curator can read a report for review but cannot edit or delete it. The reference corpus is filtered to verified specimens. Uploads are normalized and capped. The remaining security gap is the inline-script allowance in the CSP; it is documented rather than hidden.

### 6.3 Performance

The application uses inline CSS, static/ISR public craft pages, narrow cache tags and a candidate-first similarity query. The measured local Lighthouse and PGlite results are recorded in `docs/DEPLOYMENT.md` and `docs/VIVA_NOTES.md`; they are local lab evidence, not a Neon benchmark or a production guarantee.

### 6.4 What the project demonstrates

The project demonstrates a complete full-stack workflow: schema and migrations, authentication and roles, server-side authorization, private object storage, image validation, vector retrieval, bounded model output, deterministic scoring, streaming server components, accessible forms and reports, database-backed rate limiting, provenance gates, tests, CI and deployment documentation.

## 7. Limitations and future work

### 7.1 Evidence limits

There is no labelled held-out image set, so no accuracy, indicator-agreement or false-reassurance result is claimed. The scoring and quality thresholds are first-pass values, not calibrated values. The reference corpus is small and covers four crafts. The evaluation harness accepts one image per case, while the live flow asks for several views; a single-image run is therefore a different and usually harder task.

### 7.2 Product limits

Parakh does not verify a seller, authenticate a GI tag, test fibre or dye, date an object or provide a valuation. Those are not missing prompts; they are outside what a photograph can establish. The GI card explains that a registration is a legal record about a registered good, not proof about a particular object.

### 7.3 Technical limits

The CSP still requires `'unsafe-inline'` for the current Next.js and Tailwind output. `npm audit` reports advisories whose remaining fixes require breaking downgrades; they were not forced. The full browser E2E inspection flow needs a migrated database and a private Blob token. The review queue migration and request/response flow were not exercised against a live database in this checkout. The PWA was not installed on a physical device.

### 7.4 Future work

1. Collect a source-diverse, object-level held-out set with curator labels and a separate validation split.
2. Run multi-angle evaluation and report per-craft results with confidence intervals.
3. Calibrate thresholds only on validation data, never on the held-out set.
4. Run a production-like Neon query plan and Blob-store smoke test.
5. Add a nonce-based CSP and remove the inline-script allowance.
6. Add a role-management screen with an audited promotion workflow.
7. Add queueing and status polling for longer analyses before increasing traffic.

## 8. Conclusion

Parakh treats a photograph as evidence to inspect, not as a certificate to issue. The application combines a curator-verified reference corpus, private image handling, vector retrieval, a bounded vision call and deterministic scoring into a report that can explain its band and its limits. The project also shows the surrounding engineering: authentication and roles, authorization checks on every boundary, transactions and audit rows, provenance gates, accessible UI, tests, a production build and an honest list of what remains unverified.

The most important result is not a claimed accuracy number. It is a working, defensible pipeline whose output refuses to overstate what the photographs show. The evaluation harness and the documented limitations provide a clear next step: measure the system on a proper held-out set before making any claim about visual accuracy.

## 9. References

- Next.js documentation, <https://nextjs.org/docs>. APIs were checked against the installed package documentation under `node_modules/next/dist/docs/`.
- Better Auth documentation, <https://www.better-auth.com/docs>. Used for the Drizzle adapter and Next.js cookie handling.
- Drizzle ORM documentation, <https://orm.drizzle.team/docs>. Used for schema, transactions and pgvector columns.
- PostgreSQL documentation, <https://www.postgresql.org/docs/>. Used for constraints, indexes and transactional behaviour.
- pgvector documentation, <https://github.com/pgvector/pgvector>. Used for vector columns, cosine distance and HNSW indexes.
- Google AI for Developers, Gemini API documentation, <https://ai.google.dev/gemini-api/docs>. Used for embeddings and structured output.
- Vercel Blob documentation, <https://vercel.com/docs/storage/vercel-blob>. Used for private object storage.
- Project records: `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/EVALUATION.md`, `docs/DEPLOYMENT.md`, `docs/AI_USAGE.md` and `docs/VIVA_NOTES.md`.

## 10. Appendix A — Local setup

```bash
npm install
cp .env.example .env.local
# Fill DATABASE_URL, DATABASE_URL_UNPOOLED, BETTER_AUTH_SECRET,
# GEMINI_API_KEY, BLOB_READ_WRITE_TOKEN and the model settings.
npm run db:migrate
npm run db:seed
npm run verify-data
npm run dev
```

Open <http://localhost:3000>. Set `ADMIN_EMAIL` before the first sign-up if that account should become an admin. A curator can be promoted deliberately with:

```sql
update "user" set role = 'curator' where email = 'person@example.com';
```

## 11. Appendix B — Submission checks

```bash
npm run format:check
npm run typecheck
npm run lint
npm test
npm run build
```

The current checkout passes all five. The submission archive should not contain `.env.local`, `node_modules/`, `.next/` or local logs. The detailed setup, usage and troubleshooting guide is in `README.md`.

<div class="page-break"></div>

<div class="end-note">
<p><strong>End of report</strong></p>
<p>Parakh · INT257 Modern Web Application Development · 30 November 2026</p>
</div>
