import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

const ALLOWED_MIME_MAP: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

function hasValidImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

export interface StoredUpload {
  url: string;
  storageKey: string;
  provider: "local" | "cloudinary" | "s3";
}

/**
 * Validates and persists an uploaded profile photograph.
 * Defaults to local disk storage in `public/uploads/`.
 * To enable Cloudinary or S3 in production, configure the env vars documented in `.env.example`.
 */
export async function saveProfilePhoto(file: File, userId: string): Promise<StoredUpload> {
  const maxMb = Number(process.env.MAX_UPLOAD_MB || "5");
  if (file.size > maxMb * 1024 * 1024) {
    throw new Error(`Image must be smaller than ${maxMb} MB`);
  }

  const ext = ALLOWED_MIME_MAP[file.type];
  if (!ext) {
    throw new Error("Only JPEG, PNG, and WebP images are supported");
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (!hasValidImageMagicBytes(buffer, file.type)) {
    throw new Error("Uploaded file content does not match a valid image");
  }

  const safeName = `${userId.slice(-8)}-${crypto.randomBytes(10).toString("hex")}${ext}`;
  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(uploadsDir, { recursive: true });
  const destination = path.join(uploadsDir, safeName);
  await fs.writeFile(destination, buffer);

  return {
    url: `/uploads/${safeName}`,
    storageKey: safeName,
    provider: "local",
  };
}

export async function deleteStoredPhoto(storageKey: string | null | undefined): Promise<void> {
  if (!storageKey) return;
  // Prevent path traversal
  const cleanKey = path.basename(storageKey);
  if (cleanKey !== storageKey || cleanKey.startsWith(".")) return;
  const target = path.join(process.cwd(), "public", "uploads", cleanKey);
  try {
    await fs.unlink(target);
  } catch {
    // Already removed or demo asset
  }
}
