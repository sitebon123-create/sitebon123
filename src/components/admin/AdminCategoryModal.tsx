import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { Category, CategoryMutationInput } from '../../types/database';

interface AdminCategoryModalProps {
  initialCategory?: Category | null;
  defaultDisplayOrder: number;
  readOnly: boolean;
  onClose: () => void;
  onSubmit: (
    input: CategoryMutationInput,
    categoryId?: string
  ) => Promise<{ error: string | null }>;
}

const ICON_OPTIONS = ['Cpu', 'PenTool', 'Film', 'Layers', 'KeyRound'] as const;

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function AdminCategoryModal({
  initialCategory = null,
  defaultDisplayOrder,
  readOnly,
  onClose,
  onSubmit,
}: AdminCategoryModalProps) {
  const { t } = useLanguage();
  const isEditing = Boolean(initialCategory);

  const [nameEn, setNameEn] = useState(initialCategory?.name_en ?? '');
  const [nameAr, setNameAr] = useState(initialCategory?.name_ar ?? '');
  const [slug, setSlug] = useState(initialCategory?.slug ?? '');
  const [descriptionEn, setDescriptionEn] = useState(
    initialCategory?.description_en ?? ''
  );
  const [descriptionAr, setDescriptionAr] = useState(
    initialCategory?.description_ar ?? ''
  );
  const [imageUrl, setImageUrl] = useState(initialCategory?.image_url ?? '');
  const [iconName, setIconName] = useState(initialCategory?.icon_name ?? 'Layers');
  const [displayOrder, setDisplayOrder] = useState(
    String(initialCategory?.display_order ?? defaultDisplayOrder)
  );
  const [isActive, setIsActive] = useState(initialCategory?.is_active ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (readOnly) {
      setError(t.admin.products.readOnlyNotice);
      return;
    }

    if (!nameEn.trim() || !nameAr.trim()) {
      setError('Both English and Arabic category names are required.');
      return;
    }

    const computedSlug = slugify(slug || nameEn);
    if (!computedSlug) {
      setError('Please enter a valid slug.');
      return;
    }

    const parsedOrder = Number(displayOrder);
    if (!Number.isFinite(parsedOrder) || parsedOrder < 0) {
      setError('Display order must be a non-negative integer.');
      return;
    }

    setSaving(true);
    setError(null);

    const res = await onSubmit(
      {
        name_en: nameEn.trim(),
        name_ar: nameAr.trim(),
        slug: computedSlug,
        description_en: descriptionEn.trim(),
        description_ar: descriptionAr.trim() || descriptionEn.trim(),
        image_url: imageUrl.trim(),
        icon_name: iconName,
        display_order: Math.floor(parsedOrder),
        is_active: isActive,
      },
      initialCategory?.id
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
      aria-labelledby="category-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-800 bg-[#101524] p-6 sm:p-7">
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <h2 id="category-modal-title" className="text-lg font-bold text-white">
            {isEditing
              ? t.admin.categories.editModalTitle
              : t.admin.categories.createModalTitle}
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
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
              <label className="block text-xs font-medium text-slate-300">Slug</label>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder={slugify(nameEn) || 'ai-tools'}
                className="h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 font-mono text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  Display Order
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 font-mono text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-300">Icon</label>
                <select
                  value={iconName}
                  onChange={(e) => setIconName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                >
                  {ICON_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-300">
              Image URL (Optional)
            </label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://..."
              className="h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Description (English)
              </label>
              <textarea
                rows={2}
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
                rows={2}
                dir="rtl"
                value={descriptionAr}
                onChange={(e) => setDescriptionAr(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-[#090C15] p-3 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="rounded border-slate-700 bg-[#090C15]"
            />
            <span>Active in Storefront</span>
          </label>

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
              disabled={saving || readOnly}
              className="h-10 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-xs font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50"
            >
              {t.admin.categories.saveCategory}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
