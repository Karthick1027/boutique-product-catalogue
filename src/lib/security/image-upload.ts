export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export type AllowedImage = { contentType: "image/jpeg" | "image/png" | "image/webp" | "image/avif"; extension: string };

/**
 * Identifies an image from its first bytes rather than trusting the file name
 * or the browser-supplied type. Only JPEG, PNG, WebP and AVIF are accepted;
 * SVG is rejected because it can carry scripts.
 */
export function sniffImage(bytes: Uint8Array): AllowedImage | null {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end));
  if (bytes.length < 12) return null;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { contentType: "image/jpeg", extension: "jpg" };
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG" && bytes[4] === 0x0d && bytes[5] === 0x0a) {
    return { contentType: "image/png", extension: "png" };
  }
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { contentType: "image/webp", extension: "webp" };
  if (ascii(4, 8) === "ftyp" && ["avif", "avis"].includes(ascii(8, 12))) return { contentType: "image/avif", extension: "avif" };
  return null;
}

export const uploadFolders = ["products", "categories", "branding"] as const;
export type UploadFolder = (typeof uploadFolders)[number];
