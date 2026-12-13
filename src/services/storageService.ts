import { isSupabaseConfigured, supabase } from '../lib/supabase';

export const PRODUCT_IMAGES_BUCKET = 'product-images';
export const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
] as const;

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

export interface StorageUploadResult {
  path: string | null;
  publicUrl: string | null;
  error: string | null;
}

export function validateProductImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    return 'Unsupported image format. Please upload JPG, PNG, WebP, or AVIF.';
  }
  if (file.size <= 0) {
    return 'Selected file is empty.';
  }
  if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
    return 'Image exceeds the 5 MB size limit.';
  }
  return null;
}

function buildSafeStoragePath(file: File, folder = 'products'): string {
  const ext = MIME_TO_EXT[file.type] || 'webp';
  const safeRandom =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const timestamp = Date.now();
  return `${folder}/${timestamp}-${safeRandom}.${ext}`;
}

/**
 * Extracts the bucket-relative object path from either a raw storage path
 * or a Supabase Storage public URL pointing to `product-images`.
 */
export function extractStoragePathFromUrl(pathOrUrl?: string | null): string | null {
  if (!pathOrUrl) return null;
  const trimmed = pathOrUrl.trim();
  if (!trimmed) return null;

  // Already a relative storage path (e.g. products/174...-uuid.webp)
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://') && !trimmed.startsWith('/')) {
    return trimmed;
  }

  const marker = `/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/`;
  const idx = trimmed.indexOf(marker);
  if (idx === -1) return null;

  const rawPath = trimmed.slice(idx + marker.length).split('?')[0];
  return rawPath ? decodeURIComponent(rawPath) : null;
}

export function getProductImagePublicUrl(path: string): string | null {
  if (!isSupabaseConfigured || !supabase || !path.trim()) {
    return null;
  }
  const { data } = supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .getPublicUrl(path.trim());
  return data.publicUrl || null;
}

/**
 * Uploads a validated product image to the `product-images` Supabase Storage bucket.
 * Server-side storage.objects RLS enforces that only authenticated admins can upload.
 */
export async function uploadProductImage(
  file: File,
  folder = 'products'
): Promise<StorageUploadResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      path: null,
      publicUrl: null,
      error: 'Supabase is not configured. Connect Supabase to upload product images.',
    };
  }

  const validationError = validateProductImageFile(file);
  if (validationError) {
    return { path: null, publicUrl: null, error: validationError };
  }

  const objectPath = buildSafeStoragePath(file, folder);

  try {
    const { data, error } = await supabase.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .upload(objectPath, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: false,
      });

    if (error) {
      return {
        path: null,
        publicUrl: null,
        error: error.message || 'Image upload failed. Verify admin permissions and bucket policies.',
      };
    }

    const uploadedPath = data.path;
    const publicUrl = getProductImagePublicUrl(uploadedPath);

    return {
      path: uploadedPath,
      publicUrl,
      error: null,
    };
  } catch (err) {
    return {
      path: null,
      publicUrl: null,
      error: err instanceof Error ? err.message : 'Network error during image upload.',
    };
  }
}

/**
 * Deletes an image object from the `product-images` Storage bucket.
 * Ignores external URLs or bundled static assets not hosted in `product-images`.
 */
export async function deleteProductImage(
  pathOrUrl?: string | null
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase is not configured.' };
  }

  const objectPath = extractStoragePathFromUrl(pathOrUrl);
  if (!objectPath) {
    return { error: null };
  }

  try {
    const { error } = await supabase.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .remove([objectPath]);

    if (error) {
      return { error: error.message || 'Failed to delete storage object.' };
    }
    return { error: null };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Network error while deleting image.',
    };
  }
}

/**
 * Replaces an existing product image: uploads the new file first,
 * and only deletes the previous Storage object after the new upload succeeds.
 */
export async function replaceProductImage(
  newFile: File,
  previousPathOrUrl?: string | null,
  folder = 'products'
): Promise<StorageUploadResult> {
  const uploadResult = await uploadProductImage(newFile, folder);
  if (uploadResult.error || !uploadResult.path) {
    return uploadResult;
  }

  if (previousPathOrUrl) {
    // Best-effort cleanup of the previous image in our bucket
    await deleteProductImage(previousPathOrUrl);
  }

  return uploadResult;
}
