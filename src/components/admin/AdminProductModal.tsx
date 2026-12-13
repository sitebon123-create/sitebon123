import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Trash2, Upload, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import {
  deleteProductImage,
  extractStoragePathFromUrl,
  replaceProductImage,
  uploadProductImage,
  validateProductImageFile,
} from '../../services/storageService';
import type {
  Category,
  Product,
  ProductMutationInput,
  StockStatus,
} from '../../types/database';
import { ProductImage } from '../common/ProductImage';

interface AdminProductModalProps {
  categories: Category[];
  initialProduct?: Product | null;
  readOnly: boolean;
  onClose: () => void;
  onSubmit: (
    input: ProductMutationInput,
    productId?: string
  ) => Promise<{ error: string | null }>;
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function AdminProductModal({
  categories,
  initialProduct = null,
  readOnly,
  onClose,
  onSubmit,
}: AdminProductModalProps) {
  const { lang, t } = useLanguage();
  const isEditing = Boolean(initialProduct);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [nameEn, setNameEn] = useState(initialProduct?.name_en ?? '');
  const [nameAr, setNameAr] = useState(initialProduct?.name_ar ?? '');
  const [slug, setSlug] = useState(initialProduct?.slug ?? '');
  const [sku, setSku] = useState(initialProduct?.sku ?? '');
  const [categoryId, setCategoryId] = useState(
    initialProduct?.category_id ?? categories[0]?.id ?? ''
  );
  const [price, setPrice] = useState(
    initialProduct ? String(initialProduct.price) : '14.00'
  );
  const [compareAtPrice, setCompareAtPrice] = useState(
    initialProduct?.compare_at_price != null
      ? String(initialProduct.compare_at_price)
      : ''
  );
  const [duration, setDuration] = useState(initialProduct?.duration ?? '1 Month');
  const [stockStatus, setStockStatus] = useState<StockStatus>(
    initialProduct?.stock_status ?? 'in_stock'
  );
  const [imageUrl, setImageUrl] = useState(initialProduct?.image_url ?? '');
  const [imagePath, setImagePath] = useState<string | null>(
    initialProduct?.image_path ?? extractStoragePathFromUrl(initialProduct?.image_url)
  );
  const [descriptionEn, setDescriptionEn] = useState(
    initialProduct?.description_en ?? ''
  );
  const [descriptionAr, setDescriptionAr] = useState(
    initialProduct?.description_ar ?? ''
  );
  const [featuresEnText, setFeaturesEnText] = useState(
    (initialProduct?.features_en ?? []).join('\n')
  );
  const [featuresArText, setFeaturesArText] = useState(
    (initialProduct?.features_ar ?? []).join('\n')
  );
  const [isFeatured, setIsFeatured] = useState(initialProduct?.is_featured ?? false);
  const [isBestSeller, setIsBestSeller] = useState(
    initialProduct?.is_best_seller ?? false
  );
  const [isActive, setIsActive] = useState(initialProduct?.is_active ?? true);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (readOnly) {
      setError(t.admin.products.readOnlyNotice);
      return;
    }

    const validationError = validateProductImageFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setUploading(true);
    setError(null);

    const result = imagePath
      ? await replaceProductImage(file, imagePath, 'products')
      : await uploadProductImage(file, 'products');

    setUploading(false);

    if (result.error || !result.publicUrl) {
      setError(result.error || 'Failed to upload image to product-images bucket.');
      return;
    }

    setImageUrl(result.publicUrl);
    setImagePath(result.path);
  }

  async function handleRemoveImage() {
    if (readOnly) return;
    setError(null);
    if (imagePath) {
      setUploading(true);
      const res = await deleteProductImage(imagePath);
      setUploading(false);
      if (res.error) {
        setError(res.error);
        return;
      }
    }
    setImageUrl('');
    setImagePath(null);
  }

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    if (readOnly) {
      setError(t.admin.products.readOnlyNotice);
      return;
    }

    if (!nameEn.trim() || !nameAr.trim()) {
      setError('Both English and Arabic product names are required.');
      return;
    }

    if (!categoryId) {
      setError('Please select a category.');
      return;
    }

    const numericPrice = Number(price);
    const numericCompare = compareAtPrice.trim() ? Number(compareAtPrice) : null;
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setError('Enter a valid non-negative price.');
      return;
    }
    if (numericCompare !== null && (!Number.isFinite(numericCompare) || numericCompare < 0)) {
      setError('Compare-at price must be a valid non-negative number.');
      return;
    }

    const computedSlug = slugify(slug || nameEn);
    if (!computedSlug) {
      setError('Please provide a valid URL slug.');
      return;
    }

    const featuresEn = featuresEnText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const featuresAr = featuresArText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    setSaving(true);
    setError(null);

    const res = await onSubmit(
      {
        name_en: nameEn.trim(),
        name_ar: nameAr.trim(),
        slug: computedSlug,
        sku: sku.trim() || undefined,
        description_en: descriptionEn.trim(),
        description_ar: descriptionAr.trim() || descriptionEn.trim(),
        features_en: featuresEn,
        features_ar: featuresAr.length > 0 ? featuresAr : featuresEn,
        price: numericPrice,
        compare_at_price: numericCompare,
        category_id: categoryId,
        image_url: imageUrl.trim(),
        image_path: imagePath,
        duration: duration.trim() || '1 Month',
        duration_options: initialProduct?.duration_options,
        stock_status: stockStatus,
        is_featured: isFeatured,
        is_best_seller: isBestSeller,
        is_active: isActive,
      },
      initialProduct?.id
    );

    setSaving(false);
    if (res.error) {
      setError(res.error);
    } else {
      onClose();
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-800 bg-[#101524] p-6 sm:p-7">
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <h2 id="product-modal-title" className="text-lg font-bold text-white">
            {isEditing ? t.admin.products.editModalTitle : t.admin.products.modalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.admin.products.cancel}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {readOnly && (
          <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-950/20 px-4 py-3 text-xs text-amber-200">
            {t.admin.products.readOnlyNotice}
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-lg border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="mt-5 space-y-5">
          {/* Supabase Storage Image Uploader & Preview */}
          <div className="rounded-xl border border-slate-800 bg-[#090C15] p-4 space-y-3">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="w-full sm:w-36 shrink-0 overflow-hidden rounded-lg border border-slate-800">
                <ProductImage
                  src={imageUrl}
                  alt={nameEn || 'Product preview'}
                  aspectClass="aspect-[4/3]"
                />
              </div>

              <div className="flex-1 space-y-3">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-white">
                    Product Image (Supabase Storage: product-images)
                  </p>
                  <p className="text-[11px] text-slate-400">
                    JPG, PNG, WebP, or AVIF up to 5 MB. Admin RLS enforced on upload,
                    replace, and delete.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={readOnly || uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-600/15 px-3 text-xs font-semibold text-indigo-200 transition-colors hover:bg-indigo-600/25 disabled:opacity-45"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {uploading
                        ? t.admin.products.uploadingImage
                        : imageUrl
                        ? t.admin.products.replaceImage
                        : t.admin.products.uploadImage}
                    </span>
                  </button>

                  {imageUrl && (
                    <button
                      type="button"
                      disabled={readOnly || uploading}
                      onClick={handleRemoveImage}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-medium text-slate-300 transition-colors hover:border-rose-500/40 hover:text-rose-300 disabled:opacity-45"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.admin.products.removeImage}</span>
                    </button>
                  )}
                </div>

                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    setImagePath(extractStoragePathFromUrl(e.target.value));
                  }}
                  placeholder="https://... (auto-filled after upload or paste public URL)"
                  className="h-9 w-full rounded-lg border border-slate-800 bg-[#101524] px-3 text-xs text-slate-200 placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Name (English)
              </label>
              <input
                type="text"
                required
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Name (Arabic)
              </label>
              <input
                type="text"
                required
                dir="rtl"
                value={nameAr}
                onChange={(e) => setNameAr(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'ar' ? c.name_ar : c.name_en}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                SKU / Product Code
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="BF-AI-004"
                className="h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 font-mono text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Price (USD)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 font-mono text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Original / Compare-at Price
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={compareAtPrice}
                onChange={(e) => setCompareAtPrice(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 font-mono text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Duration
              </label>
              <input
                type="text"
                required
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="1 Month"
                className="h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Stock Status
              </label>
              <select
                value={stockStatus}
                onChange={(e) => setStockStatus(e.target.value as StockStatus)}
                className="h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="in_stock">{t.catalog.stockInStock}</option>
                <option value="limited">{t.catalog.stockLimited}</option>
                <option value="out_of_stock">{t.catalog.stockOutOfStock}</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              URL Slug
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder={slugify(nameEn) || 'chatgpt-plus-private'}
              className="h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 font-mono text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Description (English)
              </label>
              <textarea
                rows={3}
                value={descriptionEn}
                onChange={(e) => setDescriptionEn(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#090C15] p-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Description (Arabic)
              </label>
              <textarea
                rows={3}
                dir="rtl"
                value={descriptionAr}
                onChange={(e) => setDescriptionAr(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#090C15] p-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Key Features EN (one per line)
              </label>
              <textarea
                rows={3}
                value={featuresEnText}
                onChange={(e) => setFeaturesEnText(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#090C15] p-3 text-xs text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Key Features AR (one per line)
              </label>
              <textarea
                rows={3}
                dir="rtl"
                value={featuresArText}
                onChange={(e) => setFeaturesArText(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#090C15] p-3 text-xs text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1 text-xs text-slate-300">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="rounded border-slate-700 bg-[#090C15]"
              />
              <span>Featured</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={isBestSeller}
                onChange={(e) => setIsBestSeller(e.target.checked)}
                className="rounded border-slate-700 bg-[#090C15]"
              />
              <span>Best Seller</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded border-slate-700 bg-[#090C15]"
              />
              <span>Active in Storefront</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg border border-slate-700 px-4 text-xs font-semibold text-slate-300 hover:text-white"
            >
              {t.admin.products.cancel}
            </button>
            <button
              type="submit"
              disabled={saving || uploading || readOnly}
              className="h-10 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-xs font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50"
            >
              {isEditing
                ? t.admin.products.updateProduct
                : t.admin.products.saveProduct}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
