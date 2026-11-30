# Data sources and provenance

Status: Phase 4 implementation. No GI fact, ODOP claim or reference specimen in this file is verified yet. This document is a checklist, not evidence. Nothing here may be copied into the interface as a fact until the record has a source URL and a verification date.

One image is now used on the public landing page: a licensed Banarasi detail, recorded in section 4.1. It is explicitly a reference photograph, not a specimen, and it does not appear in the register or the retrieval corpus.

## 1. Rules

1. GI facts come only from an official source. If a registration number, year, applicant, goods class or authorised-user detail is unknown, it stays null and the record stays unpublished.
2. ODOP is a separate claim from GI. A craft gets an ODOP badge only when an official state or DPIIT list names that product for that district.
3. Reference images are licensed, public domain, or ours. No marketplace listings, Pinterest boards, Google Image results, brand catalogues, auction photos or social media saves.
4. Every specimen has a manifest with a source, licence, credit line, date checked, reviewer and checksum.
5. Only a specimen with `status = 'verified'`, a licence and a credit line is embedded and returned by retrieval.
6. No legal statement about a seller, a workshop or an object is written from memory. The product does not accuse anyone.
7. When a fact cannot be verified, the interface says it is unavailable. It does not guess.

## 2. What must be verified before publication

| Claim | Acceptable source | Who checks | Recorded in |
|---|---|---|---|
| GI registration number, year, applicant, goods class, status | GI Registry, Government of India; the exact record page | Curator | `gi_record` and `docs/DATA_SOURCES.md` |
| Authorised GI users | GI Registry or the registered proprietor's official list | Curator | `gi_record.notes`, with the source URL and date |
| ODOP state, district and product name | DPIIT ODOP list, the state ODOP portal, or a Government e Marketplace ODOP listing | Curator | `odop_record` |
| Craft feature and its wording | A textile, ceramic or craft documentation source; a museum record; a published craft study; or a curator's observation clearly labelled as such | Curator | `feature.description` and a note on the source |
| Reference image licence and credit | The source record's rights statement, the file page, or a written permission letter | Two people: uploader and reviewer | Manifest |
| Object attribution: maker, workshop, place, date | The source record. Unknown fields stay null | Curator | Manifest |
| A legal or safety claim, such as lead-free or natural dye | A laboratory test or an official certification. A photo is not evidence | Curator | Do not publish without the certificate |

## 3. Official starting points

Record the exact page URL and the date checked for every fact. These are starting points, not citations by themselves.

| Source | URL | Use | Notes |
|---|---|---|---|
| GI Registry, Government of India | https://ipindia.gov.in/ | GI applications, registration details, proprietors | Use the GI Registry section and record the exact record page, not the home page. |
| DPIIT ODOP product list, 31 December 2025 | https://static.investindia.gov.in/s3fs-public/2026-02/odop_product_list.pdf | State and district product names | A national list. Confirm against the state list before publishing. |
| One District One Product, Uttar Pradesh | http://www.odopup.in/en | UP district products | The UP programme site. |
| Government e Marketplace ODOP category | https://assets-bg.gem.gov.in/odop-category | District product listings | Useful for a first check; confirm with the state list. |
| Rajya Sabha answer on ODOP in Rajasthan, 13 March 2026 | https://sansad.in/getFile/annex/270/AS240_m8Fgl9.pdf?source=pqars | Confirms that blue pottery is not an ODOP product in Rajasthan | A primary government answer. Record the question number and date. |
| PMFME One District One Product | https://www.mofpi.gov.in/en/pmfme/one-district-one-product | National ODOP framework for food processing | Context only; the four crafts are not food products. |
| Met Open Access | https://www.metmuseum.org/about-the-met/policies-and-documents/open-access | CC0 images and records for qualifying objects | Check each object's rights statement; not every image is open. |
| Cleveland Museum of Art Open Access | https://www.clevelandart.org/open-access | CC0 images and records | Check each object. |
| Smithsonian Open Access | https://www.si.edu/openaccess | CC0 images and records | Check each object. |
| Wikimedia Commons licensing | https://commons.wikimedia.org/wiki/Commons:Licensing | Per-file licence and attribution rules | Check the file page, the author and the licence. |

The GI Registry is the only acceptable source for a registration number. A museum label, a blog, a Wikipedia article or a shop page is not.

## 4. Reference image sources and licence rules

| Source type | Examples | What to check | Credit |
|---|---|---|---|
| Our own photograph | A piece owned by the team, a piece photographed with permission at an emporium or cooperative | Photographer, date, place, permission from the object's owner | "Photograph by {{NAME}}, {{PLACE}}, {{DATE}}. Permission from {{OWNER}}." |
| Museum open access | Met, Cleveland, Smithsonian | The object record says open access or CC0; the image is the one covered | The museum's required credit line, copied exactly |
| Wikimedia Commons | A photographed textile or ceramic in a museum collection | The file page's licence, author, source and attribution requirements | The author and licence as stated on the file page |
| Written permission | An emporium, cooperative, maker or studio | A signed letter or email that names the images and the use | "Image used with permission from {{OWNER}}, {{DATE}}." |

Prefer CC0, CC BY or CC BY-SA. Avoid CC BY-NC and CC BY-ND: the site is public, and we crop and re-encode images, which is a derivative use. "Fair use", "for education only" and "found on the internet" are not licences.

Do not use images from marketplaces, brand catalogues, auction houses, Pinterest, Instagram, Facebook, Google Images or review sites. Do not remove a watermark. Do not upscale a low-resolution image to pretend it is a macro.

### 4.1 Landing reference photograph

This image is public-page decoration and evidence of a weave detail. It is not a specimen manifest, has no checksum in `data/specimens`, and is not counted in the register or used for retrieval.

| Field | Record |
|---|---|
| File | `public/images/banarasi-detail.webp` (1600 × 1200), plus `banarasi-loupe.webp` (800 × 600) for the loupe |
| Title | Konia, brocade sari |
| Author | Anilbhardwajnoida |
| Source | https://commons.wikimedia.org/wiki/File:Konia,_brocade_sari.jpg |
| Licence | CC BY-SA 3.0, https://creativecommons.org/licenses/by-sa/3.0/ |
| Modifications | Cropped from the original and re-encoded to WebP; metadata stripped |
| Date checked | 2026-11-15 |
| Visible content | Purple silk ground with gold supplementary-weft paisley, vine and bird motifs; a detail of a sari |
| Why it is not a specimen | The file page does not establish the object's maker, date or workshop, and it has not passed the two-person specimen checklist. It is credited as a reference photograph only. |

The page caption carries the author, licence, source link and the crop note. If the file page's licence or attribution changes, remove the image rather than weakening the credit.

## 5. Provenance manifest

One manifest per specimen, committed under `data/specimens/<craft>/<specimen-id>.json`. The images live in Blob storage, not in git. The manifest is reviewed in a pull request like code.

```json
{
  "id": "{{SPECIMEN_ID}}",
  "craftSlug": "{{CRAFT_SLUG}}",
  "title": "{{OBJECT_TITLE}}",
  "maker": null,
  "workshop": null,
  "place": "{{PLACE}}",
  "period": null,
  "materials": "{{MATERIALS_AS_RECORDED}}",
  "technique": "{{TECHNIQUE_AS_RECORDED}}",
  "dimensions": null,
  "provenanceNote": "{{HOW_WE_GOT_IT_AND_WHAT_THE_SOURCE_SAYS}}",
  "sourceType": "museum_open_access",
  "sourceUrl": "{{SOURCE_RECORD_URL}}",
  "sourceRecordId": "{{SOURCE_RECORD_ID}}",
  "licence": "CC0-1.0",
  "licenceUrl": "https://creativecommons.org/publicdomain/zero/1.0/",
  "creditLine": "{{CREDIT_LINE_FROM_SOURCE}}",
  "dateChecked": "{{YYYY-MM-DD}}",
  "checkedBy": "{{NAME}}",
  "sha256Original": "{{SHA256_OF_DOWNLOADED_FILE}}",
  "sha256Stored": "{{SHA256_OF_NORMALISED_FILE}}",
  "angles": [
    { "angle": "overall", "file": "{{SPECIMEN_ID}}-overall.webp", "width": 1600, "height": 1200 },
    { "angle": "macro", "file": "{{SPECIMEN_ID}}-macro.webp", "width": 1600, "height": 1200 }
  ],
  "notes": "{{ANY_UNCERTAINTY_ABOUT_THE_OBJECT_OR_THE_LICENCE}}",
  "status": "draft"
}
```

Rules for the manifest:

- `sourceType` is one of `own_photo`, `museum_open_access`, `wikimedia`, `written_permission`.
- `maker`, `workshop`, `period`, `dimensions` and other unknown fields stay `null`. A guessed value is worse than a null.
- The checksum is computed before any crop or re-encode, and again after normalization. Both are recorded.
- A permission letter is stored in `data/private/permissions/` and is never committed. The manifest points to it by file name and date.
- `status` moves `draft` → `verified` → `retired`. Only a curator can move it to `verified`, and the move writes an `audit_log` row.
- A reviewer who is not the uploader checks the licence and the craft attribution before `verified`.

## 6. Craft-by-craft plan

The features below are candidates. Each one is marked with our confidence that a photograph can show it and that the wording is documented. A low-confidence feature is not deleted; it is either verified or left out of the first checklist. The Phase 1 task is to replace every "verify" note with a source.

### 6.1 Kashmir Pashmina

| Candidate feature | Photo-checkable? | Confidence | What to verify |
|---|---|---|---|
| Fine fibre with a soft halo, low lustre | Partly. A photo shows texture, not fibre content | Low | Fibre composition is a laboratory question. Keep it as a limit, not an indicator |
| Diamond twill ground with a visible diagonal grain on the reverse | Yes, in a macro | Medium | Confirm the weave term and its visual signature with a textile source |
| Kani tapestry joins: small motif areas woven separately, with many joins on the reverse | Yes, in a macro of the reverse | Medium | Confirm the construction description; distinguish kani from printed or embroidered motifs |
| Sozni embroidery: fine needlework on a plain ground, with a visible stitch direction | Yes, in a macro | Medium to high | Confirm the term and the stitch structure |
| Hand-twisted fringe and an uneven handwoven selvedge | Partly | Low | A machine can imitate both. Treat as supporting, not decisive |
| The traditional ring test | No. It is a hand-feel and drape claim, not a lab test | Low | Do not present it as proof. If used at all, label it as a traditional claim with a source |
| GI label or hologram | The label is visible, but the label can be copied | Low | A label is not evidence of the object. Record it as a document, not an indicator |

Reference angles: overall draped, macro of the ground weave, reverse of the border, sozni motif macro, fringe and selvedge, label.

Legitimate sources: museum open access for historical Kashmiri shawls; our own photographs of a piece we own or have written permission to photograph; a Kashmiri cooperative or emporium with a signed permission. A museum record that says "Kashmir" does not prove the piece is pashmina; do not treat it as a fibre reference.

What a photo cannot show: fibre content, the difference between pashmina and a fine cashmere or wool blend, dye chemistry, the workshop, or the age.

### 6.2 Banarasi brocade

| Candidate feature | Photo-checkable? | Confidence | What to verify |
|---|---|---|---|
| Kadhwa weaving: supplementary weft motifs with no cut floats on the reverse | Yes, in a macro of the reverse | Medium to high | Confirm the kadhwa and fekwa definitions and the visual test with a weaving source |
| Fekwa or cutwork: cut floats on the reverse | Yes, in a macro of the reverse | Medium | Confirm the term and whether it is used for the imitation or for a legitimate technique |
| Zari with a metallic lustre and a fine thread | Partly. A photo shows colour and lustre, not metal content | Low for content, medium for appearance | Do not claim real zari from a photo. A laboratory or a burn test is outside the app |
| Dense supplementary weft on a fine silk or silk-cotton ground | Yes | Medium | Confirm the ground and the density description |
| Motif types: jangla, shikargah, butidar, meenakari | Yes, with a motif glossary | Medium | Verify each term and its visual definition |
| Handloom selvedge and small irregularities | Partly | Low | A power loom can imitate. Treat as supporting, not decisive |
| GI label | Visible, but copyable | Low | Record as a document, not an indicator |

Reference angles: overall, macro of the motif, reverse showing floats, border, pallu, label.

Legitimate sources: museum textile collections with open-access images; our own photographs; a Banarasi weaver, emporium or cooperative with written permission. Historic museum pieces may differ from current production; record the date and the collection, and do not present a nineteenth-century piece as a current market reference.

What a photo cannot show: metal content in the zari, fibre content, dye chemistry, the workshop, or whether a power loom made the piece.

### 6.3 Jaipur blue pottery

| Candidate feature | Photo-checkable? | Confidence | What to verify |
|---|---|---|---|
| A quartz-based body, moulded rather than wheel-thrown | Partly. The forming method leaves traces, but the body composition does not | Low for composition, medium for forming | Confirm the body composition and the moulding process with a ceramic source |
| Cobalt blue decoration under a clear glaze | Yes, in a macro | Medium | Confirm the colourant and the glaze description |
| A transparent glaze with fine crackle | Yes, in a macro | Medium | Crackle can be made deliberately; treat it as a style signal, not proof |
| An unglazed foot ring | Yes, on the base | Medium | Confirm the firing method and the foot-ring finish |
| Thin, slightly translucent walls | Partly. Depends on the thickness and the light | Low | Do not use it as a decisive feature |
| Floral, paisley and geometric motifs in the Jaipur repertoire | Yes, with a motif glossary | Medium | Verify the motif names and the regional attribution |
| GI label | Visible, but copyable | Low | Record as a document, not an indicator |

Reference angles: overall, macro of the glaze and crackle, base and foot ring, rim, label.

Legitimate sources: museum ceramics with open-access images; our own photographs; a Jaipur studio or emporium with written permission. "Blue pottery" is made in several places; a generic blue-and-white piece is not a Jaipur reference. Record the place and the maker, or leave them null.

What a photo cannot show: body composition, lead content, firing temperature, the workshop, or whether a mould was made in Jaipur.

### 6.4 Channapatna toys

| Candidate feature | Photo-checkable? | Confidence | What to verify |
|---|---|---|---|
| Ivory wood (Wrightia tinctoria) | No. Species identification needs a wood sample | Low | Treat wood species as a limit, not an indicator |
| Lathe-turned form with concentric tool marks | Yes, in a macro | Medium to high | Confirm the turning process and the mark pattern |
| Lacquer finish from shellac and vegetable dyes | Partly. The finish is visible; the composition is not | Low for composition, medium for appearance | Verify the finish description and the dye claim with a craft source |
| Rounded, safe forms with joined axles and rings | Yes | Medium | Confirm the construction and the safety claim |
| Bright, saturated colour blocks | Yes, but easy to imitate | Low | Do not treat colour alone as evidence |
| GI label | Visible, but copyable | Low | Record as a document, not an indicator |

Reference angles: overall, macro of the lathe marks and lacquer, joint or axle, base, label.

Legitimate sources: museum or craft-collection images with open access; our own photographs; a Channapatna maker, cooperative or Karnataka handicrafts emporium with written permission.

What a photo cannot show: wood species, lacquer composition, dye source, the workshop, or whether a copy was turned in another town.

## 7. ODOP and GI are separate claims

ODOP is a DPIIT initiative in which each state selects at least one product per district. It is not a geographical indication and it is not a quality mark. The data model stores it separately.

What the official record currently shows, subject to the exact page and date being recorded in Phase 1:

- Rajasthan: the government's answer in Parliament on 13 March 2026 states that blue pottery is not an ODOP product in Rajasthan. Jaipur blue pottery can still be a GI-registered craft, but it must not carry an ODOP badge.
- Jammu and Kashmir: the DPIIT product list names Kani shawls for Budgam and Basholi Pashmina for Kathua. "Kashmir Pashmina" as a generic label is not the same as either district product. Verify before using an ODOP badge.
- Karnataka: Channapatna toys appear as an ODOP product for Ramanagara in the Government e Marketplace listing. Confirm the product name and district in the Karnataka state list.
- Uttar Pradesh: Banarasi brocade needs the same district-level check in the UP ODOP list before the badge is shown.

The interface therefore says "GI-registered craft" for every craft with a published GI record. It says "ODOP product" only when an `odop_record` exists with an official source URL and a verification date. The absence of an ODOP record is not a failure; it is a fact about the official list.

## 8. Collection workflow

1. Shortlist a candidate object from a museum open-access record, Wikimedia Commons, or a piece we can photograph with permission.
2. Check the licence on the record, not on a search result. Save the licence URL and the date.
3. Download the highest resolution the source offers. Do not upscale. Record the original checksum.
4. Normalize to a WebP or JPEG at about 1600 px on the long edge, strip metadata, and record the stored checksum. Keep the original in a private archive outside git.
5. Write the manifest. Fill unknown fields with null. Write the uncertainty in `notes`.
6. Open a pull request. A second person checks the licence, the credit line and the craft attribution.
7. Create the specimen in `/console/specimens/new`, then upload the stored image through the console. The route checks magic bytes, strips EXIF, generates the 512-d embedding on the server and inserts the private `reference_image` row as part of the draft.
8. A curator who did not create the specimen verifies it from `/console/specimens/[id]`. The status change and the audit row run in one transaction. Only then does the image enter the public record and retrieval.
9. Before submission, re-check every licence. If a licence is unclear, remove the image. A smaller corpus with clean provenance beats a larger one with a doubtful image.

## 9. What a photograph cannot establish

- Fibre content, including pashmina versus cashmere, wool or a blend.
- Dye chemistry, including natural versus synthetic indigo or madder.
- Metal content in zari.
- Lead content or food safety in a glazed ceramic.
- Wood species in a toy.
- Workshop or place of origin beyond a style attribution.
- Whether a skilled copy was made by hand or by machine.
- Age or antiquity.
- Whether a GI label or hologram is genuine.
- Whether a seller is authorised by the GI proprietor.

These limits appear in every report and in the privacy and about pages. The app does not turn a visual comparison into a certificate.

## 10. Phase 1 checklist

This table is filled in Phase 1. It is deliberately empty; do not fill it from memory.

| Craft | Candidate specimens | Images (target 8) | GI record | ODOP record | Licence review | Curator review |
|---|---|---|---|---|---|---|
| Kashmir Pashmina | 0 / 4 | 0 / 8 | not checked | not checked | not started | not started |
| Banarasi brocade | 0 / 4 | 0 / 8 | not checked | not checked | not started | not started |
| Jaipur blue pottery | 0 / 4 | 0 / 8 | not checked | not checked, official answer says not ODOP | not started | not started |
| Channapatna toys | 0 / 4 | 0 / 8 | not checked | not checked | not started | not started |

The Phase 1 exit condition: every published specimen has a source URL, a licence, a credit line, a checksum, a second reviewer and a verified status. Every published GI record has an official source URL and a verification date. Every ODOP badge has an official list URL and a date. If a craft cannot meet that bar, it is dropped from the public corpus and the report says the craft has no verified references.
