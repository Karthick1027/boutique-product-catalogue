import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { adminBucket, storageDownloadUrl } from "@/lib/firebase/admin";
import { isFirebaseConfigured, isStorageEnabled } from "@/lib/firebase/env";
import { MAX_UPLOAD_BYTES, sniffImage, uploadFolders, type UploadFolder } from "@/lib/security/image-upload";
import { isSameOrigin } from "@/lib/security/request";
import { getAdminUser } from "@/lib/security/session";
import { idSchema } from "@/lib/validation/schemas";

function json(status: number, body: Record<string, unknown>) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Admin-only image upload: verified session, same origin, sniffed type, size limit. */
export async function POST(request: Request) {
  if (!isFirebaseConfigured) return json(503, { error: "Firebase is not configured." });
  if (!isStorageEnabled) {
    return json(503, { error: "Photo uploads are turned off because Firebase Storage isn't set up. Choose one of the site images instead." });
  }
  if (!isSameOrigin(request)) return json(403, { error: "Invalid request origin." });
  if (!(await getAdminUser())) return json(401, { error: "Your admin session has expired. Please sign in again." });

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_UPLOAD_BYTES + 64 * 1024) return json(413, { error: "Images must be 5 MB or smaller." });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json(400, { error: "Invalid upload." });
  }
  const file = form.get("file");
  const folder = String(form.get("folder") ?? "");
  const entityId = idSchema.safeParse(String(form.get("entityId") ?? ""));
  if (!(file instanceof File) || !uploadFolders.includes(folder as UploadFolder) || !entityId.success) {
    return json(400, { error: "Invalid upload." });
  }
  if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) return json(413, { error: "Images must be 5 MB or smaller." });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const image = sniffImage(bytes);
  if (!image) return json(415, { error: "Please upload a JPEG, PNG, WebP or AVIF image." });

  try {
    const token = randomUUID();
    const path = `catalog/${folder}/${entityId.data}/${randomUUID()}.${image.extension}`;
    await adminBucket()
      .file(path)
      .save(Buffer.from(bytes), {
        resumable: false,
        contentType: image.contentType,
        metadata: {
          cacheControl: "public, max-age=31536000, immutable",
          metadata: { firebaseStorageDownloadTokens: token },
        },
      });
    return json(200, { url: storageDownloadUrl(path, token) });
  } catch (error) {
    console.error("Image upload failed", error);
    return json(500, { error: "The image couldn't be uploaded. Please try again." });
  }
}
