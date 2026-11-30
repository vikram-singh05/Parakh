# Evaluation

Status: evaluation design and harness. The repository does not contain a labelled held-out image set, so no accuracy, agreement or false-reassurance number is claimed. The `scripts/eval.ts` harness is ready to run when the data and credentials exist.

The question is narrow: when the inspection pipeline sees a photograph it has never used as a reference, does it name the right craft, do its visible-feature readings agree with curator labels, and how often does a lookalike receive the reassuring band “Consistent with the nearest references”?

This is an evaluation of a photograph-comparison tool, not a test of whether an object is genuine. The report already says that it cannot establish fibre content, dye chemistry, workshop, age or legal origin. A good score on this evaluation would not change that limit.

## 1. What counts as a case

One image is one case. The harness accepts one photograph per case because the supplied harness contract is a folder of images. This is a limitation: the live flow asks for overall, macro and reverse views, and a single photograph often cannot show the indicators that need another angle. We report the limitation rather than pretending one image is the full five-view flow.

Each case has:

- an expected craft slug taken from the folder name;
- a class, `authentic` or `lookalike`, taken from the folder name;
- a curator feature label for every feature the curator can assess;
- a source record: URL or a description such as “own photograph, permission on file”, a licence or permission, and the date checked;
- an angle, defaulting to `overall`.

The evaluator does not see the curator labels while it runs. Labels live in a sidecar file and are joined after the prediction is produced.

## 2. Held-out construction

The held-out set must be built before the model or thresholds are inspected, and it must stay out of the reference corpus.

1. Choose source objects, not images. Split by object and source page so two crops of the same object cannot appear on both sides of the split.
2. Keep every evaluation image out of `reference_image`, the seed manifests and the Blob reference prefix. A filename check is not enough; the harness normalises the evaluation image and compares its SHA-256 checksum with every reference checksum. It refuses to run if a match exists.
3. Check for near duplicates manually. Different crops, resized copies and screenshots of the same photograph are not independent cases. Record the source object ID and keep one case per object unless the protocol explicitly studies views.
4. Record the source, licence or permission and date checked in `labels.json` and in `docs/DATA_SOURCES.md`. Do not use an image just because it is on the web.
5. Split by craft. For each craft, collect authentic pieces and hard lookalikes. A lookalike is a piece from another tradition, a power-loom or factory imitation sold as the target craft, or a piece with a visible feature that conflicts with the target craft. Do not use a random unrelated image as the only lookalike; that makes the test too easy.
6. Have a curator label the visible features without seeing the model output. Where two curators disagree, keep the case and record the disagreement; do not silently choose the answer that helps the model.
7. Freeze the set before tuning. Threshold calibration belongs on a separate validation split. If a threshold is changed after seeing the evaluation result, the result is no longer held out and must be reported as such.
8. Keep a “no prediction” outcome. A refusal is not a wrong craft name in the same way as a confident wrong name, but it is not a correct identification either. The metrics report both.

No evaluation images are present in this checkout. The four crafted JSON records and the Banarasi photographs under `data/reference/` are reference material, not a held-out set. Using them would be leakage.

## 3. Dataset format

```text
data/eval/
  banarasi-brocade/
    authentic/
      labels.json
      overall-01.webp
      reverse-02.webp
    lookalike/
      labels.json
      overall-03.webp
```

`labels.json` is a map from image filename to metadata:

```json
{
  "overall-01.webp": {
    "angle": "overall",
    "features": {
      "kadhwa-reverse": "supports",
      "fekwa-cut-floats": "not_assessable",
      "dense-supplementary-weft": "supports",
      "handloom-selvedge": "neutral"
    },
    "source": "own photograph, permission on file",
    "licence": "Permission for evaluation only",
    "dateChecked": "2026-11-16",
    "notes": "Back is not visible in this frame."
  }
}
```

Rules:

- The craft slug must match a craft in `data/crafts` and in the seeded database.
- A feature slug must match an active feature for that craft. Feature labels use `supports`, `neutral`, `concern` or `not_assessable`.
- Every image needs an entry. An unlabelled image is a dataset error, not an “ignore” case.
- `source`, `licence` and `dateChecked` are required. `notes` is optional.
- Accepted image extensions are `.jpg`, `.jpeg`, `.png` and `.webp`. Files named `labels.json` are metadata.
- Do not put a reference image in the evaluation folder. The checksum guard will stop an exact copy, but a human must still check near duplicates.

## 4. How a case is run

The harness uses the same production pieces, not a separate scoring implementation:

1. Read the file and normalise it with `stripExif()`.
2. Compute the normalised checksum and query `reference_image.checksum`. A match aborts the case as leaked before any model call.
3. Run `qualityGate()`. A dark, blurred or glared image is recorded as a quality rejection and is not silently scored.
4. Embed the normalised image with the configured embedder and search verified references with `searchReferenceImages()`.
5. Aggregate with `rankCraftsBySimilarity()`. The predicted craft is the identified craft, or `null`.
6. If a craft is identified, read its active features and the nearest reference bytes, then call `analyseWithVision()`.
7. Pass the returned indicators and craft result to `scoreInspection()`.
8. Compare the result with the folder label and the sidecar labels.

The harness does not write inspections, matches, indicators or Blob objects. It is read-only against the reference corpus.

Real Gemini and Blob credentials, a migrated and seeded database, and real reference images are required for a meaningful run. `EMBEDDING_PROVIDER=fixture` or `VISION_PROVIDER=fixture` can smoke-test the wiring, but those runs are marked as fixture runs and must not be reported as visual accuracy.

## 5. Metrics

All rates are reported as a fraction and a percentage. Denominators are explicit.

- **Craft identification accuracy** = cases whose identified craft equals the folder craft / all attempted cases. Inconclusive, errors and quality rejections count as incorrect. This is deliberately harsh.
- **Selective craft accuracy** = correct identifications / cases where the pipeline named a craft. This shows what happens when it commits, but it must always be read with the abstention rate.
- **Abstention rate** = cases with no identified craft / all attempted cases.
- **Indicator agreement** = feature labels where the predicted verdict exactly equals the curator label / all joined feature labels in completed cases. `not_assessable` is a real prediction, not a missing value.
- **Feature-level agreement** for each feature, with its own denominator, so a feature that is almost never visible is not hidden by the overall average.
- **Concern recall** = curator `concern` labels predicted as `concern` / all curator `concern` labels. This is a safety check: missing a concern is worse than adding a neutral.
- **False-reassurance rate** = lookalike cases whose final band is `consistent` / all attempted lookalike cases. Errors and quality rejections count in the denominator as not reassuring, and a second rate over completed lookalikes is reported separately. The first number is the headline because it does not hide failures behind skipped cases.
- **False-reassurance with high confidence** = lookalike cases whose band is `consistent` and confidence is `high` / all attempted lookalikes. This is a smaller, more serious subset.
- **Band distribution** by class: authentic and lookalike counts for consistent, mixed, inconsistent, inconclusive, error and quality rejection.
- **Confusion matrix** with expected craft rows and predicted craft columns, plus `not identified`, `quality rejected` and `error`. The matrix includes all attempted cases.

The harness also prints every failure case with the image name, expected craft, predicted craft, band, confidence, indicator mismatches, source and reason. A failure includes a wrong craft, a leaked or rejected image, a lookalike marked consistent, or at least one indicator mismatch. The full JSON output keeps all cases, including passes, so a reader can check the denominator.

## 6. Commands

Validate the dataset without a database or paid call:

```bash
npm run eval -- --validate
```

Run the real evaluation with a migrated, seeded database and real providers:

```bash
EMBEDDING_PROVIDER=gemini VISION_PROVIDER=gemini npm run eval -- --run --out docs/evaluation-results.json
```

Run a wiring-only fixture evaluation:

```bash
EMBEDDING_PROVIDER=fixture VISION_PROVIDER=fixture npm run eval -- --run --allow-fixture
```

The fixture mode is not an accuracy result. The harness exits with an error if `--run` is used without `--allow-fixture` while either provider is `fixture`.

## 7. Results

Not run. There is no labelled held-out set in this checkout, so the honest result table is empty:

| Metric | Result | Denominator |
|---|---:|---:|
| Craft identification accuracy | not run | 0 |
| Selective craft accuracy | not run | 0 |
| Indicator agreement | not run | 0 |
| Concern recall | not run | 0 |
| False-reassurance rate | not run | 0 |
| False-reassurance, high confidence | not run | 0 |

The harness was validated against its own metric tests and an empty dataset check. Those tests prove the arithmetic and the dataset errors, not the visual quality of the system.

## 8. What the numbers would and would not show

A good craft-accuracy number would show that the embedding and margin rule retrieve the right tradition on this sample. It would not show that the object is genuine, that the craft attribution is legally correct, or that the same result holds for another camera, lighting setup or source collection.

A low false-reassurance rate would show that lookalikes in this set rarely receive the reassuring band. It would not prove safety on a different kind of imitation, a better photograph or an adversarial seller. The denominator matters: a system that refuses every lookalike has a false-reassurance rate of zero and a useless report, which is why abstention and coverage are reported next to it.

Indicator agreement measures whether the vision model repeats curator judgements on visible features. It does not measure whether those features are sufficient to identify a craft, and it does not make the model a certifier. Curator labels are themselves a human judgement; disagreements and uncertain labels must stay visible.

## 9. Limitations

- One image per case, while the product asks for overall, macro and reverse views. The harness is therefore a lower-bound or a different task, not the live five-view flow.
- Four crafts in the curated dataset; small samples cannot support fine-grained claims or statistical confidence intervals without a much larger set.
- No labelled data in this checkout, so no empirical result exists yet.
- Fixture providers produce deterministic placeholders, not visual embeddings or observations. Any fixture metric is a wiring test.
- The similarity thresholds and feature weights are first-pass values, not calibrated on a validation split.
- Model and embedding versions can change. Every result must record the model IDs, provider mode, scoring version, prompt version and date.
- A checksum guard catches exact copies. Near duplicates and the same object photographed from two angles need human review.
- The report is a comparison aid. The evaluation must not be used to claim that the product certifies authenticity.

## 10. What more data would change

The first improvement is a larger, source-diverse set with at least several held-out pieces per craft and a separate validation split. The second is multi-angle cases that match the live capture flow. The third is a pre-registered label sheet and two independent curator labels, so agreement between the model and one curator is not mistaken for ground truth. The fourth is a hard-negative set chosen from the nearest crafts, not random unrelated objects. The fifth is a repeated run across provider versions and lighting conditions, with confidence intervals and per-craft results. Only then can we say whether a threshold change generalises rather than merely fitting the sample.
