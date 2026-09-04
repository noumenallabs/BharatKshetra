import crypto from "crypto";

export const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_BYTES = 15 * 1024 * 1024;
export const MAX_DIM = 12_000;

export function validateMime(mime: string): boolean {
  return (ALLOWED_MIME as readonly string[]).includes(mime);
}

export function validateFileSize(bytes: number): boolean {
  return bytes <= MAX_BYTES;
}

export function checksumSha256(buf: Buffer): string {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

export function validateDimensions(width: number, height: number): boolean {
  return width <= MAX_DIM && height <= MAX_DIM && width > 0 && height > 0;
}

export function validateFocalPoint(x: number, y: number): boolean {
  return x >= 0 && x <= 1 && y >= 0 && y <= 1;
}
