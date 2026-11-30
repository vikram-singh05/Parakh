import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { ZodError } from "zod";
import {
  craftDataArraySchema,
  craftDataSchema,
  specimenManifestArraySchema,
  specimenManifestSchema,
  type CraftData,
  type SpecimenManifest,
} from "./schema";

export const CRAFTS_DIR = path.join(process.cwd(), "data", "crafts");
export const SPECIMENS_DIR = path.join(process.cwd(), "data", "specimens");

function relative(file: string): string {
  return path.relative(process.cwd(), file);
}

function formatIssues(error: ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.join(".") || "record"}: ${issue.message}`)
    .join("; ");
}

async function listJsonFiles(dir: string): Promise<string[]> {
  let entries;

  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return [];
    }
    throw error;
  }

  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listJsonFiles(fullPath)));
    } else if (entry.isFile() && entry.name.endsWith(".json")) {
      files.push(fullPath);
    }
  }

  return files.sort();
}

async function readJson(file: string): Promise<unknown> {
  let raw: string;

  try {
    raw = await readFile(file, "utf8");
  } catch (error) {
    throw new Error(`${relative(file)}: ${(error as Error).message}`);
  }

  try {
    return JSON.parse(raw);
  } catch (error) {
    throw new Error(`${relative(file)}: invalid JSON (${(error as Error).message})`);
  }
}

export async function loadCraftData(dir = CRAFTS_DIR): Promise<CraftData[]> {
  const files = await listJsonFiles(dir);

  if (files.length === 0) {
    throw new Error(`No craft JSON files found in ${relative(dir)}.`);
  }

  const records = await Promise.all(
    files.map(async (file) => {
      const parsed = craftDataSchema.safeParse(await readJson(file));

      if (!parsed.success) {
        throw new Error(`${relative(file)}: ${formatIssues(parsed.error)}`);
      }

      return parsed.data;
    }),
  );

  const result = craftDataArraySchema.safeParse(records);

  if (!result.success) {
    throw new Error(`Craft data: ${formatIssues(result.error)}`);
  }

  return result.data;
}

export async function loadSpecimenManifests(dir = SPECIMENS_DIR): Promise<SpecimenManifest[]> {
  const files = await listJsonFiles(dir);

  if (files.length === 0) {
    return [];
  }

  const records = await Promise.all(
    files.map(async (file) => {
      const parsed = specimenManifestSchema.safeParse(await readJson(file));

      if (!parsed.success) {
        throw new Error(`${relative(file)}: ${formatIssues(parsed.error)}`);
      }

      return parsed.data;
    }),
  );

  const result = specimenManifestArraySchema.safeParse(records);

  if (!result.success) {
    throw new Error(`Specimen data: ${formatIssues(result.error)}`);
  }

  return result.data;
}
