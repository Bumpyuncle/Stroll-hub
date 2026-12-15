import "server-only";
import { del, put } from "@vercel/blob";

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export class UploadError extends Error {}

// On Vercel the connected store is found through BLOB_STORE_ID (OIDC, no secret needed).
// Locally we use a read-write token in .env.
function blobConfigured() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

// Saves an uploaded photo in Vercel Blob and returns its public URL.
// Returns null when no file was chosen.
export async function uploadImage(value: FormDataEntryValue | null, folder: "rooms" | "events") {
  if (!(value instanceof File) || value.size === 0) return null;

  if (!ALLOWED.includes(value.type)) {
    throw new UploadError("The photo must be a JPG, PNG, WebP or AVIF image.");
  }
  if (value.size > MAX_BYTES) {
    throw new UploadError("The photo is too big. Use one under 4 MB.");
  }
  if (!blobConfigured()) {
    throw new UploadError("Photo upload isn't set up yet. Connect a Vercel Blob store to the project.");
  }

  const extension = value.type.split("/")[1];
  const blob = await put(`${folder}/photo.${extension}`, value, {
    access: "public",
    addRandomSuffix: true, // a new name every time, so browsers never show an old cached photo
    contentType: value.type,
  });
  return blob.url;
}

// Removes an old photo. A failure here must never stop the save.
export async function deleteImage(url: string | null | undefined) {
  if (!url || !blobConfigured()) return;
  try {
    await del(url);
  } catch (error) {
    console.error("[uploads] Could not delete old photo:", error);
  }
}