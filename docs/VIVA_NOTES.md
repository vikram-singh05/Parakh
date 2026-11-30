# Viva notes

Status: Phase 9. These notes explain the code in this repository, not a generic implementation. The Phase 4 and Phase 5 sections remain below, followed by the Phase 6 hardening notes and checkpoint, the Phase 7 performance, CI and deployment checkpoint, the Phase 8 module map and evaluation checkpoint, the Phase 9 optional-extra notes and checkpoint, and “Things we got wrong and fixed”.

## Specimen lifecycle and four-eyes verification

`src/features/specimens/state-machine.ts` is the only place that decides whether a transition is allowed. It takes a snapshot (`status`, `createdBy`), a transition (`verify` or `retire`), an actor (`id`, `role`) and an optional clock. It returns a discriminated result: either the next status plus `verifiedBy`/`verifiedAt`, or a typed error (`invalid_transition`, `forbidden`, `self_verification`). It has no database import, so the table-driven Vitest cases run without Postgres.

The four-eyes rule is checked by actor id against `createdBy`. The role check inside the function is a second line of defence; the action already called `requireRole("curator", "admin")`. Administrators are reviewers too, but an administrator who created the record cannot verify it. Retiring is allowed for a curator or admin, including the creator, because the second pair of eyes is required for verification, not for withdrawal.

`transitionSpecimenAction` in `src/features/specimens/actions.ts` reads the current row and the craft slug, checks that a draft has at least one reference image, calls the pure function, then runs the update and `audit_log` insert in one `db.transaction`. The update has `WHERE id = ? AND status = old_status`. If another reviewer changed the row first, zero rows update, the transaction returns `false`, and the action reports that the record changed. The audit row is not written on that path.

## Why the audit write is in the same transaction

A status change and its history are one fact for the purpose of this application. If the update committed and the audit insert failed, the database would say "verified" with no record of who did it or when. If the audit insert committed and the update failed, the log would describe something that never happened. Both are worse than a failed request. The transaction makes the pair atomic: either the new status and its audit row exist, or neither does. The action also returns a typed error instead of throwing for expected failures, so the UI can show the reason.

The upload route uses the same pattern for `reference_image` plus its audit row. The Blob write is outside the transaction because Blob is a different store; if the database insert fails, the route deletes the just-written object, and the failure is logged. That is a compensating action, not a distributed transaction.

## Server-side embedding, not client-side

`embedImage()` in `src/server/ai/embeddings.ts` has the only Gemini client. It receives the normalised WebP bytes, sends them as an inline image part with `outputDimensionality: 512` and `taskType: "RETRIEVAL_DOCUMENT"`, checks that exactly 512 values came back, and returns the vector and model id. The route handler calls it after sharp has decoded and re-encoded the upload. The browser never receives `GEMINI_API_KEY`, never receives a Blob write token and never sees the private storage path. Sending the vector from the browser would let a client choose the reference corpus's geometry, and it would expose the model call to quota abuse. `EMBEDDING_PROVIDER=fixture` is an explicit test seam, not a browser mode; it returns a deterministic vector and must not be used for production data.

## What `revalidateTag` does

Next's data cache can attach tags to cached reads. `revalidateTag("craft-specimens:banarasi-brocade", "max")` marks every cache entry with that tag stale. The `"max"` profile is stale-while-revalidate: the next request can receive the old value while a refresh runs, and later requests see the new value. It is not a cache flush for the whole site, and it is not a database transaction. The tag is deliberately per craft so verifying a Banarasi piece does not invalidate the Pashmina page. Because the public craft route is ISR, the action also calls `revalidatePath` for the exact craft and console paths so the rendered page is regenerated. The tag and the path are two layers: the tag invalidates the data read, the path invalidates the rendered output.

## Image validation and EXIF

`src/server/ai/reference-image.ts` checks the first bytes for JPEG, PNG or WebP before sharp sees the file. The browser's MIME type and filename are ignored. Sharp is constructed with `failOn: "error"` and an input-pixel limit. `.rotate()` applies the EXIF orientation; unless `withMetadata()` is called, sharp does not copy metadata to the output. The output is WebP at most 1600 px on the long edge, with a minimum 400 px shortest edge. The route caps `Content-Length` and the file size, and it rejects a non-draft specimen. The checksum is SHA-256 of the normalised bytes, which is what the database row describes.

## GI provenance

The form schema in `src/features/crafts/console-schema.ts` uses `superRefine`: `verificationStatus = "verified"` requires `sourceUrl`, and publishing requires a verified record. The action validates before writing and sets `verifiedAt`/`verifiedBy`. Migration `0002_spotty_cloak.sql` adds a database check with the same rule, so a direct client or a future API cannot create a verified row without a source. The record does not get a guessed registration number or year; unknown official fields stay null. An existing verified record whose source changes gets a new checked date and verifier rather than silently keeping the old stamp.

## Viva checkpoint

**1. Why is the transition function pure, and what does the action add?**

The function encodes the rules and can be exhaustively tested with a table of snapshots, actors and expected results. The action adds the things a pure function cannot own: the session-derived actor, the reference-image count, the current row, the conditional update and the transaction that writes `audit_log`. Keeping those separate makes the rule easy to defend and the database behaviour easy to inspect.

**2. Two curators click Verify at the same time. What happens?**

Both read `draft`. Both may pass the pure rule. The first transaction updates `WHERE status = 'draft'` and inserts the audit row. The second update matches zero rows because the status is now `verified`; its transaction returns `false`, writes no audit row, and the action tells the second curator to reload. The conditional update is what prevents a double verification; a plain `UPDATE ... WHERE id = ?` would let both succeed.

**3. Why can the creator not verify their own specimen, and why is an admin not exempt?**

Four-eyes means a second person checks the source, licence, craft attribution and images. An administrator has the same conflict of interest as a curator when they created the record. The rule is by actor id, not by role, so it holds for both roles. A different administrator or curator can verify it.

**4. Why generate the embedding on the server instead of in the browser?**

The key is server-only, the normalised bytes are the thing being embedded, and the vector is part of the reference corpus. A browser-generated vector would be untrusted input, could be arbitrary, and would expose the paid API key and quota. The server also checks the embedding length before the insert, so a provider change cannot silently write a vector of the wrong dimension.

**5. What exactly is revalidated when a specimen is verified?**

The action marks `craft-specimens:<craft-slug>` and `specimen:<id>` stale with the `"max"` profile, which invalidates the cached verified-specimen list for that craft and the single specimen's public detail. It revalidates the exact `/crafts/<slug>` and `/crafts/<slug>/specimens/<id>` paths plus the console specimen paths. It does not clear the GI tag, the whole craft list or every craft page. The public craft page is ISR, so the path revalidation is what makes the newly verified card appear on the next request.

## Phase 5 module notes

`src/features/inspections/pipeline.ts` is the orchestrator. It keeps the pure image checks, the embedder, the pgvector query and the vision model behind separate modules. The create path validates and quality-gates every file, embeds the normalised bytes, retrieves nearest verified references, ranks them per craft and only then stores private blobs plus inspection rows. The analyse path claims a queued or failed row, downloads the private images, calls `analyseWithVision()`, maps the validated indicators to the database weights, scores and persists. Timings are logged with the inspection id and counts; the log statements do not include image bytes, cookies or email addresses.

`src/server/ai/quality.ts` downsizes to a 512 px grayscale copy, computes Laplacian variance for blur, mean brightness for low light and the share of clipped pixels for glare. Each issue has a specific sentence naming the angle and the fix. The thresholds are a first pass in `quality-config.ts`, not a calibrated model.

`src/server/ai/reference-search.ts` converts cosine distance to similarity and only joins verified specimens. `src/server/ai/similarity.ts` aggregates per craft, uses the best similarity and the margin to the runner-up, and refuses to name a craft when either floor fails. `src/server/ai/scoring.ts` is the only band selector. `src/server/ai/report.ts` composes GI facts from database rows and fixed limits; the vision model cannot supply a GI number or a band.

## Phase 6 hardening notes

`src/features/inspections/access-policy.ts` is the pure owner/share decision. It returns true for the signed-in owner, the matching guest-token hash, or an enabled exact share token; a share reader is never an owner. `access.ts` adds the database lookup, cookie and request context around it. The report page, image route and analysis route all use the same policy, so a section that re-checks access cannot drift from the page check.

`src/server/rate-limit.ts` uses one database upsert per key. The SQL increments the current fixed window or resets it when `reset_at <= now()`, so two concurrent requests cannot both spend the same slot. Keys are HMACs of scope plus identifier, not raw emails or IPs. Expired table rows need an operational cleanup later; the current limits are deliberately small and bounded.

`src/server/http.ts` counts the actual request stream before multipart parsing, enforces one allowed-origin rule for browser mutations and maps unexpected failures to a logged reference ID. `next.config.ts` sends a CSP and the standard clickjacking, sniffing, referrer, permissions and opener headers. The CSP still allows inline script and style for the current Next/Tailwind output; a nonce policy is the next step.

`tests/e2e/accessibility.spec.ts` runs axe on five reachable pages. The report axe assertion lives in the inspection E2E because the report needs a real database row; it is not claimed as run in this checkout. The one real axe failure found on the capture page was small muted text at 3.58:1 contrast; the label and status now use the stronger token and the scan passes.

The report page checks the row owner, guest hash or enabled share token before reading. It renders the shell and band immediately and wraps the indicator, photograph, loupe and reference sections in `Suspense`. A client trigger posts the analysis request so the page can stream first. The loupe is keyboard-operable and the report text is complete without it.

## Phase 5 checkpoint

**1. What is an embedding and what does cosine similarity mean, in plain words?**

An embedding is a fixed-length list of numbers that represents an image's visual pattern. Images with similar texture, colour structure and shape end up pointing in similar directions. Cosine similarity compares the angle between two vectors: 1 means the same direction, 0 means unrelated directions. It is a retrieval score, not a probability and not proof of origin. The report shows the number in small type and says the reference is a comparison aid.

**2. Why does the model not decide the band?**

The model is useful at describing visible evidence and unreliable at owning a legal or commercial conclusion. Its schema has no band field. A pure function applies fixed, versioned thresholds to the similarity margin, indicator weights, confidence and coverage. That makes the result reproducible and table-testable, lets the report show the reason, and prevents a prompt edit from silently changing what “inconsistent” means. The model can still describe a feature wrongly; that is why the report shows confidence, the individual observations and the limits.

**3. How is the JSON validated, and what happens when it is wrong?**

`visionResultSchema` is a strict Zod object with `schemaVersion = 1`, an indicators array of at most 20 entries, known verdict and confidence enums, a non-empty observation capped at 280 characters, and no extra fields. After parsing, the pipeline checks that every feature id is known, no feature is duplicated, and no observation contains a forbidden conclusion such as “authentic” or “proof of origin”. A failure triggers exactly one repair request that includes the validation error. A second failure becomes one `not_assessable` indicator per feature, so the report stays honest instead of inventing evidence. A valid reply that omits a feature is filled as `not_assessable` rather than rejected.

**4. What is false reassurance, and why does it matter here?**

False reassurance is a tidy, confident report that makes a buyer stop asking questions even though the photographs do not support the conclusion. It is more dangerous than an obviously incomplete result because the user may rely on it in a purchase. The design counters it with four bands (including inconclusive), explicit coverage and confidence, a limits statement that photographs cannot establish fibre, dye, workshop, age or legal origin, a GI card that says a registration is not proof about a particular object, and next steps that ask for documents or a conservator. A “consistent” band is never labelled authentic or guaranteed.

**5. How is the report streamed?**

The route creates the inspection and matches first, then returns an id. The report page reads the lightweight overview and renders the header, band, GI card and limits. The indicator, stored-photo, loupe and nearest-reference sections are async server components under `Suspense`, each with a ruled skeleton. `AnalysisTrigger` posts to the owner-only analyse route after hydration; the route claims the row once, runs the vision call and persists the indicators and band. The client refreshes when it finishes. This keeps the first shell fast without pretending the analysis is already done.

## Phase 6 checkpoint

**1. Walk through a malicious upload.**

The client can lie about the MIME type and the filename. The route first rejects a declared body over the cap, then reads the stream and rejects it after the real byte count crosses the cap, so a missing or false `Content-Length` does not help. It does not trust the browser MIME type: `validateImage()` reads magic bytes, the normaliser re-encodes with sharp to strip EXIF and GPS, and dimensions and byte size are bounded. The file is stored privately and served only after the same owner/share check as the report. Errors are field-specific and do not echo the file contents.

**2. Why does the CSP matter if the app has no obvious XSS sink?**

It limits what an injected script can do if any sink appears later: no framing, no plugins or objects, no form posts to another origin, and connections only to self. It also prevents a copied page from being framed as a clickjacking surface. The current policy still allows inline script and style because Next and Tailwind need them; that is a known gap, not a claim of complete protection. A nonce-based script policy is the next improvement.

**3. How does rate limiting work, and why not keep a Map?**

Each attempt produces an HMAC key from scope and identifier. One atomic Postgres upsert either increments the current fixed window or resets an expired one, and returns the count and `reset_at`. A blocked request gets a 429 and `Retry-After`. A process-local Map would reset on a cold start and would not coordinate two serverless instances, so it would be misleading protection. The tradeoff is one database write per attempt; the table needs cleanup and the limiter fails open on a database error because auth already depends on that database.

**4. How do you prove the report is not readable by someone else?**

The page, image route and sections use the same access policy: signed-in owner, matching guest-token hash, or an enabled exact share token. A share reader is read-only and cannot analyse or delete. Tests cover the pure policy for owner, other user, guest, wrong token and revoked sharing. The full Playwright flow that exercises the live database remains conditional on a migrated, seeded database and Blob token; I do not claim it ran here.

**5. What did axe find?**

On the capture page, the required/optional labels and the "Not added" status used `text-ink/55`, which measured 3.58:1 against the paper background at 13 px. That fails WCAG AA for normal text. I changed those small labels to the stronger `text-ink/70` token. The five reachable-page axe scan then passed with no violations. The report page is not among those five here because it needs a database-backed inspection; its axe assertion is in the inspection E2E and is unrun in this checkout.

## Phase 7 checkpoint

**1. What do the Lighthouse numbers actually mean?**

The Performance score is a weighted lab score built from FCP, LCP, TBT, CLS and Speed Index under simulated mobile throttling. LCP is when the largest visible element finishes rendering; TBT measures main-thread blocking; CLS measures unexpected layout movement. Accessibility, Best Practices and SEO are audit categories, not performance timings. These are lab numbers from Lighthouse 12.8.2, not field data from real visitors.

**2. What changed, and which number did it move?**

`inlineCss` removed the render-blocking Tailwind stylesheet, helping the home LCP from 3.2 s to 2.2 s and Performance from 93 to 99. Removing `priority` from the landing loupe stopped preloading an image that was not the LCP. The report's `<dd>` fix moved Accessibility from 96 to 100, and caching the repeated report reads made the valid report run 100/1.5 s. The query change is server-side and does not move a Lighthouse score.

**3. How does a migration reach production, and in what order?**

Generate and review the SQL, apply it to a Neon branch, take a restore point, then run `npm run db:migrate` once with `DATABASE_URL_UNPOOLED`. Seed only when data changed and run `verify-data`. Deploy the app after the compatible schema is in place and run the smoke test. The app never migrates on startup or per request. A destructive rename uses expand-and-contract, not a one-step drop.

**4. What breaks at 100 times the traffic?**

The first pressure points are Neon connection limits, Vercel function concurrency and duration, the Gemini quota, Blob writes and the rate-limit table's write volume. The similarity query is now bounded by an HNSW candidate set instead of a full scan, but it still needs a real Neon `EXPLAIN` and index-memory check. I would add queueing/status polling for analysis, pool and cache tuning, rate-limit cleanup and monitoring before adding more serverless instances.

**5. Why are the report's Best Practices 96 and SEO 63, and why not “fix” them?**

Best Practices is 96 because the local fixture's dummy Blob token makes its image requests return 500; a real private Blob store should remove those errors. SEO is low because `/inspections/[id]` sends `noindex, nofollow`: it is a private report, so ranking it would be wrong. The correct verification is a production-like Blob store and an intentional noindex check, not weakening the privacy rule to raise a score.

## Phase 8 module map

This table is the short answer for “what does this module do, why this way, and what did you reject?” The paths are the files to open in the viva.

| Module | What it does | Why this way | Alternatives rejected | Likely question and answer |
|---|---|---|---|---|
| Identity and roles | Email/password sign-up and sign-in; session lookup; buyer, curator and admin roles | Better Auth owns the session tables and cookie handling; the role is a server-owned field so a browser cannot promote itself | A custom password/session implementation; a client-editable role; a public admin form | “Why not trust the proxy?” Because `src/proxy.ts` only checks that a cookie exists. `src/server/auth/session.ts` and `require-role.ts` validate the session and role in every private read and mutation. |
| Specimen lifecycle | Draft → verified → retired, with a reference-image requirement and four-eyes verification | The rule is pure in `src/features/specimens/state-machine.ts`; the action owns the database transaction and audit row; a conditional update prevents two reviewers both succeeding | A status field changed directly by a form; a database trigger for the whole rule; allowing the creator to verify | “What if two curators click Verify together?” Both can read draft, but only one conditional `WHERE status = 'draft'` update affects a row. The second gets zero rows and writes no audit row. |
| Provenance and GI | Curated craft and GI records; a record is publishable only with a source URL and checked date | `src/features/crafts/console-schema.ts`, `scripts/verify-data.ts` and the check in `drizzle/0002_spotty_cloak.sql` repeat the rule at different boundaries | Filling unknown GI numbers with plausible values; trusting a form-only check | “What happens if a record has no source?” It stays unpublished/unverified. The form and database prevent a verified record without a source and checked date. |
| Upload validation | Magic-byte check, streamed byte cap, sharp re-encode, EXIF removal, dimensions, private storage | `src/server/ai/inspection-image.ts`, `src/server/ai/reference-image.ts` and `src/server/http.ts` treat the browser as untrusted; normalised bytes are what get checksummed and embedded | Trusting `Content-Type` or a filename; accepting the original bytes; a size check only on `Content-Length` | “Can a renamed `.jpg` get through?” No. The signature is checked before sharp, and the declared length is not the only cap. The stream is counted too. |
| Retrieval | Embedding, cosine search over verified references, per-craft aggregation and a margin rule | `src/server/ai/reference-search.ts` limits candidate vectors before joining verified rows; `src/server/ai/similarity.ts` refuses a craft when the best score or margin is too low | Joining everything then sorting; trusting the top result without a runner-up margin; asking the vision model to name the craft | “Why not just return the nearest image?” One nearest image is unstable and can be a draft or another craft. The candidate-first query filters to verified rows; the margin rule makes refusal explicit. |
| Vision | Describe a fixed feature checklist from the supplied images and nearest references | `src/server/ai/vision.ts`, `vision-schema.ts` and `vision-prompt.ts` produce strict, bounded JSON; the model has no band or GI field; one repair then a `not_assessable` fallback | Free-form prose; letting the model choose the band; accepting an invalid reply as-is; more than one repair loop | “What if the model invents a feature?” The schema rejects unknown or duplicate feature IDs, and observations with forbidden conclusions trigger repair. If repair fails, every feature becomes `not_assessable`. |
| Scoring | Turn craft match, weighted indicators, concern share and coverage into one band and confidence | `src/server/ai/scoring.ts` is pure and versioned by `scoring-config.ts`; every inspection stores the version and model IDs | Letting the vision model decide; tuning thresholds after seeing the evaluation set; a single opaque score with no reason | “Why 0.55 and 0.03?” They are first-pass values, not calibrated. A validation split and version bump are required before changing them. The report exposes the band reason, not a fake probability. |
| Access and sharing | Decide owner, guest or enabled share-token access once; use the same rule on the page, image route and analysis route | `src/features/inspections/access-policy.ts` is pure and `access.ts` adds the database row and request context; a share reader is never an owner | A page-only check; separate checks that can drift; a public image URL; a share token that grants edit rights | “Can a share reader analyse or delete?” No. The share route is read-only; the analysis and delete actions require the owner, and the policy returns a viewer role rather than ownership. |
| Rate limits and errors | Atomic fixed windows for auth and analysis; origin checks; safe error reference IDs | `src/server/rate-limit.ts` uses one Postgres upsert keyed by an HMAC; `src/server/http.ts` enforces origin and stream caps and maps unexpected failures to a logged reference | A process-local Map; raw emails or IPs as keys; returning stack traces; failing closed when the database is down | “Why does the limiter fail open?” Auth and inspection reads already need the database. A limiter outage should not take down the whole app; it logs a warning. The trade-off is weaker protection during a database outage, which is stated. |
| Report and UI | One band, indicators, photographs, loupe, references, GI card, next steps and limits | `report-band.tsx`, `report-sections.tsx` and `loupe-compare.tsx` keep the conclusion narrow; sections stream under `Suspense`; the loupe is an aid, not a measurement | A single “authentic/fake” verdict; fake precision percentages; hiding the limits below the fold; a client-side report assembled from private JSON | “Why show an Inconclusive report at all?” Because thin evidence is a real outcome. The report explains what is missing and what to ask next; refusing is safer than a confident guess. |
| Evaluation | Compare held-out images with curator labels; report craft accuracy, agreement, confusion matrix and false reassurance | `scripts/eval.ts` uses the production pipeline; `scripts/eval-metrics.ts` keeps the arithmetic pure; `tests/unit/eval-metrics.test.ts` checks denominators; `docs/EVALUATION.md` fixes the protocol before the run | Reusing reference images; reporting only completed cases; treating fixture output as visual accuracy; tuning thresholds on the evaluation set | “What is the result?” Not run: there is no labelled `data/eval` set. The harness and metric tests exist; they do not establish visual accuracy. |
| Performance and CI | Measure pages, bound retrieval and run checks on every push | `next.config.ts` inlines CSS and sets the image-quality allowlist; `reference-search.ts` uses the HNSW index; `.github/workflows/ci.yml` runs install, lint, typecheck, tests, data verification and build | Trusting a single lab score; joining before limiting; skipping CI because the local build passed; using a synthetic timing as a Neon benchmark | “Is 0.362 ms a production number?” No. It is a local PGlite plan with 2,001 synthetic vectors. A real Neon `EXPLAIN (ANALYZE, BUFFERS)` is still required. |

## Phase 8 checkpoint

**1. How was the evaluation actually run?**

It was not run. The repository has no labelled held-out images. `scripts/eval.ts` is implemented and `--validate` correctly stops on the missing `data/eval`; `--run` needs a migrated, seeded database, a Blob token, real providers and labelled cases. The design was written before the harness in `docs/EVALUATION.md`. Saying “not run” is the honest result.

**2. What does the false-reassurance number mean, and why use all attempted lookalikes?**

It is the share of lookalike cases whose final band is `consistent`. The headline denominator is every attempted lookalike, including quality rejections and errors, so skipping a hard case cannot improve the safety number. A second rate over completed cases is reported separately. A low number would not prove safety on a different imitation or photograph.

**3. What would you improve with more data?**

Collect source-diverse, object-level held-out cases with two curator labels and a separate validation split; test multi-angle cases that match the live capture flow; add hard negatives from the nearest crafts; run repeated provider versions and lighting conditions; report per-craft results with confidence intervals. Then calibrate thresholds only on validation data, never the held-out set.

**4. Why is an Inconclusive result correct rather than a failure?**

Because the photographs can fail to show enough of the checklist, or no craft can clear the similarity and margin floors. `src/server/ai/scoring.ts` returns Inconclusive for low coverage, all-neutral evidence or a weak craft match. The report lists the missing views and next questions. A confident guess would be false reassurance; refusal is the designed behaviour.

**5. What did the harness prove, and what did it not prove?**

The metric tests prove the arithmetic and denominator choices, including the all-attempted lookalike rate. The dataset check proves the folder and label contract fails clearly when data is missing. The harness does not prove visual accuracy, provider quality, production latency or that the thresholds generalise; only a real held-out run can begin to show those.

## Phase 9 module notes

### English-only interface

The submission is English-only. `messages/en.json` holds the visible copy, `src/i18n/request.ts` returns `locale: "en"` without reading cookies, and the root layout fixes `<html lang="en">`. The page and report components still use `getTranslations()` or `useTranslations()`, so the strings stay in one catalogue, but there is no language switcher, second catalogue, locale cookie or Devanagari font stack. `tests/unit/i18n-messages.test.ts` checks the English copy, the report language and the absence of a locale cookie.

Removing the extra layer was a deadline decision, not an accidental omission. It removed a second visual pass, a cookie-driven rendering cost and a cache/language interaction from the submission. Decision 042 records the removal.

### Print report

`src/app/(public)/inspections/[id]/print/page.tsx` repeats the same access policy as the report: signed-in owner, matching guest hash, curator/admin or an enabled exact share token. It renders the existing `ReportBand`, indicator, photo and reference sections, so the print view cannot quietly show a different band or a different set of references. The limits and next steps come from `getReportLocaleCopy()`, the same helper used by the screen report. `PrintReportButton` calls `window.print()`; the site header, footer, skip link and controls are labelled `print:hidden`, and the print CSS removes the paper background and avoids breaking sections across pages.

This is an HTML print view rather than a generated PDF binary. The browser's print engine handles font rendering and pagination; the app does not add a server PDF dependency or claim that a PDF was generated. The route is protected, but it is not a separate share capability: a share reader who can open the report can print the same view.

### Curator review queue

`inspection_review` is one row per inspection. A signed-in owner can request a review only when the inspection status is `complete`; a guest owner is shown a sign-in prompt. `requestReview()` uses `requireInspectionOwner()`, then inserts the row with `onConflictDoNothing()` so a double submit cannot create two requests. `respondToReview()` calls `requireRole("curator", "admin")`, validates a 20–2,000 character note, and updates the pending row plus its `audit_log` row inside one transaction. The queue at `/console/reviews` lists pending requests and exposes the form; the report shows the pending state or the answered note to the owner.

The access policy needed one deliberate change: a curator clicking “Open report” from the queue is not the owner and may not hold a share token. `canViewInspection()` now grants read-only access to sessions whose database role is `curator` or `admin`; `isInspectionOwner()` remains true only for the actual owner. That means the curator sees the evidence, but the page still hides analysis, sharing and deletion controls. The role check is server-side and the role comes from the session row, not from a form field.

### Offline encyclopedia

`public/manifest.webmanifest` defines a standalone PWA with generated 192 px, 512 px and maskable icons under `public/icons/`. `src/features/site/components/pwa-register.tsx` registers `/sw.js` only in production. The worker pre-caches `/`, `/crafts`, `/gi` and `/offline`; it serves public craft/GI navigations network-first with a cache fallback, serves built static assets and icons cache-first, and returns the offline page when a requested cached page is unavailable. It explicitly ignores `/api/`, `/console`, `/inspections`, `/account` and `/sign-in`, so a private report or a curator screen is never served from the shared cache.

The cache is not a database. A craft page must have been visited online before it can be read offline, and its cached HTML can be stale until the next successful network request. Reports, inspection images and console screens are never cached. There is no custom install button or background sync; the browser supplies the install prompt.

## Phase 9 checkpoint

**1. Why is the interface English-only?**

The project is demonstrated and graded in English. A second language would add translated copy, a second font stack, a language switcher and another visual pass close to the deadline. The English copy remains in one catalogue, so the components are not hard-coded, but the submission does not claim a localisation feature it cannot fully test. Decision 042 records the removal.

**2. How does the report avoid claiming that an object is authentic?**

The band and verdict copy use the fixed four-band vocabulary: “consistent with”, “mixed”, “conflicts” and “not enough visible evidence”. The limits state that a photograph cannot establish fibre, dye, workshop, age or legal origin, and the unit test rejects “authentic”, “genuine” and “fake” in the band, verdict and limits strings. The model still only produces feature observations; `scoreInspection()` computes the band.

**3. How do you know the printed report has the same limits statement?**

Both the screen page and the print page call `getReportLocaleCopy()`, which reads `Report.limitsList` and the band-specific next steps from the same message catalogue. The unit test checks both routes import that helper and that the helper reads `limitsList`; the print page renders `limits` in its own section. It is the same data path, not a copied paragraph that can drift.

**4. Walk through a review request and a curator response.**

The request form posts the inspection id. The action validates the id, calls `requireInspectionOwner()`, rejects a guest session, checks that the inspection is complete, inserts one row with `onConflictDoNothing()` and writes an audit row. It revalidates the report and queue. The curator opens the queue, follows the report link (allowed by the curator/admin read override), reads the same evidence, enters a note and submits. `respondToReview()` checks the database role, validates the note, locks the pending state by updating only when the row is still pending, writes the audit row in the same transaction and revalidates the report. The owner sees the answered note, not an editable thread.

**5. What is deliberately not available offline?**

Reports, inspection photographs, `/inspections`, `/console`, `/account`, `/sign-in` and every `/api/` request are excluded from the service worker. The offline cache contains only the public shell and craft/GI encyclopedia pages. That is a privacy decision: a shared device or a cached browser profile must not be able to open someone else's report from the service worker cache. The cost is that an inspection report cannot be read on a train with no connection; the user can print or save it while online.

**6. What was checked, and what was not?**

The production build compiles with the new routes, TypeScript, ESLint and the full Vitest suite pass, and the public craft pages keep their ISR markers after the locale cookie is removed. The database migration, the review request/response flow, a device install, the offline network transition, the browser print dialog and a visual sweep of the report, forms and mobile widths were not run because there is no migrated database or device install. Those are named as limitations, not claimed as results.

## Things we got wrong and fixed

**The architecture route table listed APIs that do not exist.** The table in `docs/ARCHITECTURE.md` named `GET /api/v1/crafts`, `GET /api/v1/crafts/[slug]` and `GET /api/v1/gi`, and the course-outcome table used those paths as evidence. The repository has no such route handlers; the actual handlers are the inspection, analysis, image, specimen-upload and reference-image routes under `src/app/api/v1/`. We removed the false rows and replaced the outcome evidence with paths checked by glob. The lesson is to verify a documentation path against the tree before submission, not to trust an earlier plan.

**The report's definition list had invalid children.** In `src/features/inspections/components/report-band.tsx`, the confidence reason sat outside the `<dd>` inside the definition-list wrapper, so the `<dl>` had a child that was neither `<dt>` nor `<dd>`. The axe `definition-list` rule caught it, and the report's Accessibility score was 96. Moving the reason inside the `<dd>` made the list structurally valid and moved Accessibility to 100. The visual design did not need to change.

**An image quality value was rejected by the optimiser.** The loupe used `quality={70}`, but the Next.js image configuration only allowed the default 75. That produced an unsupported-quality warning and a fallback rather than the intended setting. We added 70 to `images.qualities` in `next.config.ts` (alongside 75). The landing image is not the LCP element, so its `priority` prop was also removed; the home LCP moved from 3.2 s to 2.2 s and Performance from 93 to 99.

**Small labels failed the contrast check.** On `/inspect`, the required/optional labels and “Not added” status used `text-ink/55`. Axe measured 3.58:1 at 13 px against the paper background, below WCAG AA for normal text. We changed those labels to `text-ink/70`; the five reachable-page axe scan then passed. This was a real accessibility defect, not a tooling false positive.

**Retrieval joined before limiting the vectors.** The original similarity query joined `reference_image` to specimens and crafts, then ordered by cosine distance. With 2,001 synthetic vectors, Postgres chose a sequential scan and sort: 20.348 ms. `src/server/ai/reference-search.ts` now limits the candidate vectors in a CTE before joining verified rows; the same local plan uses `reference_image_embedding_idx` and runs in 0.362 ms. The caveat is important: this is PGlite with synthetic vectors, not a Neon benchmark, and the real corpus still needs `EXPLAIN (ANALYZE, BUFFERS)`.

**We nearly treated the demo corpus as an evaluation set.** The only images in the checkout are reference images and a landing photograph. It would have been easy to run the pipeline against them and print a flattering number. That would be leakage, because the references are exactly what retrieval compares against. The harness now refuses an image whose normalised checksum matches `reference_image`, and `docs/EVALUATION.md` says “not run” until there is a real held-out set. The absence of a number is a result we can defend; a leaked number is not.

**A report measurement was briefly taken from an error page.** An earlier report Lighthouse run followed the local database stopping, so the page was an error shell rather than the report. The valid fixture run after restarting the database produced the 100/1.5 s result. We kept the earlier run in the notes as a discarded measurement, not as a before/after improvement. The general rule is to check the page identity, not only the score.

**The review queue linked curators to a report they could not open.** The first version of `/console/reviews` rendered an “Open report” link, but the report access policy only allowed the owner, the guest token or a share token. A curator answering a request would have reached a 404. We added a server-owned role override in `canViewInspection()` for `curator` and `admin`, kept `isInspectionOwner()` unchanged, and added a unit case proving a curator can read but cannot own. The report now labels the curator view and still hides analysis, sharing and deletion.

**A non-essential localisation layer was removed before submission.** The extra catalogue and cookie added a second visual pass and made every route dynamic close to the deadline. The submission keeps the English copy catalogue and removes the switcher, cookie and second font stack. Decision 042 records the removal; the build is rechecked after the change rather than claiming the old route table.

