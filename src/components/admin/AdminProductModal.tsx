import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Trash2, Upload, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import {
  deleteProductImage,
  replaceProductImage,
  resolveProductImageUrl,
  uploadProductImage,
  validateProductImageFile,
} from '../../services/storageService';
import type { Category, Product, ProductMutationInput } from '../../types/database';
import { ProductImage } from '../common/ProductImage';

interface AdminProductModalProps {
  categories: Category[];
  initialProduct?: Product | null;
  defaultSortOrder?: number;
  readOnly: boolean;
  onClose: () => void;
  onSubmit: (
    input: ProductMutationInput,
    productId?: string
  ) => Promise<{ error: string | null }>;
}

const COMMON_CURRENCIES = ['USD', 'SAR', 'AED', 'EUR', 'GBP', 'USDT'] as const;

export function AdminProductModal({
  categories,
  initialProduct = null,
  defaultSortOrder = 0,
  readOnly,
  onClose,
  onSubmit,
}: AdminProductModalProps) {
  const { lang, t } = useLanguage();
  const isEditing = Boolean(initialProduct);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [nameEn, setNameEn] = useState(initialProduct?.name_en ?? '');
  const [nameAr, setNameAr] = useState(initialProduct?.name_ar ?? '');
  const [categoryId, setCategoryId] = useState(
    initialProduct?.category_id ?? categories[0]?.id ?? ''
  );
  const [price, setPrice] = useState(
    initialProduct ? String(initialProduct.price) : '14.00'
  );
  const [currency, setCurrency] = useState(initialProduct?.currency ?? 'USD');
  const [stockQuantity, setStockQuantity] = useState(
    initialProduct ? String(initialProduct.stock_quantity) : '10'
  );
  const [sortOrder, setSortOrder] = useState(
    initialProduct ? String(initialProduct.sort_order) : String(defaultSortOrder)
  );
  const [imagePath, setImagePath] = useState<string>(initialProduct?.image_path ?? '');
  const [descriptionEn, setDescriptionEn] = useState(
    initialProduct?.description_en ?? ''
  );
  const [descriptionAr, setDescriptionAr] = useState(
    initialProduct?.description_ar ?? ''
  );
  const [isActive, setIsActive] = useState(initialProduct?.is_active ?? true);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedCategorySlug = useMemo(
    () => categories.find((c) => c.id === categoryId)?.slug,
    [categories, categoryId]
  );

  const previewUrl = useMemo(
    () => resolveProductImageUrl(imagePath || null, selectedCategorySlug),
    [imagePath, selectedCategorySlug]
  );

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

    const trimmedExistingPath = imagePath.trim();
    const result = trimmedExistingPath
      ? await replaceProductImage(file, trimmedExistingPath, 'products')
      : await uploadProductImage(file, 'products');

    setUploading(false);

    if (result.error || !result.path) {
      setError(result.error || 'Failed to upload image to product-images bucket.');
      return;
    }

    setImagePath(result.path);
  }

  async function handleRemoveImage() {
    if (readOnly) return;
    setError(null);
    const trimmed = imagePath.trim();
    if (trimmed) {
      setUploading(true);
      const res = await deleteProductImage(trimmed);
      setUploading(false);
      if (res.error) {
        setError(res.error);
        return;
      }
    }
    setImagePath('');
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
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      setError('Enter a valid non-negative price.');
      return;
    }

    const parsedStock = Number(stockQuantity);
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      setError('Stock quantity must be a whole number of 0 or greater.');
      return;
    }

    const parsedSort = Number(sortOrder);
    if (!Number.isInteger(parsedSort)) {
      setError('Sort order must be an integer.');
      return;
    }

    const normalizedCurrency = currency.trim().toUpperCase();
    if (!normalizedCurrency) {
      setError('Currency is required (e.g., USD).');
      return;
    }

    setSaving(true);
    setError(null);

    const res = await onSubmit(
      {
        category_id: categoryId,
        name_en: nameEn.trim(),
        name_ar: nameAr.trim(),
        description_en: descriptionEn.trim(),
        description_ar: descriptionAr.trim() || descriptionEn.trim(),
        price: numericPrice,
        currency: normalizedCurrency,
        stock_quantity: parsedStock,
        image_path: imagePath.trim() || null,
        is_active: isActive,
        sort_order: parsedSort,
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2.5 sm:p-4 backdrop-blur-sm"
    >
      <div className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-2xl border border-slate-800 bg-[#101524] p-4 sm:p-7">
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <h2 id="product-modal-title" className="text-lg font-bold text-white min-w-0 break-words">
            {isEditing ? t.admin.products.editModalTitle : t.admin.products.modalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.admin.products.cancel}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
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
          <div className="mt-4 rounded-lg border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200 break-words">
            {error}
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="mt-5 space-y-5">
          {/* Supabase Storage Image Uploader & Preview (`product-images` -> `image_path`) */}
          <div className="rounded-xl border border-slate-800 bg-[#090C15] p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="w-full sm:w-36 shrink-0 overflow-hidden rounded-lg border border-slate-800">
                <ProductImage
                  src={previewUrl}
                  alt={nameEn || 'Product preview'}
                  aspectClass="aspect-[4/3]"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-3">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-white">
                    Product Image (Bucket: product-images)
                  </p>
                  <p className="text-[11px] text-slate-400 break-words">
                    JPG, PNG, WebP, or AVIF up to 5 MB. Stored path is saved in{' '}
                    <span className="font-mono text-slate-300">products.image_path</span>.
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
                    className="inline-flex min-h-[40px] h-10 sm:h-9 items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-600/15 px-3 text-xs font-semibold text-indigo-200 transition-colors hover:bg-indigo-600/25 disabled:opacity-45"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {uploading
                        ? t.admin.products.uploadingImage
                        : imagePath.trim()
                        ? t.admin.products.replaceImage
                        : t.admin.products.uploadImage}
                    </span>
                  </button>

                  {imagePath.trim() && (
                    <button
                      type="button"
                      disabled={readOnly || uploading}
                      onClick={handleRemoveImage}
                      className="inline-flex min-h-[40px] h-10 sm:h-9 items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-medium text-slate-300 transition-colors hover:border-rose-500/40 hover:text-rose-300 disabled:opacity-45"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.admin.products.removeImage}</span>
                    </button>
                  )}
                </div>

                <input
                  type="text"
                  value={imagePath}
                  onChange={(e) => setImagePath(e.target.value)}
                  placeholder="products/173...uuid.webp (auto-filled after upload)"
                  className="h-10 sm:h-9 w-full rounded-lg border border-slate-800 bg-[#101524] px-3 font-mono text-base sm:text-xs text-slate-200 placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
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
                className="h-11 sm:h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none"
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
                className="h-11 sm:h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                required
                className="h-11 sm:h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'ar' ? c.name_ar : c.name_en}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Price
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="h-11 sm:h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 font-mono text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Currency
                </label>
                <input
                  type="text"
                  list="buraqflow-currency-options"
                  required
                  maxLength={10}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                  placeholder="USD"
                  className="h-11 sm:h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 font-mono text-base sm:text-sm text-white uppercase focus:border-indigo-500 focus:outline-none"
                />
                <datalist id="buraqflow-currency-options">
                  {COMMON_CURRENCIES.map((code) => (
                    <option key={code} value={code} />
                  ))}
                </datalist>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Stock Quantity (stock_quantity)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                required
                value={stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
                className="h-11 sm:h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 font-mono text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Sort Order (sort_order)
              </label>
              <input
                type="number"
                step="1"
                required
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="h-11 sm:h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 font-mono text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Description (English)
              </label>
              <textarea
                rows={4}
                value={descriptionEn}
                onChange={(e) => setDescriptionEn(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#090C15] p-3 text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Description (Arabic)
              </label>
              <textarea
                rows={4}
                dir="rtl"
                value={descriptionAr}
                onChange={(e) => setDescriptionAr(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#090C15] p-3 text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1 text-xs text-slate-300">
            <label className="inline-flex min-h-[36px] items-center gap-2.5">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="h-4 w-4 shrink-0 rounded border-slate-700 bg-[#090C15]"
              />
              <span>Active in Storefront (is_active)</span>
            </label>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 sm:gap-3 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] h-11 sm:h-10 w-full sm:w-auto rounded-lg border border-slate-700 px-4 text-xs font-semibold text-slate-300 hover:text-white"
            >
              {t.admin.products.cancel}
            </button>
            <button
              type="submit"
              disabled={saving || uploading || readOnly}
              className="min-h-[44px] h-11 sm:h-10 w-full sm:w-auto rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-xs font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50"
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
