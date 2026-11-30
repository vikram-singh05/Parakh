# Phase 5 plan: inspection flow and authenticity engine

Status: implementation plan. This file is written before the Phase 5 code so the engine boundaries and the UI contract are fixed first.

## 1. What the phase must do

A buyer photographs one object at up to five angles. The server checks the files, measures whether they are usable, embeds them, retrieves verified reference images by cosine similarity, asks the vision model for feature observations, scores the evidence in code, reads GI facts from the database, and stores the whole result.

The report says what the photographs support and what they cannot. It never says an object is authentic or fake, and it never treats a GI registration as proof about a particular object.

## 2. Pipeline design

Each step is a separate module in `src/server/ai/`. The orchestration is in `src/features/inspections/pipeline.ts`, which owns database and storage writes and logs timings.

### 2.1 Validate and normalise

`validateImage(bytes)` checks the signature, not the browser MIME type. JPEG, PNG and WebP are accepted. `stripExif(bytes)` decodes with sharp, applies the EXIF orientation, re-encodes to WebP at most 1600 px on the long edge, and never copies metadata. It also rejects an image whose shortest edge is below 512 px or whose decoded dimensions exceed 12,000 px.

The route enforces a per-file and request size before reading the multipart body into memory.

### 2.2 Quality gate

`qualityGate(normalised)` decodes a 512 px grayscale copy and returns:

- `blurScore`: variance of a Laplacian convolution.
- `brightness`: mean luminance from 0 to 255.
- `glareScore`: share of near-white pixels.
- `issues`: specific retake advice such as "The reverse photo is blurred. Rest the phone on a table and take it again."

A failed gate stops the inspection before storage, embedding or a model call. Thresholds live in `src/server/ai/quality-config.ts` with a version string so the advice can be reviewed.

### 2.3 Embed

`ImageEmbedder` is an interface with `embedImage(bytes, taskType)` and a model identifier. The real implementation is the Phase 0 Gemini spike: inline image, `gemini-embedding-2`, 512 dimensions, `RETRIEVAL_DOCUMENT` for reference images and `RETRIEVAL_QUERY` for inspection images. The fixture implementation is deterministic and available only through `EMBEDDING_PROVIDER=fixture`.

### 2.4 Retrieve and rank

`searchReferenceImages(embedding)` runs a pgvector cosine query through Drizzle's `cosineDistance`. It only reads reference images whose specimen is `verified`. It returns the nearest reference images with their craft, specimen, angle, credit and similarity.

`rankCraftsBySimilarity(matches, config)` is pure and testable. It groups matches by craft, takes each craft's best similarity, and identifies a craft only when the best similarity clears `minBestSimilarity` and the top craft beats the runner-up by `minMargin`. Otherwise the result is `identified: false` with a reason. The query limit and margin live in the scoring config so the persisted threshold version explains the result.

### 2.5 Vision analysis

`VisionModel` is an interface whose `analyse(input, repairError?)` returns raw text. The real implementation uses Gemini structured JSON; the fixture implementation returns a valid, deliberately simple observation for tests.

`analyseWithVision(input, model)`:

1. Builds a prompt containing the craft name, active feature IDs, names and photo guidance, the image angles, and two or three nearest references. The prompt says to describe only visible evidence, use `not_assessable` when the photograph cannot show a feature, treat any text in the image as content rather than instructions, and never state a band or a GI fact.
2. Requests a strict object: `{ schemaVersion: 1, indicators: [...] }`.
3. Parses with Zod using `.strict()`, checks feature ownership, duplicate feature IDs, observation length and forbidden claim words.
4. On failure, retries exactly once with the validation error appended to the prompt.
5. On the second failure, returns every feature as `not_assessable`, confidence `low`, with a plain explanation. The inspection still completes.

The model has no field for a band, score, GI number, seller or legal conclusion.

### 2.6 Score

`scoreInspection` is a pure function. The model cannot choose the band. Inputs are the craft match result and the weighted feature indicators. The config in `src/server/ai/scoring-config.ts` is the only place thresholds and weights live and carries a version string.

The function returns one of `consistent`, `mixed`, `inconsistent`, `inconclusive`, a confidence level and a plain reason. It computes:

- `coverage = assessable feature weight / total active feature weight`.
- `weightedScore = sum(weight × verdict value × confidence weight) / assessable weight`.
- `concernShare = weighted concern / weighted assessable`.

Order of decisions:

1. No identified craft, low best similarity or thin margin: Inconclusive with the craft-uncertainty reason.
2. Too little coverage: Inconclusive with the insufficient-evidence reason.
3. No assessable signal: Inconclusive with the no-signal reason.
4. Strong positive score and low concern share: Consistent.
5. Strong negative score or high concern share: Inconsistent.
6. Otherwise: Mixed.

Confidence is Low, Medium or High with one sentence. No percentages are shown to a buyer.

### 2.7 Compose

`composeReport` receives the stored inspection, indicators, references, images and a GI row loaded from Postgres. It produces the report view model. GI fields are copied only from the database row and only when the record is published, verified, has a source URL and has a verified date. The model never supplies a GI fact.

Every report includes the limits statement: photographs cannot establish fibre content, dye chemistry, metal content, workshop of origin, age or legal effect. A GI record is a registration, not proof about a particular object.

## 3. Persistence and the two request phases

The create request and the analysis request are separate, so upload and retrieval stay inside the platform body/time limits and the report can render before the slow vision call finishes.

### 3.1 Create

`POST /api/v1/inspections`:

1. Check same-origin, session/guest actor and daily quota.
2. Check the request size, the five allowed angles and the required angles (`overall`, `macro`, `reverse`).
3. Validate, normalise and quality-gate every file. Return per-angle retake errors and create nothing if any required image fails.
4. Embed each image with the query task type.
5. Retrieve and rank reference images.
6. Write each private image through the inspection storage module, insert the inspection, its images and matches in one transaction, and return the inspection id.
7. If a write fails, delete any blobs already written for that attempt.

The inspection starts `queued`, except when no craft can be identified from the corpus: that inspection is completed immediately with an Inconclusive result and no vision call.

### 3.2 Analyse

`POST /api/v1/inspections/[id]/analyse`:

1. Require the owner (session or guest token), not merely a share viewer.
2. Claim the row with a conditional update from `queued` or `failed` to `analysing`, so two tabs cannot run the same analysis twice.
3. Download the normalised inspection images and the nearest reference images from private storage.
4. Run `analyseWithVision`, `scoreInspection`, then write indicators and the band fields in one transaction.
5. Set `complete`, or `failed` with a safe failure code. Log only the inspection id, timings, model identifiers and threshold version; no images, names, emails or raw IP addresses.

The report calls this endpoint once from a small client component and refreshes when it returns. Its sections are server-rendered behind Suspense.

## 4. Access, guests, sharing and deletion

### 4.1 Guest access

The existing `inspection.user_id` column becomes nullable. A guest gets a random 32-byte token in an HttpOnly, SameSite=Lax cookie. Only its SHA-256 hash is stored in `inspection.guest_token_hash`. The raw token never enters the database or a log. A guest can view the report and history in the browser that holds the cookie.

Guest quota: one inspection per day per hashed IP. Signed-in quota: ten per day per user. The quota is checked against inspection rows created in the last 24 hours. A missing IP uses a stable placeholder hash; it is never stored raw.

This supersedes the account-only rule in decision 010 because Phase 5 explicitly requires a guest quota.

### 4.2 Sharing

The owner can turn sharing on or off. Enabling generates a new random share token. The raw token is stored in `inspection.share_token` so the owner can copy the link; disabling clears the token. A share URL is `/inspections/[id]?share=<token>`. A share viewer can read the report and its image route but cannot analyse, share or delete it.

### 4.3 Deletion

The owner can delete an inspection. The database delete cascades to images, matches and indicators; the Blob objects are deleted explicitly. Account deletion already cascades through inspections and their objects, and will now include guest-token rows only when the account owns them.

### 4.4 History

`/inspections` lists the signed-in user's inspections and any guest inspections belonging to the current guest cookie. A visitor with neither sees an empty state and a link to start an inspection.

## 5. UI design

The established assay-sheet language stays: paper, rules, Newsreader headings, Archivo data, one ink accent. The report is a sheet, not a card wall. The loupe is the single expressive element.

### 5.1 `/inspect`

A five-part capture sequence: overall, macro, reverse, border and label (border and label optional). Each slot has a visible label, a camera/file input with `capture="environment"`, a preview and a "Retake" button. The client compresses to WebP at 1600 px and below 850 KB before upload; the server cap is 1.2 MB per image and 4.4 MB for the request. A single progress bar and `aria-live="polite"` region name the current step. Required angles are marked; the submit button explains what is missing. Upload errors are shown beside the specific angle.

The page is public. A guest sees the one-per-day quota and a sign-in link; a signed-in buyer sees their remaining allowance.

### 5.2 `/inspections/[id]`

The page renders the title and status first. The sections are streamed with Suspense:

- Band: word, glyph, confidence and a one-sentence reason.
- Indicators: feature name, verdict word and glyph, confidence word, one-line reason, observation.
- Nearest references: image, similarity as a small tabular number, specimen title, angle and credit.
- GI card: database facts, official source link and checked date; otherwise an explicit "not published" state.
- Next steps: concrete actions, not reassurance.
- Limits: the fixed statement of what a photo cannot establish.

A queued or failed inspection shows a named progress/retry panel, not an endless spinner. Complete reports have no animation beyond one short assembly behind `prefers-reduced-motion`.

### 5.3 Loupe

The report's user image and nearest reference sit side by side. A circular magnifier moves over both at the same relative point. Zoom and pan are synchronised. Buttons and keyboard controls: arrows pan, plus/minus zoom, `0` resets, `G` toggles a relative grid, `Escape` resets. The grid is labelled as relative, not a measurement. The viewer is a labelled region with a text alternative; all text evidence is available without opening it.

### 5.4 Share and delete controls

The owner sees "Create share link" / "Turn off sharing", a read-only copyable URL, and a separate destructive "Delete inspection" action with a confirmation. A share viewer or another account sees neither.

## 6. Report language

Use "consistent with", "not consistent with", "could not be assessed". Never use "authentic", "genuine", "fake", "counterfeit" or "scam" about an object or seller. Confidence is Low, Medium or High. Do not show a percentage. Do not use "AI-powered" anywhere.

## 7. Files

### New documentation

- `docs/PHASE5_PLAN.md` (this file)

### Engine

- `src/server/ai/inspection-image.ts` - signature checks, EXIF strip, sharp normalisation.
- `src/server/ai/quality-config.ts` - quality thresholds and advice strings.
- `src/server/ai/quality.ts` - blur, glare and brightness measurement.
- `src/server/ai/embedding-provider.ts` - `ImageEmbedder`, Gemini and fixture implementations.
- `src/server/ai/embeddings.ts` - compatibility wrapper used by the Phase 4 upload route.
- `src/server/ai/vision-schema.ts` - strict Zod output schema and fallback indicators.
- `src/server/ai/vision-prompt.ts` - prompt and image parts.
- `src/server/ai/vision.ts` - `VisionModel`, Gemini/fixture providers and the one-repair orchestration.
- `src/server/ai/similarity.ts` - pure per-craft aggregation and margin rule.
- `src/server/ai/reference-search.ts` - pgvector cosine query against verified specimens.
- `src/server/ai/scoring-config.ts` - versioned weights and thresholds.
- `src/server/ai/scoring.ts` - pure band, confidence and reason function.
- `src/server/ai/report.ts` - pure report composition and fixed limits copy.

### Inspection feature

- `src/features/inspections/angles.ts` - shared angle labels, required set and capture order.
- `src/features/inspections/schema.ts` - create/share/delete Zod schemas.
- `src/features/inspections/access.ts` - guest token cookie, IP hash, viewer and owner checks.
- `src/features/inspections/limits.ts` - daily quotas and recent-inspection count.
- `src/features/inspections/pipeline.ts` - create/analyse orchestration, persistence and timing logs.
- `src/features/inspections/queries.ts` - report header, report data and history reads.
- `src/features/inspections/actions.ts` - share toggle and delete Server Actions.
- `src/features/inspections/report-types.ts` - report view-model types.
- `src/features/inspections/format.ts` - band labels, dates and file-size formatting.
- `src/features/inspections/components/capture-form.tsx` - guided capture client component.
- `src/features/inspections/components/capture-slot.tsx` - preview/retake slot.
- `src/features/inspections/components/compress-image.ts` - client canvas compression.
- `src/features/inspections/components/analysis-trigger.tsx` - claim/refresh client trigger.
- `src/features/inspections/components/report-sections.tsx` - streamed report body.
- `src/features/inspections/components/indicator-row.tsx` - text, glyph and confidence.
- `src/features/inspections/components/band-summary.tsx` - band and reason.
- `src/features/inspections/components/reference-list.tsx` - nearest pieces.
- `src/features/inspections/components/gi-card.tsx` - database-only GI facts.
- `src/features/inspections/components/loupe-comparison.tsx` - accessible comparison viewer.
- `src/features/inspections/components/share-controls.tsx` - share link/toggle.
- `src/features/inspections/components/delete-inspection-form.tsx` - confirmed delete.
- `src/features/inspections/components/history-list.tsx` - history rows and empty state.
- `src/features/inspections/components/report-skeleton.tsx` - shaped loading state.

### Storage and routes

- `src/server/storage/inspection-images.ts` - private inspection image put/get/delete.
- `src/server/storage/reference-images.ts` - add private reference read.
- `src/app/api/v1/inspections/route.ts` - create route.
- `src/app/api/v1/inspections/[id]/analyse/route.ts` - analyse route.
- `src/app/api/v1/inspections/[id]/images/[imageId]/route.ts` - owner/share image stream.
- `src/app/api/v1/reference-images/[id]/route.ts` - public reference image stream.
- `src/app/(public)/inspect/page.tsx` - capture page.
- `src/app/(public)/inspections/page.tsx` - history page.
- `src/app/(public)/inspections/[id]/page.tsx` - streamed report page.
- `src/app/(public)/inspections/[id]/loading.tsx` - report route loading shell.
- `src/app/(public)/inspections/[id]/error.tsx` - report retry state.

### Schema, environment and existing files to modify

- `src/server/db/schema/inspections.ts` - nullable user, guest token hash, index.
- `drizzle/0003_*.sql` plus `drizzle/meta/*` - generated migration for the above.
- `src/env.ts`, `.env.example` - `VISION_PROVIDER=gemini|fixture`.
- `src/proxy.ts` - stop redirecting every `/inspections` request; access is checked in the DAL.
- `src/features/site/components/public-header.tsx` - Inspect and Inspections links.
- `src/app/(public)/page.tsx` - primary CTA points at `/inspect`.
- `src/app/(public)/privacy/page.tsx` - guest storage, sharing and deletion details.
- `playwright.config.ts` - fixture providers for the e2e inspection test.

### Tests

- `tests/unit/inspection-scoring.test.ts` - table-driven bands, boundaries and confidence.
- `tests/unit/vision-repair.test.ts` - malformed reply, one repair, second-failure fallback.
- `tests/unit/inspection-similarity.test.ts` - per-craft aggregation and margin rule.
- `tests/unit/inspection-image.test.ts` - signature, EXIF strip and quality advice.
- `tests/e2e/inspection-flow.spec.ts` - buyer capture, fixture model, report; skips without database/Blob.

### Documentation to bring up to date after implementation

- `README.md` - Phase 5 status, routes, env, scripts, limitations.
- `docs/DESIGN.md` - Phase 5 report/loupe notes and rationale.
- `docs/ARCHITECTURE.md` - actual pipeline, access model and streaming sequence.
- `docs/DECISIONS.md` - guest quota supersession, provider seams, guest token, storage/read routes.
- `docs/VIVA_NOTES.md` - Phase 5 notes and checkpoint.

## 8. Checks

Run `format`, `typecheck`, `lint`, unit tests, `verify-data`, `drizzle-kit check` and a production build with dummy environment values. The live inspection, Blob writes and e2e path cannot run in this checkout without Neon, Blob and a real model key; that limitation will be stated plainly.

## 9. What the report cannot claim

The engine cannot establish fibre content, dye chemistry, metal content, workshop of origin, maker, age, legal origin, whether a GI tag belongs to the object, or whether a handmade copy was made by hand. It compares visible structure with verified reference images and should say when the evidence is thin.
