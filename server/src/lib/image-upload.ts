import path from "path";
import fsp from "fs/promises";
import multer from "multer";
import sharp from "sharp";
import { v4 } from "uuid";
import { HttpError } from "../utils/http";
import { AppRequirements, ErrorCodes } from "../constants";

const ALLOWED_MIME_TYPES =
    AppRequirements.media.image.allowedMimeTypes.value;

/**
 * Multer instance that buffers uploads in memory so every image goes
 * through the sharp re-encode pipeline before touching disk. The mimetype
 * filter is a cheap early rejection — the real validation is that sharp
 * must successfully decode the bytes.
 */
export function createImageUpload(maxSizeMb: number) {
    return multer({
        storage: multer.memoryStorage(),
        limits: { fileSize: maxSizeMb * 1024 * 1024 },
        fileFilter: (_req, file, cb) => {
            if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
                cb(
                    new HttpError(
                        400,
                        ErrorCodes.upload.invalidFile.code,
                        AppRequirements.media.image.allowedMimeTypes
                            .errorMessage,
                        []
                    )
                );
                return;
            }
            cb(null, true);
        }
    });
}

export interface ProcessImageOptions {
    maxDimension: number;
    quality?: number;
}

/**
 * Decodes and re-encodes an uploaded image to WebP. Re-encoding (rather
 * than storing the original bytes) strips EXIF/GPS metadata and defeats
 * polyglot files that are both a valid image and something else. `rotate()`
 * bakes in the EXIF orientation before the metadata is dropped.
 */
export async function processImageToWebp(
    buffer: Buffer,
    { maxDimension, quality = 82 }: ProcessImageOptions
): Promise<Buffer> {
    try {
        return await sharp(buffer)
            .rotate()
            .resize({
                width: maxDimension,
                height: maxDimension,
                fit: "inside",
                withoutEnlargement: true
            })
            .webp({ quality })
            .toBuffer();
    } catch {
        throw new HttpError(
            400,
            ErrorCodes.upload.invalidFile.code,
            "The uploaded file is not a valid image",
            []
        );
    }
}

/**
 * Runs the re-encode pipeline and writes the result into `dir` under a
 * random UUID filename. Returns the stored filename.
 */
export async function processAndStoreImage(
    buffer: Buffer,
    dir: string,
    options: ProcessImageOptions
): Promise<string> {
    const processed = await processImageToWebp(buffer, options);
    const fileName = `${v4()}.webp`;
    await fsp.writeFile(path.join(dir, fileName), processed);
    return fileName;
}
