# Design plan

Status: Phase 5 implementation. The direction and tokens below are the build specification; the public layout, landing page, craft register, craft sheet, capture flow, report and loupe implement them in `src/styles/globals.css`, `src/app/(public)/` and `src/features/inspections/`.

## 1. Direction

Parakh should look like an assay sheet on a conservator's workbench: paper, rules, specimen labels, measured type and one magnifier. It should not look like a marketplace, a craft boutique or an AI product.

The name means assay or appraisal. The interface takes that literally.

## 2. First draft, before critique

### 2.1 Draft tokens

| Token | Hex | Use |
|---|---|---|
| Cream | `#F5F0E6` | Page background |
| Ink | `#211E19` | Text |
| Terracotta | `#B4552D` | Primary action and accent |
| Sage | `#70805F` | Supporting indicator |
| Ochre | `#C9A24A` | Caution |

### 2.2 Draft type

Playfair Display for headings; Inter for body and controls.

### 2.3 Draft layout

A centred hero with a large headline, two buttons, three icon cards for the main benefits, and a row of rounded craft cards. The report was a stack of rounded cards with a coloured badge at the top.

```text
+------------------------------------------+
|                 PARAKH                   |
|          Is your craft authentic?        |
|                                          |
|       [Start an inspection]  [Explore]   |
|                                          |
|   [icon] Compare   [icon] Learn   [icon] |
|   [craft card] [craft card] [craft card] |
+------------------------------------------+
```

### 2.4 Draft principles

Warm, handmade, trustworthy, simple.

## 3. Critique against the generic-tells list

| Generic tell | Where it appeared in the draft | What changed |
|---|---|---|
| Warm cream background with a high-contrast serif and a terracotta accent | The whole palette was cream, Playfair and terracotta. It is the default "artisan" combination. | Cool limestone paper, indigo ink, indigo-vat primary, madder for concerns. The serif is Newsreader, not Playfair. |
| Centred hero plus three icon cards | The landing page was exactly that shape. It would fit any craft marketplace. | Asymmetric split: a ruled capture sequence on the left, a specimen card on the right. No icon cards. |
| Identical rounded cards with the same radius and soft shadow everywhere | Benefits, crafts and report indicators were all cards. | Craft list becomes a register table. Report indicators become ruled rows. Hairlines carry structure. |
| Tracked all-caps eyebrow above every heading | Planned for every section. | Removed. Section headings are plain and left-aligned. A rule separates sections. |
| One word of a headline in italic or an accent colour | The draft headline used an accent on "authentic". | The headline is one sentence in one colour. No decorative emphasis. |
| Fade-and-slide-up on every section; lift-on-hover on every card | Planned as the default motion. | One orchestrated moment when a report assembles. Other motion responds to an action. |
| Icon beside every bullet; an arrow on every link | The benefits row used ticks and arrows. | Text labels and rules. The only numbered sequence is the capture order, which is a real sequence. |
| Stock photos of smiling people; fake logo walls, stats or testimonials | Considered for the landing page. | Removed. Real licensed craft photographs with credit. No invented proof. |
| Unmodified shadcn defaults | The first plan assumed shadcn cards and dialogs. | No component library. Native dialog and hand-built components. |
| Near-black background with one acid accent | Considered as the "premium" alternative. | Rejected. The product is a daylight inspection, not a dark dashboard. |
| Glassmorphism and gradient decoration | Considered for the report header. | Rejected. Flat paper, rules and one ink wash. |

The first draft's principles were adjectives. They did not decide anything. The revised principles are rules we can use to reject a screen.

## 4. Revised plan

### 4.1 Colour tokens

Six base tokens, named after materials and dyes. Washes are derived with `color-mix` in CSS, so they are not separate tokens.

| Token | Hex | Role | Contrast on paper |
|---|---|---|---|
| `--paper` | `#EEF0EB` | Page and sheet background, a cool limestone rather than cream | Base |
| `--ink` | `#17202A` | Body text, rules, specimen labels | 14.4:1 |
| `--vat` | `#2B4A6B` | Primary action, links, focus ring, selected state | 8.0:1 |
| `--madder` | `#9E3B2E` | Concern, destructive action, form error | 5.9:1 |
| `--weld` | `#7C5E18` | Caution, quality warning, limited evidence | 5.3:1 |
| `--verdigris` | `#2E6B5B` | Supporting indicator, successful save | 5.4:1 |

Paper text on `--vat` is 8.0:1. Secondary text is `--ink` at 64 percent opacity on paper, which stays above 4.5:1 at body size. Hairlines are `--ink` at 14 percent. Semantic states always combine a colour with a glyph and a text label: supports is a filled triangle and "supports"; neutral is a filled circle and "neutral"; concern is an inverted triangle and "concern"; not assessable is an open circle and "not assessed".

No gradients. No colour-only meaning. No coloured text below 14 px except the 13 px label style, which uses `--ink` or one of the tokens above at the tested ratios.

### 4.2 Type

| Family | Role | Why |
|---|---|---|
| Newsreader | Display headings, craft essays, the report title | A variable serif with an editorial, slightly calligraphic character. It reads as a published catalogue, not a startup headline. |
| Archivo | Body, controls, tables, measurements, labels | A sturdy grotesque with a narrow width and tabular figures. It contrasts with Newsreader in structure, not just weight. |

Neither family is Inter, Roboto, Poppins, Space Grotesk, Playfair Display or DM Sans. Both load through `next/font/google` with Latin subsetting. The interface is English-only, so no second script or font fallback is claimed.

Type scale:

| Token | Size | Line height | Use |
|---|---|---|---|
| `--text-2xs` | 0.8125rem / 13 px | 1.3 | Labels, specimen IDs, credits |
| `--text-sm` | 0.875rem / 14 px | 1.45 | Table cells, metadata |
| `--text-base` | 1rem / 16 px | 1.55 | Body |
| `--text-lg` | 1.125rem / 18 px | 1.45 | Lead paragraphs |
| `--text-xl` | 1.375rem / 22 px | 1.3 | Section headings |
| `--text-2xl` | 1.75rem / 28 px | 1.2 | Page headings |
| `--text-3xl` | 2.25rem / 36 px | 1.1 | Craft titles |
| `--text-display` | `clamp(2.75rem, 7vw, 4.5rem)` | 1.02 | Landing headline only |

Body measure is 62 characters. Headings are left-aligned. Numbers in tables use `font-variant-numeric: tabular-nums`.

### 4.3 Layout concept

One sentence: a ruled twelve-column assay sheet with a narrow metadata rail, where the object photograph is evidence and the loupe is the only expressive element.

Landing page:

```text
+------------------------------------------------------------------+
| PARAKH        Crafts   GI register   How it works      Sign in   |
+------------------------------------------------------------------+
|                                                                  |
|  Photograph the details              +------------------------+  |
|  a mill can copy.                    | SPECIMEN 014           |  |
|                                      | [macro photograph]     |  |
|  We compare the weave, the           | Banarasi brocade       |  |
|  border and the reverse with         | kadhwa, silk, zari     |  |
|  verified reference pieces.          | Varanasi               |  |
|                                      | ---------------------- |  |
|  [Start an inspection]               | See the loupe          |  |
|  [Browse the crafts]                 +------------------------+  |
|                                                                  |
|  CAPTURE ORDER                                                   |
|  01 overall      02 macro      03 reverse      04 border         |
|  ------------    ----------    ------------    -----------       |
|  the whole piece  the surface   the back        the edge          |
|                                                                  |
+------------------------------------------------------------------+
|  THE REGISTER                                                    |
|  Craft                     GI record      Reference pieces        |
|  Kashmir Pashmina          published      4                       |
|  Banarasi brocade          published      4                       |
|  Jaipur blue pottery       published      4                       |
|  Channapatna toys          published      4                       |
+------------------------------------------------------------------+
|  What a report can say             What it cannot say            |
|  Visible features compared         Fibre, dye, workshop, age     |
|  with verified pieces.             or legal origin.              |
+------------------------------------------------------------------+
|  Credits   Privacy   Limits                                      |
+------------------------------------------------------------------+
```

The specimen ID, craft details and GI status in this wireframe are illustrative. The built page reads the real craft files, shows zero verified pieces while the corpus is empty, and shows a GI record only when its provenance check passed. The right-hand card is labelled "Reference photograph", not "Specimen 014", because the landing image is licensed but has not passed the specimen checklist.

The capture order is numbered because it is a sequence. The craft register is a table because the four crafts are compared, not advertised.

Report page:

```text
+------------------------------------------------------------------+
| Inspection 7f3a · Banarasi brocade        [Share] [Print]        |
+------------------------------------------------------------------+
| +-------------------------------+   BAND                         |
| | user overall   reference 014  |   MIXED                        |
| | [photo]        [photo]        |   The border weave is          |
| |          (o) loupe            |   consistent with the          |
| |                               |   reference pieces. The        |
| | 1x  [-] [====] [+]  [grid]    |   reverse could not be         |
| +-------------------------------+   assessed from this photo.    |
|                                     Confidence: Medium           |
|                                     Three of five features were  |
|                                     visible.                     |
+------------------------------------------------------------------+
| INDICATORS                              NEAREST PIECES           |
| Feature             Verdict    Conf.    +------+ 0.71            |
| Float-weave edge    supports   high     | ref  | kadhwa border   |
| Reverse threads     not ass.   low      +------+                 |
| Zari lustre         neutral    medium   +------+ 0.68            |
| Motif repeat        supports   medium   | ref  | jangla          |
+------------------------------------------------------------------+
| GI RECORD (verified {{DATE}})           NEXT CHECKS              |
| Source: [official URL]                  Ask for the GI tag.      |
| Registration: [only if verified]        Buy from an authorised   |
|                                         seller.                  |
+------------------------------------------------------------------+
| Limits: a photograph cannot confirm fibre, dye, workshop or age. |
+------------------------------------------------------------------+
```

The report is a sheet, not a card stack. The verdict is a word first, then a glyph, then a colour. The similarity number is small and tabular; it is not the headline. The values in this wireframe are illustrative; the built report reads verified records and stores the real model and threshold versions.

### 4.4 Principles

1. Evidence before verdict. Every band shows the features that were assessed, the ones that were not, and the reason for the result.
2. A sheet, not a card wall. Rules and rows carry hierarchy. Cards are reserved for the specimen preview and the loupe.
3. One loupe, one boldness. The comparison viewer is the only expressive element. Everything around it stays quiet.
4. Colour is a second language. A verdict always has a word and a glyph. Colour never carries meaning alone.
5. Quiet type, dense data. The serif tells the object's story; the grotesque carries measurements, labels and controls.
6. The phone is the camera. Capture is designed for one hand at 360 px before it is designed for a desktop.

### 4.5 Motion

One orchestrated moment: when analysis completes, the report's indicator rows settle into place once, with the band and confidence appearing last. It lasts under 500 ms and runs once. Everything else responds to the user: the loupe opens, a row expands, a save confirms. There is no fade-up on scroll and no hover lift on every card. `prefers-reduced-motion` removes the assembly and keeps the state change.

### 4.6 States

- Loading: skeletons shaped like the report, with the indicator rows and the nearest-piece column in their final positions. Analysis progress is announced through an `aria-live` region: "Comparing the border with verified Banarasi pieces."
- Empty: "No inspections yet. Add photos of an item to run your first one." One action.
- Error: what happened and what to do. "That photo is too dark to compare. Move near a window and take it again." No apology, no generic "something went wrong".
- Quality gate: the specific angle and the specific problem. "The reverse photo is blurred. Rest the phone on the table and take it again."
- Inconclusive: the reason is shown as a sentence, not a failure. "The photos do not separate this craft from the next closest one. Add a macro of the border."

### 4.7 Copy

Sentence case. Specific verbs: "Add photos", "Run inspection", "Save report". One action keeps one name through the flow. "Save report" produces "Report saved". Say what a thing is, not how clever it is. Never "AI-powered". No exclamation marks. No rhetorical questions as headings.

## 5. The loupe

The loupe is a comparison viewer, not a zoom widget. On a desktop it opens in a wide dialog with the buyer's photo on the left and the nearest verified reference on the right, at the same zoom factor. Moving the pointer over either image moves the circular magnifier over both, so the weave, the glaze or the lathe marks can be compared at the same relative magnification. Scrolling or pressing plus and minus zooms from 1x to 8x around the pointer; dragging pans; `0` resets; `G` toggles a relative alignment grid; `Escape` closes. The grid is labelled "relative grid, not a measurement", because without a physical scale it cannot be one. Arrow keys pan, `Shift` plus an arrow pans faster, and the dialog traps focus, returns focus to the link that opened it, and has a visible close button. On touch the dialog is full screen, pinch zooms, drag pans, and a fixed loupe toggle avoids hover-only controls. A static side-by-side view is always available and carries the same two images and credits, so the loupe is an enhancement rather than the only way to read the comparison. It is lazy-loaded with `next/dynamic`; the high-resolution original is requested only when it opens; `prefers-reduced-motion` removes the opening transition. The report already states the similarity and the feature observations as text, so a screen-reader user does not need the loupe to understand the result.

## 6. Responsive and accessibility notes

- Test at 360 px first. The report table becomes a stack of rows, each with its feature name, verdict, confidence and observation. No horizontal scrolling.
- The capture page uses `<input type="file" accept="image/*" capture>` where the browser supports it, with a normal file picker as the fallback. Buttons sit in the lower third of the screen.
- Touch targets are at least 44 px. Focus is visible on every control. The focus ring uses `--vat` at 2 px with a 2 px paper offset.
- Landmarks: header, nav, main, footer. One `h1` per page. Form fields have labels, not placeholders as labels. Errors are tied with `aria-describedby`.
- The analysis progress region is `aria-live="polite"`. The band is announced when it arrives.
- Alt text describes the craft detail: "Macro of a Banarasi brocade border, dense gold zari motifs on a dark red silk ground", not "image".
- Images are real licensed or own photographs with credit. Macro crops show texture. No stock photography, no invented testimonial, no fake logo wall, no statistic without a source.
- Motion respects `prefers-reduced-motion`. Nothing flashes.
- The design is light only in v1. A dark theme is not a toggle added for decoration.

## 7. What we will not do

No purple or blue gradient hero. No centred hero with three icon cards. No identical rounded cards with soft shadows. No tracked all-caps eyebrow above every heading. No accent word in the headline. No fade-up on every section. No hover lift on every card. No icon beside every bullet. No arrow on every link. No emoji. No glassmorphism. No stock photos of smiling people. No fake logos, statistics or testimonials. No cream, serif and terracotta combination. No near-black with one acid accent. No unmodified component-library defaults.

## 8. Phase 3 implementation notes

- The six colour tokens are `--color-paper`, `--color-ink`, `--color-vat`, `--color-madder`, `--color-weld` and `--color-verdigris` in `src/styles/globals.css`. The type scale is exposed as `text-2xs` through `text-display` with line heights in the same file.
- Newsreader and Archivo load through `next/font/google`, subset to Latin, with `display: "swap"`. The fonts are CSS variables on `<html>`, not a separate stylesheet request.
- The landing page is a ruled split, not a centred hero. The loupe is the one bold element: pointer, touch and keyboard movement, plus or minus zoom, and a reset. Its caption names the author, licence, source and crop.
- The register reads the four curated craft files. It shows the real count of verified reference pieces, which is zero while the corpus is empty. No sample specimen or GI record is invented to fill the table.
- The craft sheet uses a metadata rail for GI status and a ruled feature list. A published GI record shows its source link and checked date; an unpublished one explains what is missing.
- The specimen preview uses native `<dialog>`; the full specimen page remains for direct links and search. The modal is an enhancement, not the only way to read the record.
- The only motion is the user-driven loupe and the native dialog opening. `prefers-reduced-motion` removes the smooth scroll and shortens transitions.

## 9. Phase 5 implementation notes

- `/inspect` is a ruled capture sheet with five labelled slots. Overall, macro and reverse are marked required; border and label are optional. Each slot has a camera/file input, an angle-specific instruction, a local preview, Retake and Remove. A progress bar plus an `aria-live` sentence announces how many angles are ready and which required views are missing; the submit button stays disabled until the three required views exist.
- The browser reduces the long edge to 1600 px and encodes WebP, lowering quality until the file is under 850 KB. The server does not trust that result: it re-checks bytes, size, EXIF, edge length and the quality gate. A rejected angle returns the specific retake sentence.
- The report uses the sheet metaphor rather than a card wall: band, confidence and reason are one ruled block; indicators are rows with a word, confidence and one-line observation; nearest references are three bordered plates with cosine similarity in small tabular type. The GI card sits in the metadata rail. Next steps and the limits statement are always present when the report has a band.
- The loupe is inline, not a dialog as originally sketched. It places the buyer's overall photo beside the nearest reference, uses one shared circular lens and position for both, and supports pointer, arrow keys, plus/minus, G for a relative grid and 0 to reset. It still has a text alternative: the report gives the same feature observations and similarity values without requiring the viewer.
- A queued report shows an `aria-live` comparison message and starts the analysis request once. A failed report keeps the photographs and offers retry. The report sections use `Suspense` with skeletons, so the shell and band do not wait for the slower indicator and reference reads.
- Sharing is visibly off by default, with a plain explanation that a link is read-only. Deletion is red-madder and asks for confirmation. No screen calls the product “AI-powered”; the method note names the models and says the model does not choose the band.
