import { STORE_CONFIG } from '../config/store';
import { formatSupabaseError, isSupabaseConfigured, supabase } from '../lib/supabase';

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
  if (
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
    )
  ) {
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

function buildUniqueStorageFilename(file: File, folder = 'products'): string {
  const ext = MIME_TO_EXT[file.type] || 'webp';
  const uniqueId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${folder}/${Date.now()}-${uniqueId}.${ext}`;
}

/**
 * Extracts a relative object path inside `product-images` from either a raw path
 * or a full Supabase Storage public URL.
 */
export function extractStoragePath(pathOrUrl?: string | null): string | null {
  if (!pathOrUrl) return null;
  const trimmed = pathOrUrl.trim();
  if (!trimmed) return null;

  // Bundled local preview assets are not Storage objects
  if (trimmed.startsWith('/')) return null;

  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    return trimmed;
  }

  const marker = `/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/`;
  const idx = trimmed.indexOf(marker);
  if (idx === -1) return null;

  const rawPath = trimmed.slice(idx + marker.length).split('?')[0];
  return rawPath ? decodeURIComponent(rawPath) : null;
}

/**
 * Resolves `products.image_path` into a browser-ready public URL using
 * Supabase Storage `getPublicUrl`, falling back cleanly when missing.
 */
export function resolveProductImageUrl(
  imagePath?: string | null,
  categorySlug?: string
): string {
  const trimmed = imagePath?.trim() ?? '';

  if (trimmed) {
    // Allow already-resolved absolute HTTPS URLs or bundled local preview assets
    if (
      trimmed.startsWith('https://') ||
      trimmed.startsWith('http://') ||
      trimmed.startsWith('/')
    ) {
      return trimmed;
    }

    if (isSupabaseConfigured && supabase) {
      const { data } = supabase.storage
        .from(PRODUCT_IMAGES_BUCKET)
        .getPublicUrl(trimmed);
      if (data?.publicUrl) {
        return data.publicUrl;
      }
    }
  }

  if (categorySlug && STORE_CONFIG.categoryImages[categorySlug]) {
    return STORE_CONFIG.categoryImages[categorySlug];
  }
  return STORE_CONFIG.categoryImages['other-digital-products'];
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
 * Uploads an image with a unique filename to the `product-images` bucket.
 * Storage RLS policies enforce that only verified admins can upload.
 */
export async function uploadProductImage(
  file: File,
  folder = 'products'
): Promise<StorageUploadResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      path: null,
      publicUrl: null,
      error: 'Supabase is not configured. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to upload images.',
    };
  }

  const validationError = validateProductImageFile(file);
  if (validationError) {
    return { path: null, publicUrl: null, error: validationError };
  }

  const objectPath = buildUniqueStorageFilename(file, folder);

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
        error: formatSupabaseError(error, 'Image upload failed.'),
      };
    }

    const savedPath = data.path;
    const publicUrl = getProductImagePublicUrl(savedPath);

    return {
      path: savedPath,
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

export async function deleteProductImage(
  pathOrUrl?: string | null
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase is not configured.' };
  }

  const objectPath = extractStoragePath(pathOrUrl);
  if (!objectPath) {
    return { error: null };
  }

  try {
    const { error } = await supabase.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .remove([objectPath]);

    if (error) {
      return { error: formatSupabaseError(error, 'Failed to delete image from storage.') };
    }
    return { error: null };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : 'Network error while deleting image.',
    };
  }
}

/**
 * Replaces an existing image in `product-images` by uploading the new unique file
 * first and removing the old storage path only after upload succeeds.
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
    await deleteProductImage(previousPathOrUrl);
  }

  return uploadResult;
}
