import { drawSmall } from "@/lib/shrink";

/** Shrinks a photo in the browser, then uploads it. Returns its address. */
export async function uploadPhoto(file: File): Promise<string> {
  let blob: Blob | null;
  try {
    const { canvas } = await drawSmall(file, 1600);
    blob = await new Promise((done) => canvas.toBlob(done, "image/webp", 0.86));
  } catch {
    throw new Error(`"${file.name}" could not be opened. Use a JPG, PNG or WebP photo.`);
  }
  if (!blob) throw new Error(`"${file.name}" could not be read.`);
  return uploadBlob(blob);
}

export async function uploadBlob(blob: Blob): Promise<string> {
  const res = await fetch("/api/uploads", { method: "POST", body: blob });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? "The photo was not saved.");
  return body.url;
}
