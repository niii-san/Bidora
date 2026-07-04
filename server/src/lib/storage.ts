import path from "path";
import fs from "fs";
import fsp from "fs/promises";
// concrete module import — the config barrel re-exports start-server, which
// (indirectly) imports this file: a circular import
import { ENV } from "../config/env";

export const STORAGE_ROOT = path.resolve(process.cwd(), ENV.STORAGE_DIR);

// Served publicly by express.static under /static/images
export const PUBLIC_IMAGES_DIR = path.join(STORAGE_ROOT, "images");
// Never exposed by static serving — files here stream only through
// auth-gated routes (e.g. KYC documents)
export const PRIVATE_STORAGE_DIR = path.join(STORAGE_ROOT, "private");

export const StorageDirs = {
    avatars: path.join(PUBLIC_IMAGES_DIR, "avatars"),
    listings: path.join(PUBLIC_IMAGES_DIR, "listings"),
    kyc: path.join(PRIVATE_STORAGE_DIR, "kyc")
} as const;

export function ensureStorageDirs() {
    for (const dir of Object.values(StorageDirs)) {
        fs.mkdirSync(dir, { recursive: true });
    }
}

/**
 * Resolves a stored filename inside one of the storage directories,
 * refusing anything that escapes it (path traversal).
 */
export function resolveStoredFile(
    dir: (typeof StorageDirs)[keyof typeof StorageDirs],
    fileName: string
): string {
    const resolved = path.resolve(dir, fileName);
    if (!resolved.startsWith(dir + path.sep)) {
        throw new Error(`Refusing to resolve path outside storage: ${fileName}`);
    }
    return resolved;
}

/** Deletes a stored file, ignoring files that are already gone. */
export async function deleteStoredFile(absolutePath: string): Promise<void> {
    try {
        await fsp.unlink(absolutePath);
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
}
