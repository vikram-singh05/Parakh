import "./load-env";
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { loadCraftData } from "../src/server/data/loader";
import {
  computeEvalMetrics,
  formatRate,
  type EvalCaseResult,
  type EvalClass,
  type EvalErrorKind,
  type EvalIndicatorPair,
} from "./eval-metrics";
import { SCORING_CONFIG } from "../src/server/ai/scoring-config";
import { VISION_PROMPT_VERSION } from "../src/server/ai/vision-prompt";

const EVAL_ROOT = path.join(process.cwd(), "data", "eval");
const CLASSES = ["authentic", "lookalike"] as const;
const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const ANGLES = ["overall", "macro", "reverse", "border", "label"] as const;
const VERDICTS = ["supports", "neutral", "concern", "not_assessable"] as const;

const labelSchema = z
  .object({
    angle: z.enum(ANGLES).default("overall"),
    features: z.record(z.string(), z.enum(VERDICTS)),
    source: z.string().trim().min(1, "source is required"),
    licence: z.string().trim().min(1, "licence or permission is required"),
    dateChecked: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "dateChecked must use YYYY-MM-DD"),
    notes: z.string().optional(),
  })
  .strict();

const labelsFileSchema = z.record(z.string(), labelSchema);

type DatasetLabel = z.infer<typeof labelSchema>;

type DatasetCase = {
  absolutePath: string;
  relativePath: string;
  image: string;
  craftSlug: string;
  className: EvalClass;
  label: DatasetLabel;
};

type Options = {
  run: boolean;
  validate: boolean;
  allowFixture: boolean;
  out: string | null;
};

class EvalCaseError extends Error {
  readonly kind: EvalErrorKind;

  constructor(kind: EvalErrorKind, message: string) {
    super(message);
    this.name = "EvalCaseError";
    this.kind = kind;
  }
}

function parseOptions(argv: string[]): Options {
  const options: Options = {
    run: false,
    validate: false,
    allowFixture: false,
    out: null,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--run") {
      options.run = true;
    } else if (argument === "--validate") {
      options.validate = true;
    } else if (argument === "--allow-fixture") {
      options.allowFixture = true;
    } else if (argument === "--out") {
      const next = argv[index + 1];
      if (!next) {
        throw new Error("--out needs a file path.");
      }
      options.out = next;
      index += 1;
    } else if (argument === "--help" || argument === "-h") {
      process.stdout.write(
        [
          "Usage: npm run eval -- [--validate | --run] [--allow-fixture] [--out file]",
          "",
          "  --validate       Check data/eval layout, labels and source fields. No database or API call.",
          "  --run            Run the full evaluation. Requires database, Blob and provider env.",
          "  --allow-fixture  Permit fixture providers for a wiring run. Never report it as visual accuracy.",
          "  --out file       Write the full JSON result to this path.",
          "",
          "Default is --validate.",
        ].join("\n") + "\n",
      );
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${argument}`);
    }
  }

  if (!options.run && !options.validate) {
    options.validate = true;
  }
  if (options.run && options.validate) {
    throw new Error("Choose either --validate or --run, not both.");
  }

  return options;
}

function relativePath(file: string): string {
  return path.relative(process.cwd(), file).split(path.sep).join("/");
}

function isImageFile(file: string): boolean {
  return IMAGE_EXTENSIONS.has(path.extname(file).toLowerCase());
}

async function readLabels(file: string): Promise<z.infer<typeof labelsFileSchema>> {
  let raw: string;
  try {
    raw = await readFile(file, "utf8");
  } catch {
    throw new Error(
      `${relativePath(file)} is missing. Add one labels.json for every class folder.`,
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error(`${relativePath(file)} is not valid JSON: ${(error as Error).message}`);
  }

  const result = labelsFileSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(
      `${relativePath(file)}: ${result.error.issues
        .map((issue) => `${issue.path.join(".") || "root"}: ${issue.message}`)
        .join("; ")}`,
    );
  }

  return result.data;
}

async function loadDataset(): Promise<DatasetCase[]> {
  const crafts = await loadCraftData();
  const craftBySlug = new Map(crafts.map((craft) => [craft.slug, craft]));
  let craftEntries;

  try {
    craftEntries = await readdir(EVAL_ROOT, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      throw new Error(
        `No evaluation data found at ${relativePath(EVAL_ROOT)}. Create data/eval/<craft>/<authentic|lookalike>/ with images and labels.json.`,
      );
    }
    throw error;
  }

  const cases: DatasetCase[] = [];

  for (const craftEntry of craftEntries.sort((left, right) =>
    left.name.localeCompare(right.name),
  )) {
    if (!craftEntry.isDirectory()) {
      continue;
    }

    const craft = craftBySlug.get(craftEntry.name);
    if (!craft) {
      throw new Error(
        `data/eval/${craftEntry.name} is not a craft slug in data/crafts. Use one folder per curated craft.`,
      );
    }

    const features = new Set(craft.distinguishingFeatures.map((feature) => feature.slug));
    const craftDir = path.join(EVAL_ROOT, craftEntry.name);

    for (const className of CLASSES) {
      const classDir = path.join(craftDir, className);
      let entries;
      try {
        entries = await readdir(classDir, { withFileTypes: true });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
          throw new Error(`Missing ${relativePath(classDir)} for ${craftEntry.name}.`);
        }
        throw error;
      }

      const imageEntries = entries
        .filter((entry) => entry.isFile() && isImageFile(entry.name))
        .map((entry) => entry.name)
        .sort();
      if (imageEntries.length === 0) {
        throw new Error(`No images found in ${relativePath(classDir)}.`);
      }

      const labels = await readLabels(path.join(classDir, "labels.json"));
      for (const image of imageEntries) {
        if (!labels[image]) {
          throw new Error(
            `${relativePath(path.join(classDir, "labels.json"))} has no entry for ${image}.`,
          );
        }
      }
      for (const labelledImage of Object.keys(labels)) {
        if (!imageEntries.includes(labelledImage)) {
          throw new Error(
            `${relativePath(path.join(classDir, "labels.json"))} labels ${labelledImage}, but that image is not in the folder.`,
          );
        }
      }

      for (const image of imageEntries) {
        const label = labels[image]!;
        for (const feature of Object.keys(label.features)) {
          if (!features.has(feature)) {
            throw new Error(
              `${relativePath(path.join(classDir, "labels.json"))}: ${image} labels unknown feature ${feature}.`,
            );
          }
        }

        cases.push({
          absolutePath: path.join(classDir, image),
          relativePath: relativePath(path.join(classDir, image)),
          image,
          craftSlug: craftEntry.name,
          className,
          label,
        });
      }
    }
  }

  if (cases.length === 0) {
    throw new Error("No evaluation images were found. Add labelled images under data/eval.");
  }

  return cases;
}

function printDataset(cases: DatasetCase[]): void {
  const byCraft = new Map<string, { authentic: number; lookalike: number }>();
  for (const item of cases) {
    const counts = byCraft.get(item.craftSlug) ?? { authentic: 0, lookalike: 0 };
    counts[item.className] += 1;
    byCraft.set(item.craftSlug, counts);
  }

  process.stdout.write(`Dataset valid: ${cases.length} case(s).\n`);
  for (const [craft, counts] of byCraft) {
    process.stdout.write(
      `  ${craft}: ${counts.authentic} authentic, ${counts.lookalike} lookalike\n`,
    );
  }
}

function dedupeMatches<T extends { referenceImageId: string; similarity: number }>(
  matches: T[],
): T[] {
  const byReference = new Map<string, T>();
  for (const match of matches) {
    const current = byReference.get(match.referenceImageId);
    if (!current || match.similarity > current.similarity) {
      byReference.set(match.referenceImageId, match);
    }
  }

  return [...byReference.values()].sort((left, right) => right.similarity - left.similarity);
}

async function runEvaluation(options: Options, cases: DatasetCase[]): Promise<void> {
  const [
    { env },
    { db, closeDatabase },
    { stripExif },
    { qualityGate },
    { getEmbedder },
    { searchReferenceImages },
    { rankCraftsBySimilarity },
    { scoreInspection },
    { analyseWithVision },
    { getVisionModel },
    { referenceImage },
    { craft, feature },
    { readReferenceImageBytes },
  ] = await Promise.all([
    import("../src/env"),
    import("../src/server/db/client"),
    import("../src/server/ai/inspection-image"),
    import("../src/server/ai/quality"),
    import("../src/server/ai/embeddings"),
    import("../src/server/ai/reference-search"),
    import("../src/server/ai/similarity"),
    import("../src/server/ai/scoring"),
    import("../src/server/ai/vision"),
    import("../src/server/ai/vision-provider"),
    import("../src/server/db/schema"),
    import("../src/server/db/schema"),
    import("../src/server/storage/reference-images"),
  ]);

  if (
    !options.allowFixture &&
    (env.EMBEDDING_PROVIDER === "fixture" || env.VISION_PROVIDER === "fixture")
  ) {
    throw new Error(
      "Fixture providers are active. Use --allow-fixture for a wiring run, or set both providers to gemini for a visual evaluation.",
    );
  }

  const craftRows = await db.select({ id: craft.id, slug: craft.slug }).from(craft);
  const craftBySlug = new Map(craftRows.map((row) => [row.slug, row]));
  for (const datasetCase of cases) {
    if (!craftBySlug.has(datasetCase.craftSlug)) {
      throw new Error(
        `Craft ${datasetCase.craftSlug} is in data/eval but not in the database. Seed the database before --run.`,
      );
    }
  }

  const activeFeatures = new Map<string, Set<string>>();
  for (const row of craftRows) {
    if (!row.slug) {
      continue;
    }
    const rows = await db
      .select({ slug: feature.slug })
      .from(feature)
      .where(and(eq(feature.craftId, row.id), eq(feature.isActive, true)));
    activeFeatures.set(row.slug, new Set(rows.map((item) => item.slug)));
  }
  for (const datasetCase of cases) {
    const available = activeFeatures.get(datasetCase.craftSlug) ?? new Set<string>();
    for (const featureSlug of Object.keys(datasetCase.label.features)) {
      if (!available.has(featureSlug)) {
        throw new Error(
          `${datasetCase.relativePath} labels ${featureSlug}, but that feature is not active in the database. Seed the current craft data first.`,
        );
      }
    }
  }

  const results: EvalCaseResult[] = [];
  let embeddingModel = env.EMBEDDING_MODEL;

  try {
    for (const [index, datasetCase] of cases.entries()) {
      process.stderr.write(`[${index + 1}/${cases.length}] ${datasetCase.relativePath}\n`);

      let predictedCraft: string | null = null;
      let band: EvalCaseResult["band"] = null;
      let confidence: EvalCaseResult["confidence"] = null;
      let indicators: EvalIndicatorPair[] = [];
      let error: string | null = null;
      let errorKind: EvalErrorKind | null = null;

      try {
        const bytes = await readFile(datasetCase.absolutePath);
        const normalized = await stripExif(bytes);
        const checksum = createHash("sha256").update(normalized.bytes).digest("hex");
        const [leaked] = await db
          .select({ id: referenceImage.id })
          .from(referenceImage)
          .where(eq(referenceImage.checksum, checksum))
          .limit(1);

        if (leaked) {
          throw new EvalCaseError(
            "leak",
            `Leaked reference: normalized checksum matches reference_image ${leaked.id}.`,
          );
        }

        const quality = await qualityGate(normalized.bytes, datasetCase.label.angle);
        if (!quality.passed) {
          throw new EvalCaseError(
            "quality",
            `Quality rejected: ${quality.issues.map((issue) => issue.message).join(" ") || "image did not pass the quality gate"}`,
          );
        }

        const embedder = getEmbedder();
        embeddingModel = embedder.id;
        const embedding = await embedder.embedImage(
          normalized.bytes,
          "image/webp",
          "RETRIEVAL_QUERY",
        );
        const matches = dedupeMatches(await searchReferenceImages(embedding.values));
        const ranking = rankCraftsBySimilarity(matches);
        predictedCraft = ranking.craft?.identified ? ranking.craft.craftSlug : null;

        let analysis: Awaited<ReturnType<typeof analyseWithVision>> = {
          indicators: [],
          model: env.VISION_MODEL,
          repaired: false,
          fallback: false,
        };

        if (predictedCraft && ranking.craft) {
          const featureRows = await db
            .select({
              id: feature.id,
              slug: feature.slug,
              name: feature.name,
              description: feature.description,
              photoGuidance: feature.photoGuidance,
              weight: feature.weight,
            })
            .from(feature)
            .where(and(eq(feature.craftId, ranking.craft.craftId), eq(feature.isActive, true)))
            .orderBy(asc(feature.displayOrder));

          const references: Array<{
            title: string;
            angle: (typeof ANGLES)[number];
            bytes: Buffer;
            mimeType: string;
          }> = [];
          for (const match of matches.slice(0, 3)) {
            try {
              const referenceBytes = await readReferenceImageBytes(match.referenceStoragePath);
              if (referenceBytes) {
                references.push({
                  title: match.specimenTitle,
                  angle: match.referenceAngle as (typeof ANGLES)[number],
                  bytes: referenceBytes,
                  mimeType: "image/webp",
                });
              }
            } catch {
              // A missing reference image should not hide the text score; the report
              // still records what it could compare.
            }
          }

          if (featureRows.length > 0) {
            analysis = await analyseWithVision(
              {
                craftName: ranking.craft.craftName,
                features: featureRows.map((item) => ({
                  id: item.id,
                  name: item.name,
                  description: item.description,
                  photoGuidance: item.photoGuidance,
                })),
                images: [
                  {
                    angle: datasetCase.label.angle,
                    bytes: normalized.bytes,
                    mimeType: "image/webp",
                  },
                ],
                references,
              },
              getVisionModel(),
            );
          }

          const byFeature = new Map(
            analysis.indicators.map((indicator) => [indicator.featureId, indicator]),
          );
          indicators = Object.entries(datasetCase.label.features).map(([featureSlug, expected]) => {
            const featureRow = featureRows.find((item) => item.slug === featureSlug);
            const indicator = featureRow ? byFeature.get(featureRow.id) : undefined;
            return {
              feature: featureSlug,
              expected,
              predicted: indicator?.verdict ?? "not_assessable",
            };
          });

          const scoring = scoreInspection({
            craft: {
              identified: true,
              craftId: ranking.craft.craftId,
              bestSimilarity: ranking.craft.bestSimilarity,
              runnerUpSimilarity: ranking.craft.runnerUpSimilarity,
              margin: ranking.craft.margin,
              reason: ranking.reason,
            },
            indicators: analysis.indicators.map((indicator) => {
              const row = featureRows.find((item) => item.id === indicator.featureId);
              return {
                featureId: indicator.featureId,
                weight: Number(row?.weight ?? 1),
                verdict: indicator.verdict,
                confidence: indicator.confidence,
              };
            }),
            imageQuality: { passed: 1, total: 1 },
          });
          band = scoring.band;
          confidence = scoring.confidence;
        } else {
          const scoring = scoreInspection({
            craft: {
              identified: false,
              craftId: null,
              bestSimilarity: ranking.craft?.bestSimilarity ?? 0,
              runnerUpSimilarity: ranking.craft?.runnerUpSimilarity ?? 0,
              margin: ranking.craft?.margin ?? 0,
              reason: ranking.reason,
            },
            indicators: [],
            imageQuality: { passed: 1, total: 1 },
          });
          band = scoring.band;
          confidence = scoring.confidence;
        }
      } catch (caught) {
        error = caught instanceof Error ? caught.message : String(caught);
        errorKind = caught instanceof EvalCaseError ? caught.kind : "provider";
      }

      results.push({
        image: datasetCase.image,
        relativePath: datasetCase.relativePath,
        craftSlug: datasetCase.craftSlug,
        className: datasetCase.className,
        source: datasetCase.label.source,
        licence: datasetCase.label.licence,
        dateChecked: datasetCase.label.dateChecked,
        predictedCraft,
        band,
        confidence,
        error,
        errorKind,
        indicators,
      });
    }
  } finally {
    await closeDatabase();
  }

  const metrics = computeEvalMetrics(results);
  const payload = {
    generatedAt: new Date().toISOString(),
    providers: {
      embedding: env.EMBEDDING_PROVIDER,
      vision: env.VISION_PROVIDER,
      embeddingModel,
      visionModel: env.VISION_MODEL,
    },
    versions: {
      scoring: SCORING_CONFIG.version,
      visionPrompt: VISION_PROMPT_VERSION,
    },
    fixtureRun: env.EMBEDDING_PROVIDER === "fixture" || env.VISION_PROVIDER === "fixture",
    cases: results,
    metrics,
  };

  printSummary(metrics, results);

  if (options.out) {
    await mkdir(path.dirname(path.resolve(options.out)), { recursive: true });
    await writeFile(options.out, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
    process.stdout.write(`\nJSON written to ${options.out}\n`);
  }

  if (metrics.completed === 0) {
    process.exitCode = 1;
  }
}

function printSummary(
  metrics: ReturnType<typeof computeEvalMetrics>,
  results: EvalCaseResult[],
): void {
  process.stdout.write("\nEvaluation summary\n");
  process.stdout.write(
    `Attempted ${metrics.attempted}; completed ${metrics.completed}; quality-rejected ${results.filter((item) => item.errorKind === "quality").length}; errors ${results.filter((item) => item.error && item.errorKind !== "quality").length}.\n`,
  );
  process.stdout.write(`Craft identification accuracy: ${formatRate(metrics.craftAccuracy)}\n`);
  process.stdout.write(`Selective craft accuracy: ${formatRate(metrics.selectiveCraftAccuracy)}\n`);
  process.stdout.write(`Abstention rate: ${formatRate(metrics.abstentionRate)}\n`);
  process.stdout.write(
    `Indicator agreement: ${formatRate(metrics.indicatorAgreement)} (${metrics.indicatorPairs} labelled feature pairs)\n`,
  );
  process.stdout.write(
    `Concern recall: ${formatRate(metrics.concernRecall)} (${metrics.concernLabels} concern labels)\n`,
  );
  process.stdout.write(
    `False-reassurance rate: ${formatRate(metrics.falseReassuranceRate)} (all attempted lookalikes)\n`,
  );
  process.stdout.write(
    `False-reassurance rate, completed lookalikes: ${formatRate(metrics.falseReassuranceCompletedRate)}\n`,
  );
  process.stdout.write(
    `High-confidence false reassurance: ${formatRate(metrics.highConfidenceFalseReassuranceRate)}\n`,
  );

  process.stdout.write("\nBand distribution\n");
  for (const className of CLASSES) {
    process.stdout.write(
      `  ${className}: ${Object.entries(metrics.bandDistribution[className])
        .map(([band, count]) => `${band} ${count}`)
        .join(", ")}\n`,
    );
  }

  process.stdout.write("\nConfusion matrix\n");
  for (const row of metrics.confusion) {
    process.stdout.write(`  ${row.expected} -> ${row.predicted}: ${row.count}\n`);
  }

  process.stdout.write("\nFailures\n");
  if (metrics.failures.length === 0) {
    process.stdout.write("  none\n");
    return;
  }

  for (const failure of metrics.failures) {
    process.stdout.write(
      `  ${failure.image} [${failure.className}, ${failure.craft}] predicted=${failure.predictedCraft ?? "none"} band=${failure.band ?? "none"} source=${failure.source}\n`,
    );
    for (const reason of failure.reasons) {
      process.stdout.write(`    - ${reason}\n`);
    }
  }
}

async function main(): Promise<void> {
  const options = parseOptions(process.argv.slice(2));
  const cases = await loadDataset();

  if (options.validate) {
    printDataset(cases);
    return;
  }

  await runEvaluation(options, cases);
}

main().catch((error: unknown) => {
  process.stderr.write(`eval failed: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
