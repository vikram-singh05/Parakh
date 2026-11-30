# Demo script

Target length: 4 minutes 20 seconds. Hard limit: 5 minutes. The demo has three jobs: show the buyer path, show one Inconclusive report and explain why that is the correct result, and show the curator path. It ends with one architecture sentence, not a slide tour.

## Before recording

- Use the seeded local database, real reference images and the real Gemini providers. Do not demo with fixture providers unless the recording is explicitly labelled “wiring test”; fixture output is not visual evidence.
- Prepare two finished reports: one whose band is `Consistent with the nearest references` and one whose band is `Not enough visible evidence`. Open both before recording. Do not record a live run whose result you have not already seen.
- The Inconclusive report should come from a case that passed the quality gate but did not produce enough assessable evidence or did not clear the craft margin rule. Do not manufacture it by editing the database or the band. If the local corpus cannot produce one, say so in the recording and show the no-craft comparison state; do not pretend a different band is Inconclusive.
- Sign in to one curator account in a second browser profile. Have a draft specimen with a reference image ready. Keep a second curator or administrator account available for the verification step, because the creator cannot verify their own record. Use an administrator for the audit shot; `/console/audit` is admin-only.
- Use a 1440 x 900 window, browser zoom at 100%, no bookmarks bar, no personal email or token visible. Close other tabs.
- Record at 30 fps if possible. Speak at about 130 words per minute. The narration below is written to fit the time boxes; rehearse it once with a timer.

## Storyboard

| Time | On screen | Action | Narration |
|---|---|---|---|
| 0:00–0:20 | `/` | The landing page is already loaded. Hold on the headline and the five-view strip. | “Parakh is an inspection notebook for Indian handicrafts. A buyer photographs the details a mill can copy, and the app compares them with verified reference pieces. It does not certify an object. It tells you what the photographs support and what they cannot.” |
| 0:20–0:45 | `/inspect` | Point to the overall, macro and reverse cards. Add the prepared photographs one by one. Let the previews and the `3 / 3` counter appear. | “The buyer path starts with three required views: overall, macro and reverse. Border and label are optional. The browser compresses each image, and the server still checks the signature, the EXIF data, the size and the quality. A dark or blurred photo gets a specific retake message.” |
| 0:45–1:05 | `/inspect` | Hover the optional border card, then click **Compare with references**. Keep the progress state visible. | “The server embeds the accepted images and searches only verified reference images. The nearest references are ranked per craft. If the best craft does not clear a similarity floor and a margin over the runner-up, the app refuses to name a craft.” |
| 1:05–1:35 | Completed report, consistent case | Show the header, the band “Consistent with the nearest references”, confidence and “Why this band”. Scroll slowly through the indicator rows. | “This report is deliberately narrow. The band is one comparison, not a certificate. Confidence and the reason are shown next to it. Each visible feature has one of four readings: agrees, conflicts, no clear signal, or not visible. The model writes the observation; it does not choose the band.” |
| 1:35–2:05 | Same report | Open one loupe comparison. Move the lens once, then point to the reference credit. Scroll to “What this report cannot say”. | “The loupe compares the buyer’s detail with the nearest verified reference, with the similarity and the credit. The limits are part of the report: a photograph cannot establish fibre, dye chemistry, workshop, maker, age or legal origin. That is not a disclaimer bolted on at the end; it is the product boundary.” |
| 2:05–2:45 | Inconclusive report | Open the prepared report. Hold on “Not enough visible evidence”. Point to the missing views or the no-craft sentence. Scroll to “What to check next”. | “This is the result I most want you to see. The band is Inconclusive: not enough visible evidence. That is correct, not a failure. The photographs passed the quality gate, but they did not show enough of the checklist, or no craft cleared the margin rule. The app refuses to turn thin evidence into a confident story. It lists what is missing and what to ask for next.” |
| 2:45–3:20 | `/console/specimens/[id]` | Show the draft specimen, its provenance, licence and credit, and the uploaded reference image. Scroll to the verification control. | “The curator path is separate. A curator creates a draft with provenance, licence and credit, and uploads at least one reference image. The upload is checked and re-encoded on the server, and the embedding is generated there. A reference does not enter retrieval until a second curator or administrator verifies it.” |
| 3:20–3:40 | Verification result and audit | Sign in as the second curator or administrator, click **Verify specimen**. If that account is a curator, switch to an administrator, open `/console/audit`, and show the new row. | “The creator cannot verify their own record. The status change and the audit row are written in one transaction, so a verified record cannot exist without its history. The public craft page is revalidated only for that craft.” |
| 3:40–4:05 | Architecture slide or `docs/ARCHITECTURE.md` | Show the context diagram, not a code tour. Point to Next.js, Postgres with pgvector, Blob and the two provider seams. | “One architecture sentence: Next.js server code owns the pages, actions and private reads; Postgres with pgvector owns the durable facts and retrieval; Blob owns private image bytes; and Gemini sits behind two server-only seams, with the band decided by fixed, versioned code rather than by the model.” |
| 4:05–4:20 | Back to the landing page or a closing slide | Stop moving. | “The evaluation design and harness are in the repository, but there is no labelled held-out set yet, so we do not claim an accuracy number. The next step is to collect that set and run it. Thank you.” |

## What each shot must prove

- **Landing:** the product is about photographic comparison, not an authenticity verdict.
- **Capture:** the server validates the images; the browser is not trusted.
- **Consistent report:** the evidence is itemised and the limits are visible.
- **Inconclusive report:** refusal is a designed outcome, and the report explains what is missing.
- **Curator path:** provenance and four-eyes verification are real workflow steps, not a mock form.
- **Audit:** a status cannot exist without its history.
- **Architecture line:** one sentence connects the UI, the database, private storage and the two AI seams.

## If something fails on camera

Do not improvise a claim. If a live upload fails, say “the local provider did not complete this run” and cut to the prepared report. If the prepared Inconclusive case is missing, say that the local corpus has no such case, show the code path in `docs/EVALUATION.md` and `src/server/ai/scoring.ts`, and explain what would produce it. A short honest failure is better than a fabricated success.

## Cuts to make first if time runs short

Keep the landing (15 seconds), the Inconclusive report (40 seconds), the curator verification (35 seconds) and the architecture sentence (20 seconds). Drop the second report walkthrough and the audit shot. The Inconclusive explanation and the architecture line are the two parts the viva is most likely to ask about.
