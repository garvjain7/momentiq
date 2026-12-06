import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

export const EXPERIENCE_BUCKET = "momentiq-files";
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
export const MAX_IMAGE_COUNT = 5;
export const SIGNED_URL_SECONDS = 15 * 60;
export const MAX_ARTWORK_BYTES = 900 * 1024;

const IMAGE_TYPES: Record<string, { extension: string; signature: (bytes: Uint8Array) => boolean }> = {
  "image/jpeg": { extension: "jpg", signature: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/png": { extension: "png", signature: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  "image/webp": { extension: "webp", signature: (b) => String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP" },
  "image/avif": { extension: "avif", signature: (b) => String.fromCharCode(...b.slice(4, 12)).includes("ftypavif") || String.fromCharCode(...b.slice(4, 12)).includes("ftypavis") },
};

export async function validateImageFile(file: File) {
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) throw new Error("Each photo must be between 1 byte and 3 MB.");
  const type = IMAGE_TYPES[file.type];
  if (!type) throw new Error("Photos must be JPEG, PNG, WebP, or AVIF.");
  const bytes = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (!type.signature(bytes)) throw new Error("A photo’s contents do not match its file type.");
  return type.extension;
}

export async function uploadExperienceImages(
  supabase: SupabaseClient,
  slug: string,
  files: File[],
) {
  if (files.length > MAX_IMAGE_COUNT) throw new Error(`Choose no more than ${MAX_IMAGE_COUNT} photos.`);
  const total = files.reduce((sum, file) => sum + file.size, 0);
  if (total > MAX_IMAGE_BYTES) throw new Error("Photos must total 3 MB or less.");

  const uploaded: string[] = [];
  try {
    for (const file of files) {
      const extension = await validateImageFile(file);
      const path = `${slug}/${randomUUID()}.${extension}`;
      const { error } = await supabase.storage.from(EXPERIENCE_BUCKET).upload(path, file, {
        contentType: file.type,
        cacheControl: "3600",
        upsert: false,
      });
      if (error) throw new Error("Photo upload failed.");
      uploaded.push(path);
    }
    return uploaded;
  } catch (error) {
    if (uploaded.length) await supabase.storage.from(EXPERIENCE_BUCKET).remove(uploaded);
    throw error;
  }
}

export async function uploadExperienceArtwork(supabase: SupabaseClient, slug: string, file: File) {
  if (file.size > MAX_ARTWORK_BYTES) throw new Error("Generated artwork must be 900 KB or less.");
  const extension = await validateImageFile(file);
  const path = `${slug}/artwork/${randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from(EXPERIENCE_BUCKET).upload(path, file, {
    contentType: file.type, cacheControl: "3600", upsert: false,
  });
  if (error) throw new Error("Generated artwork upload failed.");
  return path;
}

export async function createMediaUrls(supabase: SupabaseClient, paths: string[]) {
  if (!paths.length) return [];
  const { data, error } = await supabase.storage.from(EXPERIENCE_BUCKET).createSignedUrls(paths, SIGNED_URL_SECONDS);
  if (error || !data) throw new Error("Could not prepare experience photos.");
  return data.map((item) => ({ path: item.path, url: item.signedUrl }));
}
