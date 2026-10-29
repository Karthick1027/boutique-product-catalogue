"use client";

import { ArrowLeft, ArrowRight, ImagePlus, Trash2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { isLocalImage } from "@/components/products/product-image";
import { Spinner } from "@/components/ui/button";
import { imageLibrary } from "@/content/image-library";
import { cn } from "@/lib/cn";
import { isStorageEnabled } from "@/lib/firebase/env";
import { MAX_UPLOAD_BYTES, type UploadFolder } from "@/lib/security/image-upload";

const ACCEPT = "image/jpeg,image/png,image/webp,image/avif";

async function uploadImage(file: File, folder: UploadFolder, entityId: string): Promise<string> {
  if (!ACCEPT.split(",").includes(file.type)) throw new Error(`${file.name}: use a JPEG, PNG, WebP or AVIF image.`);
  if (file.size > MAX_UPLOAD_BYTES) throw new Error(`${file.name} is larger than 5 MB.`);
  const body = new FormData();
  body.set("file", file);
  body.set("folder", folder);
  body.set("entityId", entityId);
  const response = await fetch("/api/admin/upload", { method: "POST", body });
  const result = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!response.ok || !result.url) throw new Error(result.error ?? "Upload failed.");
  return result.url;
}

type ImageUploaderProps = {
  folder: UploadFolder;
  entityId: string;
  value: string[];
  onChange: (urls: string[]) => void;
  max?: number;
  label: string;
  hint?: string;
};

/**
 * Uploads, picks, reorders and removes images. The first image is the cover photo.
 * Without Firebase Storage, only the images bundled with the site can be chosen.
 */
export function ImageUploader({ folder, entityId, value, onChange, max = 8, label, hint }: ImageUploaderProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const libraryChoices = imageLibrary.filter((image) => !value.includes(image.src));
  const hasRoom = value.length < max;
  // Tracks the newest list while several uploads finish one after another.
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const room = max - latest.current.length;
    const selected = Array.from(files).slice(0, Math.max(0, room));
    if (selected.length < files.length) setError(`You can add up to ${max} images.`);
    setUploading((count) => count + selected.length);
    for (const file of selected) {
      try {
        const url = await uploadImage(file, folder, entityId);
        latest.current = [...latest.current, url];
        onChange(latest.current);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Upload failed.");
      } finally {
        setUploading((count) => count - 1);
      }
    }
    if (inputRef.current) inputRef.current.value = "";
  }

  function move(index: number, delta: number) {
    const next = [...value];
    const [item] = next.splice(index, 1);
    next.splice(index + delta, 0, item!);
    onChange(next);
  }

  return (
    <div>
      <p className="text-sm font-medium" id={`${inputId}-label`}>
        {label}
      </p>
      {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
      <ul role="list" className="mt-3 grid grid-cols-2 gap-3 min-[480px]:grid-cols-3 md:grid-cols-4">
        {value.map((url, index) => (
          <li key={url} className="overflow-hidden rounded-xl border border-line bg-cream">
            <div className="relative aspect-square">
              <Image src={url} alt={`Image ${index + 1}`} fill sizes="200px" className="object-cover" unoptimized={isLocalImage(url)} />
              {index === 0 && max > 1 && (
                <span className="absolute left-2 top-2 rounded-full bg-forest px-2 py-0.5 text-xs font-medium text-ivory">Cover</span>
              )}
            </div>
            <div className="flex items-center justify-between bg-surface px-1 py-1">
              <div className="flex">
                <button
                  type="button"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  className="inline-flex size-10 items-center justify-center rounded-lg hover:bg-sage-50 disabled:opacity-30"
                  aria-label={`Move image ${index + 1} earlier`}
                >
                  <ArrowLeft className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => move(index, 1)}
                  disabled={index === value.length - 1}
                  className="inline-flex size-10 items-center justify-center rounded-lg hover:bg-sage-50 disabled:opacity-30"
                  aria-label={`Move image ${index + 1} later`}
                >
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => onChange(value.filter((item) => item !== url))}
                className="inline-flex size-10 items-center justify-center rounded-lg text-danger hover:bg-danger-50"
                aria-label={`Remove image ${index + 1}`}
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
        {isStorageEnabled && hasRoom && (
          <li>
            <label
              htmlFor={inputId}
              className={cn(
                "flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line-strong bg-surface p-3 text-center text-sm text-muted transition-colors hover:border-forest hover:text-forest",
                "has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-terracotta-deep",
              )}
            >
              {uploading > 0 ? <Spinner className="size-6" /> : <ImagePlus className="size-6" aria-hidden="true" />}
              <span className="font-medium">{uploading > 0 ? `Uploading ${uploading}…` : value.length ? "Add image" : "Upload image"}</span>
              <span className="text-xs">JPEG, PNG, WebP · max 5 MB</span>
              <input
                ref={inputRef}
                id={inputId}
                type="file"
                accept={ACCEPT}
                multiple={max > 1}
                className="sr-only"
                aria-labelledby={`${inputId}-label`}
                onChange={(event) => handleFiles(event.target.files)}
              />
            </label>
          </li>
        )}
      </ul>
      {!isStorageEnabled && (
        <p className="mt-3 rounded-xl bg-warning-50 px-3 py-2 text-sm text-warning">
          Photo uploads are turned off because Firebase Storage isn&apos;t set up for this site. Choose from the site images;
          new photos are added to the website&apos;s <code>public/images</code> folder by your developer.
        </p>
      )}
      {hasRoom && libraryChoices.length > 0 && (
        <div className="mt-3">
          <button
            type="button"
            aria-expanded={libraryOpen}
            onClick={() => setLibraryOpen((open) => !open)}
            className="inline-flex min-h-10 items-center text-sm font-medium text-forest underline-offset-4 hover:underline"
          >
            {libraryOpen ? "Hide site images" : "Choose from site images"}
          </button>
          {libraryOpen && (
            <ul role="list" className="mt-2 grid grid-cols-3 gap-2 min-[480px]:grid-cols-4 md:grid-cols-6">
              {libraryChoices.map((image) => (
                <li key={image.src}>
                  <button
                    type="button"
                    onClick={() => onChange([...value, image.src].slice(0, max))}
                    className="relative block aspect-square w-full overflow-hidden rounded-lg border border-line hover:border-forest"
                    aria-label={`Use site image: ${image.label}`}
                  >
                    <Image src={image.src} alt="" fill sizes="120px" className="object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {error && (
        <p className="mt-2 text-sm font-medium text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
