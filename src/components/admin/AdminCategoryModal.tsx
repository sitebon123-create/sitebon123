import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { Category, CategoryUpdateInput } from '../../types/database';

interface AdminCategoryModalProps {
  category: Category;
  readOnly: boolean;
  onClose: () => void;
  onSubmit: (
    categoryId: string,
    input: CategoryUpdateInput
  ) => Promise<{ error: string | null }>;
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function AdminCategoryModal({
  category,
  readOnly,
  onClose,
  onSubmit,
}: AdminCategoryModalProps) {
  const { t } = useLanguage();

  const [nameEn, setNameEn] = useState(category.name_en);
  const [nameAr, setNameAr] = useState(category.name_ar);
  const [slug, setSlug] = useState(category.slug);
  const [sortOrder, setSortOrder] = useState(String(category.sort_order));
  const [isActive, setIsActive] = useState(category.is_active);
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

    const parsedOrder = Number(sortOrder);
    if (!Number.isInteger(parsedOrder)) {
      setError('Sort order must be an integer.');
      return;
    }

    setSaving(true);
    setError(null);

    const res = await onSubmit(category.id, {
      name_en: nameEn.trim(),
      name_ar: nameAr.trim(),
      slug: computedSlug,
      sort_order: parsedOrder,
      is_active: isActive,
    });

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2.5 sm:p-4 backdrop-blur-sm"
    >
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-2xl border border-slate-800 bg-[#101524] p-4 sm:p-7">
        <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <h2 id="category-modal-title" className="text-lg font-bold text-white min-w-0 break-words">
            {t.admin.categories.editModalTitle}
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
              <label className="block text-xs font-medium text-slate-300">Slug</label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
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

          <label className="inline-flex min-h-[36px] items-center gap-2.5 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 shrink-0 rounded border-slate-700 bg-[#090C15]"
            />
            <span>Active in Storefront (is_active)</span>
          </label>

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
              disabled={saving || readOnly}
              className="min-h-[44px] h-11 sm:h-10 w-full sm:w-auto rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-xs font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50"
            >
              {t.admin.categories.saveCategory}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
