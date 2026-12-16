import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  getCategories,
  getProducts,
  getProductsByCategory,
  searchProducts,
} from '../services/catalogService';
import type { Category, Product, ProductSortOption } from '../types/database';
import { CatalogToolbar } from '../components/store/CatalogToolbar';
import { ProductCard } from '../components/store/ProductCard';

const PAGE_SIZE = 6;

export function ProductsPage() {
  const { isRtl, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCategory = searchParams.get('category') || 'all';
  const initialSearch = searchParams.get('search') || '';
  const initialSort = (searchParams.get('sort') as ProductSortOption) || 'order';
  const initialPage = Math.max(1, Number(searchParams.get('page')) || 1);

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch);
  const [sortBy, setSortBy] = useState<ProductSortOption>(initialSort);
  const [page, setPage] = useState<number>(initialPage);

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'all');
    setSearchQuery(searchParams.get('search') || '');
    const nextSort = searchParams.get('sort') as ProductSortOption | null;
    if (nextSort) setSortBy(nextSort);
    const nextPage = Math.max(1, Number(searchParams.get('page')) || 1);
    setPage(nextPage);
  }, [searchParams]);

  const syncUrlParams = useCallback(
    (category: string, search: string, sort: ProductSortOption, nextPage: number) => {
      const next = new URLSearchParams();
      if (category && category !== 'all') next.set('category', category);
      if (search.trim()) next.set('search', search.trim());
      if (sort !== 'order') next.set('sort', sort);
      if (nextPage > 1) next.set('page', String(nextPage));
      setSearchParams(next, { replace: true });
    },
    [setSearchParams]
  );

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const trimmedSearch = searchQuery.trim();
      const productRequest = trimmedSearch
        ? searchProducts(trimmedSearch, {
            categorySlug: selectedCategory !== 'all' ? selectedCategory : undefined,
            sort: sortBy,
            page,
            pageSize: PAGE_SIZE,
          })
        : selectedCategory !== 'all'
        ? getProductsByCategory(selectedCategory, {
            sort: sortBy,
            page,
            pageSize: PAGE_SIZE,
          })
        : getProducts({
            sort: sortBy,
            page,
            pageSize: PAGE_SIZE,
          });

      const [catRes, prodRes] = await Promise.all([getCategories(), productRequest]);

      if (catRes.error || prodRes.error) {
        setError(catRes.error || prodRes.error);
      }
      setCategories(catRes.data);
      setProducts(prodRes.data);
      setTotalCount(prodRes.totalCount);
      setTotalPages(prodRes.totalPages);
    } catch {
      setError(t.catalog.errorTitle);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, searchQuery, sortBy, page, t.catalog.errorTitle]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  function handleCategoryChange(slug: string) {
    setSelectedCategory(slug);
    setPage(1);
    syncUrlParams(slug, searchQuery, sortBy, 1);
  }

  function handleSearchChange(value: string) {
    setSearchQuery(value);
    setPage(1);
    syncUrlParams(selectedCategory, value, sortBy, 1);
  }

  function handleSortChange(value: ProductSortOption) {
    setSortBy(value);
    setPage(1);
    syncUrlParams(selectedCategory, searchQuery, value, 1);
  }

  function handlePageChange(nextPage: number) {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    setPage(clamped);
    syncUrlParams(selectedCategory, searchQuery, sortBy, clamped);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleReset() {
    setSelectedCategory('all');
    setSearchQuery('');
    setSortBy('order');
    setPage(1);
    setSearchParams({}, { replace: true });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="border-b border-slate-800/80 pb-6 sm:pb-8">
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-4xl">
          {t.catalog.pageTitle}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
          {t.catalog.pageSubtitle}
        </p>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="mt-8">
        <CatalogToolbar
          categories={categories}
          selectedCategory={selectedCategory}
          onCategoryChange={handleCategoryChange}
          searchQuery={searchQuery}
          onSearchChange={handleSearchChange}
          sortBy={sortBy}
          onSortChange={handleSortChange}
          resultCount={totalCount}
        />
      </div>

      {/* Error State */}
      {error && (
        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-xl border border-rose-500/30 bg-rose-950/20 p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-white">{t.catalog.errorTitle}</h2>
              <p className="mt-1 text-xs text-rose-200/80">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadCatalog}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-rose-500/40 px-4 text-xs font-semibold text-white transition-colors hover:bg-rose-500/20"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.catalog.retry}</span>
          </button>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading ? (
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: PAGE_SIZE }).map((_, i) => (
            <div
              key={i}
              className="h-[370px] animate-pulse rounded-xl border border-slate-800/70 bg-[#101524]"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        /* Empty State */
        <div className="mt-12 rounded-xl border border-slate-800/80 bg-[#101524] px-6 py-16 text-center">
          <h2 className="text-lg font-semibold text-white">{t.catalog.emptyTitle}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
            {t.catalog.emptyDescription}
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-6 inline-flex h-10 items-center rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-xs font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500"
          >
            {t.catalog.resetFilters}
          </button>
        </div>
      ) : (
        <>
          {/* Product Grid */}
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <nav
              aria-label="Pagination"
              className="mt-10 sm:mt-12 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-800/80 pt-6"
            >
              <span className="font-mono text-xs text-slate-400 font-tabular">
                {t.catalog.pageOf} {page} / {totalPages}
              </span>

              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => handlePageChange(page - 1)}
                  className="inline-flex min-h-[44px] h-11 sm:h-10 items-center gap-1.5 rounded-lg border border-slate-800 bg-[#101524] px-3 sm:px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-700 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft
                    className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{t.catalog.previousPage}</span>
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                  const active = pageNum === page;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => handlePageChange(pageNum)}
                      className={`inline-flex min-h-[44px] h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-lg font-mono text-xs font-semibold font-tabular transition-colors ${
                        active
                          ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white'
                          : 'border border-slate-800 bg-[#101524] text-slate-300 hover:border-slate-700 hover:text-white'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => handlePageChange(page + 1)}
                  className="inline-flex min-h-[44px] h-11 sm:h-10 items-center gap-1.5 rounded-lg border border-slate-800 bg-[#101524] px-3 sm:px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-700 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <span>{t.catalog.nextPage}</span>
                  <ChevronRight
                    className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
