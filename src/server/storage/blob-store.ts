import "server-only";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, get, put } from "@vercel/blob";
import { env } from "@/env";
import { logger } from "@/server/logger";

export type StoredPrivateObject = {
  pathname: string;
  contentType: string;
};

export type ReadPrivateObject = {
  stream: ReadableStream<Uint8Array>;
  contentType: string;
  size: number;
};

const LOCAL_ROOT = path.resolve(process.cwd(), "data", "private");
let warnedLocalStore = false;

function isLocalStoreEnabled(): boolean {
  const dummy =
    env.NODE_ENV !== "production" && env.BLOB_READ_WRITE_TOKEN.startsWith("vercel_blob_rw_dummy_");

  if (dummy && !warnedLocalStore) {
    warnedLocalStore = true;
    logger.warn("Using local data/private storage; BLOB_READ_WRITE_TOKEN is a dummy local token.");
  }

  return dummy;
}

function localPathFor(pathname: string): string {
  const relative = pathname.replace(/^\/+/, "");
  const target = path.resolve(LOCAL_ROOT, relative);

  if (target !== LOCAL_ROOT && !target.startsWith(`${LOCAL_ROOT}${path.sep}`)) {
    throw new Error("Invalid storage path.");
  }

  return target;
}

export async function storePrivateObject(
  pathname: string,
  bytes: Buffer,
  contentType = "image/webp",
): Promise<StoredPrivateObject> {
  if (isLocalStoreEnabled()) {
    const target = localPathFor(pathname);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, bytes);
    return { pathname, contentType };
  }

  const blob = await put(pathname, bytes, {
    access: "private",
    contentType,
    addRandomSuffix: false,
    token: env.BLOB_READ_WRITE_TOKEN,
  });

  return { pathname: blob.pathname, contentType: blob.contentType };
}

export async function readPrivateObject(
  pathname: string,
  contentType = "image/webp",
): Promise<ReadPrivateObject | null> {
  if (isLocalStoreEnabled()) {
    try {
      const bytes = await readFile(localPathFor(pathname));
      return {
        stream: new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new Uint8Array(bytes));
            controller.close();
          },
        }),
        contentType,
        size: bytes.byteLength,
      };
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
        return null;
      }
      throw error;
    }
  }

  const result = await get(pathname, {
    access: "private",
    token: env.BLOB_READ_WRITE_TOKEN,
  });

  if (!result || result.statusCode !== 200) {
    return null;
  }

  return {
    stream: result.stream,
    contentType: result.blob.contentType,
    size: result.blob.size,
  };
}

export async function readPrivateObjectBytes(pathname: string): Promise<Buffer | null> {
  const stored = await readPrivateObject(pathname);
  if (!stored) {
    return null;
  }

  return Buffer.from(await new Response(stored.stream).arrayBuffer());
}

export async function deletePrivateObjects(pathnames: string[]): Promise<void> {
  if (pathnames.length === 0) {
    return;
  }

  if (isLocalStoreEnabled()) {
    await Promise.all(pathnames.map((pathname) => rm(localPathFor(pathname), { force: true })));
    return;
  }

  await del(pathnames, { token: env.BLOB_READ_WRITE_TOKEN });
}
