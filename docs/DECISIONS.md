# Decisions

One entry per significant choice. A later entry may supersede an earlier one; do not rewrite history. Dates are the date the decision was taken.

## 001: Next.js App Router with route groups

Date: 2026-11-14
Context: The course requires Next.js, and the app has four audiences with different access rules: public readers, signed-in buyers, curators and admins.
Options: Pages Router; App Router with one flat tree; App Router with route groups.
Decision: App Router with `(public)`, `(auth)`, `(app)` and `(console)` groups.
Consequences: Each audience gets its own layout and redirect rule. Route groups do not appear in the URL, so the URL stays short. The team must understand that a group is a folder convention, not a security boundary.

## 002: PostgreSQL on Neon with pgvector

Date: 2026-11-14
Context: The inspection engine needs cosine similarity over image embeddings, and the rest of the app needs ordinary relational data.
Options: Postgres with pgvector; a separate vector database; storing vectors as JSON.
Decision: One Postgres database on Neon with the `vector` extension.
Consequences: One database, one backup story and one query language. The vector index is in the same database as the specimens and inspections, so a transaction can cover a status change and its audit row. Neon's free tier has limits that must be checked at setup.

## 003: postgres.js as the database driver

Date: 2026-11-14
Context: The verification workflow and account deletion need interactive transactions. The Neon HTTP driver does not support them. The app runs in Node.js functions on Vercel, not at the edge.
Options: `@neondatabase/serverless` with the HTTP driver; `@neondatabase/serverless` with a WebSocket pool; `postgres` (postgres.js).
Decision: `postgres` 4.1.1 with `prepare: false`, using the pooled connection string for the app and the direct string for migrations.
Consequences: Transactions work and the code is ordinary Postgres. Pooled connections need `prepare: false`; a future driver change would be visible in `src/server/db/client.ts`. The connection limit per function instance is set to 1 and Neon's pooler does the rest.

## 004: Better Auth with email and password

Date: 2026-11-14
Context: The app needs sessions, a role on the user, and a Next.js 16 integration. A separate identity service would add a vendor the team has to explain.
Options: Better Auth; Auth.js v5; a hand-rolled session table.
Decision: Better Auth 1.7.23, email and password, with a `role` field on `user` and the `nextCookies` plugin.
Consequences: The Drizzle adapter owns the `user`, `session`, `account` and `verification` tables. Roles are set by a seed script, never by the sign-up form. Google sign-in is deferred. The team must read the installed Better Auth docs before writing the config, because the package moves quickly.

## 005: One private Vercel Blob store

Date: 2026-11-14
Context: Reference images are public with credit. Inspection images are private to their owner. The Hobby plan includes 1 GB across all Blob stores.
Options: Two stores (public reference, private inspection); one private store with read routes; Cloudinary; storing images in Postgres.
Decision: One private Vercel Blob store. Reference images are served by a read-only route with an immutable cache header. Inspection images are served by an authenticated route with `private, no-cache`.
Consequences: One token and one access model. Reference images have a function in front of them on a cache miss, which is acceptable at this scale. The storage module is the only place that knows a blob path. The 1 GB cap requires a small corpus and a deletion policy.

## 006: Gemini 3.8 Flash for vision

Date: 2026-11-14
Context: The model must accept several images and a feature checklist and return strict JSON. The team has no paid AI keys.
Options: Google Gemini through AI Studio; OpenAI; Anthropic; a hosted open model; a local model.
Decision: Google Gemini 3.8 Flash through `@google/genai`, model ID supplied by `VISION_MODEL`.
Consequences: The free tier covers image input and structured output at the time of writing. The model never receives a band field and never writes GI facts. Free-tier inputs may be used to improve the provider's products, which the privacy page states. The prompt and the schema are tested in Spike B before Phase 5.

## 007: Gemini Embedding 2 at 512 dimensions instead of CLIP

Date: 2026-11-14
Context: `knowledge.md` defaults to a CLIP-class 512-d image embedding. Running CLIP locally inside a Vercel function means a large ONNX model, a cold start and a second runtime concern. The team has one free key to spend.
Options: Local CLIP through Transformers.js; Gemini Embedding 2 with `outputDimensionality: 512`; a separate multimodal embedding API.
Decision: Gemini Embedding 2 at 512 dimensions, behind `embedImage()`.
Consequences: One provider and one key cover vision and embeddings. The vector is normalized by the provider when the dimension is below 3072. The same 512-d column works if we switch to CLIP later. Embedding quality on fine textile texture is unproven, so Spike A and the Phase 5 validation set decide whether the fallback is needed. This supersedes the CLIP default in `knowledge.md`.

## 008: Uploads through a route handler, not a Server Action

Date: 2026-11-14
Context: Vercel caps a function request body at 4.5 MB. Server Actions have a lower default body limit. A buyer may send five photos, although only three are required.
Options: One Server Action with a raised body limit; a route handler that accepts multipart form data; direct-to-blob client uploads.
Decision: A route handler at `POST /api/v1/inspections` accepting multipart form data. The client compresses each photo to about 1600 px on the long edge before upload.
Consequences: The body limit is a platform limit, not a framework setting. The browser targets 850 KB per image so five compressed photos still fit under 4.5 MB; the route also caps the whole request at 4.4 MB. Direct-to-blob uploads would need a second signed-upload flow and are deferred.

## 009: Two-step analysis

Date: 2026-11-14
Context: Embedding, retrieval and the vision call can take longer than a comfortable page load. The report page should show the nearest references while the indicators are still being produced.
Options: One request that does everything before redirecting; create and analyse in two requests; a background job queue.
Decision: `POST /api/v1/inspections` validates, stores, embeds and retrieves, then returns an inspection ID. The report page renders the shell and matches, and a small client component calls `POST /api/v1/inspections/[id]/analyse`.
Consequences: Each request stays well inside the 300-second Hobby limit. The analyse route claims the inspection with a conditional update so a double submit cannot run twice. The report can stream the matches before the indicators arrive. A failed analysis leaves a visible retry path, not a permanent spinner.

## 010: Inspections require an account (superseded by 033)

Date: 2026-11-14
Context: Inspection photos are private and tied to a user. Guest uploads would need a separate ownership and deletion model.
Options: Require an account; allow guest inspections with a quota and a claim step; allow a demo inspection with fixture images only.
Decision: Require an account for a real inspection. Guests can browse crafts and GI records.
Consequences: This is a deliberate deviation from the guest quota in `knowledge.md`. Rate limits still apply per user and per hashed IP on the create and analyse routes. The landing page offers "Start an inspection" and routes through sign-up. A demo with fixture images can be added later without changing ownership. Decision 033 supersedes this: the Phase 5 brief requires a guest quota, so guests now get one inspection per day with a hashed browser token.

## 011: Feature weights in the database, thresholds in versioned code

Date: 2026-11-14
Context: Curators add and edit features. The band thresholds are global policy and must be reproducible for every report.
Options: All scoring configuration in the database; all in code; weights in the database and thresholds in code.
Decision: `feature.weight` is domain data maintained by curators. Band thresholds, confidence multipliers and coverage floors live in `src/server/ai/scoring-config.ts` with a version string stored on every inspection.
Consequences: A curator can tune a feature without a deploy. A threshold change needs a code review and a new version. The model never chooses the band; `scoreInspection` is a pure function with table-driven tests.

## 012: English-only interface

Date: 2026-11-14
Context: The project is submitted in English. A second language would need translated copy, another typeface and a second layout pass, and the deadline is close.
Options: English only; a partial second language; a full locale system.
Decision: The interface is English-only. All visible copy lives in `messages/en.json` and is rendered through one message catalogue. `<html lang="en">` is fixed.
Consequences: One language, one typography pass and one set of screenshots. The copy catalogue remains centralised, so a future language can be added without rewriting every component, but the submission does not claim or ship a language switcher.

## 013: No dark mode

Date: 2026-11-14
Context: The design is built around a paper-and-ink assay sheet. A dark theme would need a second set of tokens and a second contrast review.
Options: Light only; light and dark from the start; a system-preference dark theme.
Decision: Light only in v1.
Consequences: One token set, one contrast review, one set of images. A dark theme is a Phase 9 extra only if the rubric work is complete. The design does not use a theme toggle as decoration.

## 014: ODOP is a separate verified record, not a GI synonym

Date: 2026-11-14
Context: ODOP is a DPIIT initiative in which states select products per district. It is not the same claim as a GI registration. The official Rajasthan answer says blue pottery is not an ODOP product, and the Jammu and Kashmir list names specific district products rather than "Kashmir Pashmina" as a whole.
Options: Call all four crafts ODOP products; drop the ODOP label entirely; store ODOP as its own nullable record with a source and date.
Decision: A nullable `odop_record` per craft, with district, product name, official source URL and verification date. No ODOP badge without a record.
Consequences: The UI can say "GI-registered craft" for all four and "ODOP product" only where the official list supports it. This is more honest and gives the viva a concrete example of data provenance. It adds one table and one curator form.

## 015: Reference corpus of four crafts, four specimens, two images

Date: 2026-11-14
Context: The default scope is four crafts, six specimens each, two images each. Each image needs a licence, a manifest, a checksum and a curator review.
Options: Keep 48 images; reduce to 32; reduce to three crafts.
Decision: Four crafts, four specimens each, two images each, with six specimens as a stretch. Drop to three crafts if the corpus is not ready by the Phase 1 checkpoint.
Consequences: The retrieval step has more than one neighbour per craft and the margin rule is meaningful. The corpus is small enough to review by hand. The report shows a "limited reference coverage" note when a craft has fewer than four verified specimens.

## 016: Native dialog and custom components, no Radix or shadcn

Date: 2026-11-14
Context: The specimen preview needs a modal with focus management. The design system is custom, and copied-in component defaults would need restyling anyway.
Options: Radix primitives; copied shadcn components; native `<dialog>` plus small custom components.
Decision: Native `<dialog>` for the modal and hand-built components for the rest.
Consequences: One less dependency and a modal the team can explain. Native `<dialog>` provides focus trapping and Escape handling; we still add a labelled title, a close button and a return-focus check. If a future component needs behaviour the platform cannot provide, the decision is reopened with a dated entry.

## 017: Strict environment validation, no skip flag

Date: 2026-11-14
Context: The plan's `.env.example` carried `SKIP_ENV_VALIDATION`, following a CI recipe. A skip flag lets a deployment start with missing or malformed configuration and fail later, away from the line that needs the value.
Options: Keep the skip flag for CI; provide dummy values in CI; validate strictly everywhere.
Decision: Strict validation in `src/env.ts` with Zod and no bypass. CI and local checks supply explicit dummy values; production supplies real values.
Consequences: A missing or malformed variable fails the build or the first server import with the variable's name. There is one behaviour to explain in the viva. The CI workflow must set dummy values rather than a skip flag.

## 018: Defer Better Auth foreign keys to Phase 2

Date: 2026-11-15
Context: Phase 1 creates the domain tables, but the Better Auth user table and adapter shape arrive in Phase 2. A foreign key cannot point at a table that does not exist yet.
Options: Create a placeholder user table; omit the actor columns; store text ids now and add the constraints later.
Decision: Store `user_id`, `verified_by`, `created_by` and `actor_id` as text ids. Add the foreign keys in the Phase 2 migration once Better Auth owns `user`.
Consequences: Referential integrity for actor ids is enforced by application code until Phase 2. The Phase 2 migration must add the constraints before auth writes production data. The domain tables can be migrated and seeded first.

## 019: Explicit verification status on crafts and GI records

Date: 2026-11-15
Context: Phase 1 data is deliberately unverified. Null legal fields alone do not distinguish "not checked" from "checked and unavailable".
Options: Infer unverified from nulls; use `is_published` alone; add an explicit status.
Decision: Add `verification_status` (`unverified`, `verified`) to `craft` and `gi_record`. A GI record is publishable only when `is_published` is true, `verification_status = 'verified'`, `source_url` is present and `verified_at` is present.
Consequences: The seed can insert working notes without implying verification. The interface can label unverified records. `verify-data` checks the explicit status and the provenance fields; the database check enforces the publishable state.

## 020: Keep ODOP as its own table in Phase 1

Date: 2026-11-15
Context: The Phase 1 table list names GI and specimen provenance but not ODOP. Decision 014 already requires ODOP to be a separate claim with an official source and district-level record.
Options: Fold ODOP into `gi_record`; omit it until a later phase; add the separate table now.
Decision: Create `odop_record` with district, product name, source URL and verification date. No ODOP badge is possible without a row.
Consequences: GI and ODOP stay separate claims in the schema and the report. The seed accepts `odopRecord: null` for all four current crafts. The fill-in checklist must add a row only after the official list names the product for that district.

## 021: Database sessions in secure cookies, not role-bearing JWTs

Date: 2026-11-15
Context: The app needs sign-out, account deletion and an immediate role change when an admin is promoted. A signed JWT that carries `role` would keep the old role until it expired.
Options: A JWT with a role claim; an opaque Better Auth session row referenced by a cookie; both.
Decision: Use Better Auth's database session. The browser holds an opaque session token in an `httpOnly`, `sameSite=lax` cookie; `advanced.useSecureCookies` is true in production. `getSession()` reads the session and user row on the server, and the role comes from that row, never from a cookie field.
Consequences: Sign-out and account deletion revoke access on the next request. A role change is visible immediately. Each request does one session lookup, deduplicated per render by React `cache`. A stateless JWT would be faster but would make revocation and role changes a separate problem.

## 022: proxy.ts is not the security boundary

Date: 2026-11-15
Context: Next.js middleware and the renamed `proxy.ts` can redirect before a page renders, but framework-level path matching has been bypassed before (CVE-2025-29927), and a Server Action is a POST endpoint that can be called without rendering the page that contains the form. Render-time gating therefore cannot protect a mutation.
Options: Put the session and role check in the proxy; check only in pages; check in the proxy for navigation and repeat the check in the data layer and every action.
Decision: `src/proxy.ts` checks only that a session cookie exists and redirects signed-out visitors to `/sign-in`. `requireSession()` and `requireRole()` in `src/server/auth` are the authorization boundary. The `(app)` and `(console)` layouts use them, the account query uses `requireSession()`, and every protected Server Action calls the guard before reading or writing data.
Consequences: A direct POST to a curator action is rejected even though it bypasses the UI. The proxy remains cheap and does not touch the database. The cost is one more guard call in each action; that is the check the viva should point at.

## 023: Better Auth hashes passwords

Date: 2026-11-15
Context: Password storage is easy to get wrong, and a second hashing implementation would add a dependency and a migration path for no benefit.
Options: Hash with bcrypt or Argon2 in the app; let Better Auth's email/password provider hash; store a password digest manually.
Decision: Better Auth hashes with scrypt and stores the digest in `account.password`. The app never hashes, logs or returns a password. The configured minimum is 8 characters and the maximum is 128.
Consequences: The sign-up and sign-in actions pass plaintext only over HTTPS to Better Auth and never persist it. A future switch to Argon2 is a Better Auth configuration change plus a rehash on sign-in, not a schema change. Password reset and email verification are deferred because no email provider is configured.

## 024: Account deletion uses a transaction and accepts one storage caveat

Date: 2026-11-15
Context: "Delete my data" must remove inspections and their stored images. Postgres can cascade rows, but it cannot delete Blob objects atomically with a database commit.
Options: Delete Blob objects first, then rows; delete rows first, then Blob objects; keep a tombstone and a background job.
Decision: Read the user's inspection image paths, delete those Blob objects inside the interactive transaction, then delete the inspection rows and the user row in the same transaction. The user row cascades sessions, accounts, matches and indicator results. If the storage call fails, the transaction rolls back and the action returns an error instead of claiming success.
Consequences: The common path removes both stores in one user action. If Blob deletion succeeds and the database commit then fails, the images are gone but rows remain; that is the safe direction for a privacy request, and the action reports the failure. A future background cleanup job can reconcile orphaned paths, but it is not needed for this scale.

## 025: ADMIN_EMAIL bootstraps the first administrator

Date: 2026-11-15
Context: The first admin cannot be created by a curator, and a public "make me admin" form would be a privilege-escalation hole.
Options: A seed script with a fixed password; a CLI promotion command; a server-only environment variable checked at sign-up and sign-in.
Decision: `ADMIN_EMAIL` is an optional server-only variable. Sign-up and sign-in call `promoteConfiguredAdmin()`; the matching account is updated to `admin` in the database. The field is never accepted from the client.
Consequences: The operator sets the address before creating the account. Sign-in repeats the promotion so an existing account can be bootstrapped later. Changing `ADMIN_EMAIL` to another address and signing in with that address promotes it; the variable should therefore be controlled like any other secret configuration. Because email verification is not configured, this bootstrap is only safe while registration is controlled: create the admin account before opening sign-up, or add email verification before a public launch. There is no public role form.

## 026: Static craft pages read the curated JSON; the GI directory reads the database

Date: 2026-11-15
Context: `/crafts` and `/crafts/[slug]` must be static and generated with `generateStaticParams`, but the project has no database available in the build environment. The curated `data/crafts/*.json` files are the reviewed source that the seed writes to Postgres. The GI directory is the one public read that must reflect curator publication.
Options: Query Postgres for every public page and require a database at build; serve every public page from a deployment-time copy of the JSON; add a hidden fallback that switches from database to JSON when a connection fails.
Decision: Build the landing page, craft index and craft pages from the curated JSON. Read the published GI list from Postgres through a tagged cache. Do not add a failure fallback.
Consequences: Craft pages build and prerender without a database, and the public files are the same source the seed consumes. A craft or GI change that only reaches Postgres is visible on `/gi` after the cache tag clears, but a craft page keeps its build-time GI status until the next deploy. The inconsistency is acceptable while no GI publish form exists; a future change moves the craft page GI rail to a tagged database read once build-time database access is available. The no-fallback rule keeps a database failure visible instead of silently serving stale legal fields.

## 027: GI directory is dynamic per request, with a tagged database cache

Date: 2026-11-15
Context: Search and state filters must stay in `searchParams`, so the route cannot be a single static HTML file. The published GI list changes rarely and is read often.
Options: Render every search combination statically; make the page and query fully dynamic; keep the page dynamic and cache the database read with a tag and a time limit.
Decision: `export const dynamic = "force-dynamic"` on `/gi`; wrap `listPublishedGiRecords()` in `unstable_cache` with tag `gi-records` and `revalidate: 3600`. Curator mutations call `revalidateTag("gi-records", "max")`. Filtering happens in memory on the cached list.
Consequences: Each request can render a new search URL without a build, while the database read is shared for an hour and invalidated by a curator change. `revalidateTag` with the `"max"` profile serves stale data while refreshing, so the first request after a publish may still show the previous list briefly. The page itself is not cached, which is what makes the URL search work. A future scale problem would move filtering into SQL, but four crafts do not justify it.

## 028: Specimen preview uses an intercepting route and a native dialog

Date: 2026-11-15
Context: A specimen link should open over the craft page without losing the page, but the same URL must work when shared or refreshed.
Options: Client-only modal state; a separate route with no modal; an `@modal` slot with a `(.)` intercepting route and a full page fallback.
Decision: Keep the full page at `/crafts/[slug]/specimens/[id]` and add `@modal/(.)specimens/[id]` over the craft route. The intercepted page renders the same `SpecimenSheet` inside a native `<dialog>`; closing it navigates back to the craft page. Direct navigation renders the full page.
Consequences: The modal is an enhancement and the record remains linkable, printable and crawlable. Native `<dialog>` supplies focus trapping, Escape handling and a backdrop; the app adds a labelled close control. The modal route needs a `default.tsx` that returns null. The intercept cannot be demonstrated with real data until a verified specimen manifest exists.


## 029: Public craft reads move to Postgres with a curated fallback

Date: 2026-11-15
Context: Phase 3 built the craft pages from curated JSON because the build environment had no database. Phase 4 adds curator editing and a verification workflow whose result must appear on the public craft page, so a write-only console would be misleading. The project still needs a build that works without a database.
Options: Keep JSON-only public pages and accept that database edits never appear; require Postgres at build; read Postgres first, fall back to the reviewed JSON when the database is absent, and revalidate narrow cache entries after mutations.
Decision: Public craft summaries and details read Postgres first through `unstable_cache`; when the query fails or the database has no craft rows, the reviewed `data/crafts/*.json` files supply the page. Craft pages use ISR with a 60-second floor. Mutations call `revalidateTag` for `crafts`, `craft:<slug>`, `craft-specimens:<slug>` or `specimen:<id>`, then revalidate the exact page path.
Consequences: This supersedes decision 026. A fresh checkout still builds without a database, and a deployed site reflects curator changes after the targeted revalidation. The fallback is deliberately visible in the server log rather than silent. A database that is reachable but empty still shows the curated files; a database failure cannot turn a legal GI field into an old value without the log. The cost is two possible sources during a build, which is why the fallback is limited to page reads and never used for writes or mutations.

## 030: Specimen lifecycle is a pure state machine, committed with its audit row

Date: 2026-11-15
Context: `draft -> verified -> retired` has to be tested without a database and enforced consistently by the action, the database and the UI. A status change without a history row is not defensible in a viva.
Options: Put the transition rules in the Server Action; use a database trigger; write a pure function and call it from the action inside a transaction.
Decision: `src/features/specimens/state-machine.ts` owns the allowed transitions, the curator/admin role check and the four-eyes rule. The action fetches the row, calls the function, then updates the status and inserts `audit_log` in one `postgres.js` transaction with a conditional update on the old status. A creator can never verify their own specimen, including an admin who created it. Verification also requires at least one reference image.
Consequences: Table-driven Vitest cases cover every transition and error code. The conditional update prevents two reviewers from both verifying the same draft. The audit row commits only when the status update commits, so a failed audit insert rolls the status back. Retiring keeps the original verifier fields; the audit history records the change.

## 031: Reference-image uploads use a route handler, server embeddings and a private Blob

Date: 2026-11-15
Context: The browser must show upload progress and per-image errors. Server Actions have a low default body limit and do not expose upload progress. The embedding must not run in the browser because the Gemini key is server-only. Test runs must not call a paid model.
Options: Raise the Server Action limit; upload through a route handler; send the embedding from the browser; call Gemini in CI.
Decision: `POST /api/v1/specimens/[id]/images` accepts multipart form data, checks `Content-Length`, checks the file signature (not the browser MIME type), decodes and re-encodes with sharp, rotates by EXIF orientation and drops metadata, hashes the stored bytes, calls `embedImage()` on the server, stores the private WebP through `storeReferenceImage()`, and inserts `reference_image` plus its audit row in a transaction. The client uses XHR for progress. `EMBEDDING_PROVIDER=fixture` is an explicit local/CI seam that returns a deterministic vector; it must never populate a production corpus. The upload route also checks same-origin for browser mutations.
Consequences: The 4.2 MB file cap stays under Vercel's approximately 4.5 MB function limit. The database row and audit commit together; if the insert fails after the Blob write, the route deletes the orphaned object. The fixture provider makes the Playwright workflow runnable without a paid API, but image quality and embedding quality are not tested by it. A future public reference-image read route is still separate work; the storage path is not returned to the browser.

## 032: A GI record cannot be verified without an official source URL

Date: 2026-11-15
Context: Decision 019 enforced this at publish time. Phase 4 adds a form that can mark a record verified, so the rule must hold before the form writes, not only when the record is published.
Options: Trust the form's select; validate only in the action; add a Zod refinement and a database check.
Decision: `giUpdateSchema` refines the form so `verificationStatus = 'verified'` requires `sourceUrl`; the action validates with that schema; migration `0002_spotty_cloak.sql` adds `gi_record_verified_source` to the database. Verification also sets `verified_at` and `verified_by`; changing the source clears the previous checked date by writing a new one.
Consequences: The invalid state cannot be written by the form, a direct database client or a future API. The form shows the field error before the request, and the database is the final backstop. A record whose official source does not state a value keeps that value null; it does not get a guessed registration number or year.

## 033: Guests can run one inspection; an account raises the allowance

Date: 2026-11-15
Context: Decision 010 required an account for every inspection. That made the first interaction expensive and left no way to show the report before sign-up, while the Phase 5 brief explicitly asks for a guest quota. A guest still needs a history that survives a reload, and the same inspection must not be reusable from another browser by guessing an id.
Options: Keep the account requirement; allow anonymous inspections with no ownership; issue a random guest token and store only its hash.
Decision: `inspection.user_id` is nullable. A guest gets a random 32-byte token in an HTTP-only cookie; the database stores its SHA-256 hash. The guest quota is one inspection per 24 hours keyed by a hashed request IP. A signed-in owner gets ten per 24 hours. This supersedes decision 010.
Consequences: A guest report is readable only in the browser holding the cookie, or through an enabled share link. Clearing cookies loses access to the guest history without deleting the rows. Signing in does not automatically claim old guest rows; the history stays scoped to the browser that created it. The quota is a simple daily limit, not a distributed rate limiter.

## 034: Inspection images are private, stream through the application and are deleted with the report

Date: 2026-11-15
Context: Buyer photographs are more sensitive than reference images and must be visible only to the owner or a share viewer. Vercel Blob private objects cannot be exposed with a public URL. A share viewer has no session, so the image request needs the same token as the report.
Options: Public Blob URLs; presigned URLs; a private Blob store read through a route handler.
Decision: Store inspection images under `inspection-images/<inspectionId>/` with `access: "private"`. `GET /api/v1/inspections/[id]/images/[imageId]` checks the inspection owner session, guest hash or enabled share token before streaming the object. Reference images are served only from verified specimens. Deleting a report removes the rows first, then the stored objects; a Blob failure is logged and does not resurrect the report.
Consequences: Every image request costs an application invocation and a Blob read. The storage path never reaches the browser. The route sets `private, max-age=300`, inline disposition and `nosniff`. A missing object is a 404, not a broken public URL.

## 035: Share links are random, read-only and revocable

Date: 2026-11-15
Context: A buyer may need to show a report to a seller, friend or conservator who has no account. Making the report public would make it enumerable and permanent. A short or guessable token would let an attacker scan reports.
Options: Public report URLs; signed-in-only sharing; a random token stored on the inspection and an `enabled` flag.
Decision: Generate a 24-byte base64url token when sharing is first enabled, store it on the inspection and compare it exactly. Sharing is off by default. Disabling keeps the token so re-enabling restores the same link but stops access while off. The shared page and its images are read-only and carry `noindex`/`no-referrer` metadata.
Consequences: Anyone with the full URL can read the report and its photographs; that is the intended capability. The token is in the URL and therefore in browser history and server logs, so it must never be printed in application logs. The owner can turn sharing off or delete the inspection at any time.

## 036: The vision provider has a fixture seam, but production reports use Gemini

Date: 2026-11-15
Context: An end-to-end inspection test must exercise upload, storage, retrieval, scoring and report rendering without spending a paid Gemini quota. A real provider is still the only implementation that can produce meaningful observations.
Options: Mock the route in Playwright; call Gemini in CI; add an explicit provider interface with a deterministic fixture.
Decision: `VisionModel` and `ImageEmbedder` are interfaces. `VISION_PROVIDER=gemini|fixture` and `EMBEDDING_PROVIDER=gemini|fixture` choose the implementation. The fixture providers are deterministic and local; Playwright defaults to them and the inspection test skips if the running server was started without them.
Consequences: The seam is testable and the browser never holds a model key. Fixture observations are not evidence and must never populate production data. The test proves orchestration and rendering, not model accuracy or visual quality.

## 037: The report shell streams before the detailed sections

Date: 2026-11-15
Context: The vision call and the indicator/reference reads are slower than the inspection header. Waiting for all of them before sending any HTML makes the report feel broken, especially on a phone. The requested interaction also creates the inspection before the report so the route can stream.
Options: Run the vision call during report rendering; block until everything is ready; create the inspection first and run the analysis from a client trigger while report sections stream with Suspense.
Decision: `POST /api/v1/inspections` creates the row, images, embeddings and matches. The report page renders the shell and band immediately and wraps the indicator, photo, loupe and reference sections in `Suspense`. `AnalysisTrigger` posts the analysis request once from the client. A failed or queued inspection shows an honest status and a retry action instead of an empty report.
Consequences: The user sees the record and a living status while slower work finishes. There is a second request and a claim state to reason about; the claim update prevents two tabs from running the same analysis. The report is not a single server render and must be tested as a flow.

## 038: The model never chooses the band

Date: 2026-11-15
Context: A language model can produce a confident sentence that sounds like a verdict. Letting it choose “consistent” or “inconsistent” would make the result hard to test, reproduce or explain and would invite false reassurance.
Options: Ask the model for a band; ask for indicators and compute the band; ask for both and let a rule choose.
Decision: The schema contains indicators only: feature id, verdict, confidence and one observation. `scoreInspection()` is pure, table-tested and owns the four bands and coverage/concern rules. All thresholds live in one versioned config, and the model id and threshold version are persisted.
Consequences: The same indicators always produce the same band under the same version. The model can still be wrong about a visible feature, so the UI states confidence and limits. A threshold change is a versioned code change, not a hidden prompt edit.

## 039: Rate limits use atomic Postgres fixed windows, not process memory

Date: 2026-11-16
Context: The app runs on serverless instances that do not share process memory. An in-memory counter would reset on every cold start and would not stop credential stuffing or repeated analysis across instances. The app already requires Postgres for auth and inspections, so a database limit does not add a new hard dependency.
Options: In-memory map; Redis; Postgres fixed-window rows; provider-level WAF.
Decision: `rate_limit` stores one row per HMAC-SHA256 key with a count and reset time. An atomic upsert increments the current window or starts a new one. Sign-in is limited by hashed IP and hashed email, sign-up by hashed IP, and analysis by inspection, actor and IP hash. The key is an HMAC of scope plus identifier using `BETTER_AUTH_SECRET`; raw emails and IPs are not stored in this table. A database error logs a warning and fails open.
Consequences: Concurrent requests cannot both read the same count and exceed the limit. There is one row per active key and expired rows are not automatically deleted yet, so a cleanup job or index on `reset_at` is a later operational task. Fail-open is a deliberate availability tradeoff: auth and inspection would already fail without the database, but the rate limiter itself does not turn a transient database error into a sign-in outage. Migration: `drizzle/0004_rate-limit.sql`.

## 040: Security headers are static, with CSP tightened after compatibility

Date: 2026-11-16
Context: The app had no CSP or explicit clickjacking, MIME-sniffing, referrer or permissions policy. Next.js injects inline bootstrap scripts and the current Tailwind output uses inline styles, so a strict nonce policy needs a separate change and a browser regression pass.
Options: No CSP; a static policy with `'unsafe-inline'`; a nonce/hash policy now; a report-only policy indefinitely.
Decision: `next.config.ts` sets one static policy on every route: `default-src 'self'`, no objects, no framing, forms only to self, scripts/styles self plus `'unsafe-inline'`, images self/data/blob, connections self. It also sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, a narrow `Permissions-Policy` and `Cross-Origin-Opener-Policy: same-origin`.
Consequences: The frame, object, base-uri and form-action restrictions work now. `'unsafe-inline'` leaves the script-injection benefit incomplete, so a nonce policy is the next step rather than a claim that the CSP is complete. The header is static, so it was checked over HTTP on a production build rather than only in source.

## 041: Uploaded bodies are capped by streamed bytes and unexpected failures carry a reference

Date: 2026-11-16
Context: A `Content-Length` check can be absent or misleading, and buffering a multipart body without a real cap exposes the server to memory exhaustion. User-facing 500s also need a value that can be matched to a structured log line without leaking an internal error.
Options: Trust `Content-Length`; use a platform body limit only; read the stream and stop at the cap; return raw errors.
Decision: Both multipart routes check the declared length for an early rejection, then `readFormDataWithLimit()` reads the request stream, counts actual bytes and throws `BodyTooLargeError` before calling `formData()`. Route handlers and pipeline failures that are unexpected log a random reference with context and include that reference in the safe response; expected validation errors stay field-specific. `allowedOrigin()` is the one browser-mutation origin check.
Consequences: A missing or false `Content-Length` cannot bypass the cap, and the limit is enforced before multipart parsing. The whole accepted body is still held in memory up to the configured cap, so the cap must stay below the platform limit. Reference IDs are safe to show to a user but must be treated as log correlation values, not secrets.

## 042: The submission is English-only

Date: 2026-11-16
Context: A Hindi interface was implemented late in Phase 9, but it introduced a locale cookie, a second message catalogue, Devanagari fonts and extra browser checks close to the submission deadline. The project is graded and demonstrated in English, and the extra surface increased the risk of a half-checked screen.
Options: Keep the Hindi interface; keep it with less coverage; remove it and submit one complete English interface.
Decision: Remove the Hindi interface before submission. `messages/hi.json`, the locale switcher, the locale cookie, the Devanagari fonts and the `html[lang="hi"]` CSS are deleted. The request config returns English, and `<html lang="en">` is fixed. The English copy remains in `messages/en.json` so the UI strings stay in one place.
Consequences: No route reads a locale cookie, so the locale-driven dynamic rendering is gone. The remaining pages keep their own caching rules. There is no language claim in the README, no untranslated screen and no second font stack to test. The PDF, review queue and offline encyclopedia are unaffected.

## 043: PDF export is a print view, not a server PDF renderer

Date: 2026-11-16
Context: A server-rendered PDF needs an embedded font pipeline and careful pagination. A broken print layout would be worse than no PDF export. The browser already has the user's fonts and print dialog.
Options: Add a server PDF library; generate a PDF in the browser; provide a print-quality HTML report and use the browser's Save as PDF.
Decision: `/inspections/[id]/print` renders the same report components with print CSS. The page and the normal report both call `getReportLocaleCopy()` for the limits and next steps, so the printed copy cannot drift from the screen. A client button calls `window.print()`; the public header, footer and controls are `print:hidden`.
Consequences: There is no generated PDF file or email attachment; the user chooses Save as PDF in the browser. The route keeps the same owner, guest or share-token access check and never exposes private images without it. The browser's print engine, not the app, handles font rendering and pagination. The print layout is checked by source tests and the production build, not by a printed-paper review.

## 044: One curator note per inspection, with an audit row

Date: 2026-11-16
Context: A buyer may want a second pair of eyes on a completed report. A free-form message thread would add notifications, unread state and moderation that the deadline cannot support. The valuable record is a short curator observation and who wrote it.
Options: A chat thread per report; an email handoff outside the app; one review row per inspection with pending and answered states.
Decision: `inspection_review` has a unique `inspection_id`, a required signed-in requester, a status (`pending` or `answered`), a note, and the responding curator and timestamp. Only the signed-in owner of a completed report can request. `requireRole("curator", "admin")` guards the response action; the note is 20 to 2,000 characters and the update plus `audit_log` insert are one transaction. Curators may read a report by role so they can answer from `/console/reviews`, but they still cannot edit or delete it there.
Consequences: One request and one note; no thread, email or push notification. A guest owner sees a sign-in prompt instead of a request form. Retiring or deleting the inspection cascades the review. The curator note is visible to the owner on the report and does not change the band or become a certificate. Migration: `drizzle/0005_inspection-review.sql`.

## 045: The offline encyclopedia caches public craft and GI pages only

Date: 2026-11-16
Context: The PWA should install and keep the craft encyclopedia readable on a weak or absent connection. Reports and curator tools contain private or privileged data and must not be served from a shared cache. A Workbox build step would add dependencies and configuration for a small route set.
Options: A PWA plugin with generated precache; a hand-written manifest and service worker; caching every same-origin page.
Decision: `public/manifest.webmanifest` supplies install metadata and 192 px, 512 px and maskable icons. `public/sw.js` pre-caches `/`, `/crafts`, `/gi` and `/offline`, uses network-first with a cache fallback for those navigation routes and cache-first for `/_next/static/` and `/icons/`, and leaves `/api/`, `/console`, `/inspections`, `/account` and `/sign-in` untouched. The service worker registers only in production through `PwaRegister`.
Consequences: Installation is offered by the browser; there is no custom install prompt. A craft or GI page must be visited once while online before it is available offline, and cached HTML can be stale until the next successful network response. Reports, images and curator pages are never cached. Changing the cache policy requires bumping `VERSION` in `sw.js`. The manifest and worker are checked by unit tests and the production build, not by an installed-device test.
