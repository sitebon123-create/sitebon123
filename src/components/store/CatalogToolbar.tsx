import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { Category, ProductSortOption } from '../../types/database';

interface CatalogToolbarProps {
  categories: Category[];
  selectedCategory: string;
  onCategoryChange: (slug: string) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  sortBy: ProductSortOption;
  onSortChange: (value: ProductSortOption) => void;
  resultCount: number;
}

export function CatalogToolbar({
  categories,
  selectedCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  resultCount,
}: CatalogToolbarProps) {
  const { lang, t } = useLanguage();

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Search + Sort Row */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 min-w-0 lg:max-w-xl">
          <Search
            className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t.catalog.searchPlaceholder}
            className="h-11 w-full rounded-lg border border-slate-800 bg-[#101524] ps-10 pe-10 text-base sm:text-sm text-white placeholder:text-slate-500 transition-colors focus:border-indigo-500 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label={t.catalog.resetFilters}
              className="absolute top-1/2 end-2 -translate-y-1/2 rounded p-1.5 text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 sm:justify-end">
          <span className="font-mono text-xs text-slate-400 font-tabular whitespace-nowrap">
            {resultCount} {t.catalog.resultsCount}
          </span>

          <div className="flex min-w-0 flex-1 sm:flex-initial items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
            <label htmlFor="catalog-sort" className="sr-only">
              {t.catalog.sortLabel}
            </label>
            <select
              id="catalog-sort"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as ProductSortOption)}
              className="h-11 w-full sm:w-auto rounded-lg border border-slate-800 bg-[#101524] px-3.5 text-base sm:text-xs font-medium text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              <option value="order">{t.catalog.sortFeatured}</option>
              <option value="price_asc">{t.catalog.sortPriceAsc}</option>
              <option value="price_desc">{t.catalog.sortPriceDesc}</option>
              <option value="latest">{t.catalog.sortLatest}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Interactive Category Filter Buttons */}
      <div
        role="tablist"
        aria-label={t.home.categoriesTitle}
        className="flex max-w-full items-center gap-1.5 overflow-x-auto pb-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategory === 'all'}
          onClick={() => onCategoryChange('all')}
          className={`min-h-[44px] h-11 sm:h-10 rounded-lg px-4 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
            selectedCategory === 'all'
              ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white'
              : 'border border-slate-800 bg-[#101524] text-slate-300 hover:border-slate-700 hover:text-white'
          }`}
        >
          {t.catalog.allCategories}
        </button>
        {categories.map((cat) => {
          const active = selectedCategory === cat.slug;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onCategoryChange(cat.slug)}
              className={`min-h-[44px] h-11 sm:h-10 rounded-lg px-4 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white'
                  : 'border border-slate-800 bg-[#101524] text-slate-300 hover:border-slate-700 hover:text-white'
              }`}
            >
              {lang === 'ar' ? cat.name_ar : cat.name_en}
            </button>
          );
        })}
      </div>
    </div>
  );
}
