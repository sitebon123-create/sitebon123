import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Cpu,
  Film,
  KeyRound,
  Layers,
  PenTool,
  Search,
  Send,
} from 'lucide-react';
import { STORE_CONFIG } from '../config/store';
import { useLanguage } from '../context/LanguageContext';
import {
  getCategories,
  getFeaturedProducts,
  getProducts,
} from '../services/catalogService';
import type { Category, Product } from '../types/database';
import { ProductImage } from '../components/common/ProductImage';
import { FaqAccordion } from '../components/store/FaqAccordion';
import { ProductCard } from '../components/store/ProductCard';

type ShowcaseTab = 'featured' | 'bestsellers' | 'latest';

function getCategoryIcon(iconName: string) {
  switch (iconName) {
    case 'Cpu':
      return Cpu;
    case 'PenTool':
      return PenTool;
    case 'Film':
      return Film;
    case 'KeyRound':
      return KeyRound;
    case 'Layers':
    default:
      return Layers;
  }
}

export function HomePage() {
  const { lang, isRtl, t } = useLanguage();
  const navigate = useNavigate();

  const [heroSearch, setHeroSearch] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredProductsList, setFeaturedProductsList] = useState<Product[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCollection, setActiveCollection] = useState<ShowcaseTab>('featured');

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);

    Promise.all([
      getCategories(),
      getFeaturedProducts(6),
      getProducts({ sort: 'featured', page: 1, pageSize: 24 }),
    ])
      .then(([catRes, featRes, prodRes]) => {
        if (!mounted) return;
        if (catRes.error || featRes.error || prodRes.error) {
          setError(catRes.error || featRes.error || prodRes.error);
        }
        setCategories(catRes.data);
        setFeaturedProductsList(featRes.data);
        setProducts(prodRes.data);
        setLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setError(t.catalog.errorTitle);
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [t.catalog.errorTitle]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of products) {
      map[p.category_id] = (map[p.category_id] ?? 0) + 1;
    }
    return map;
  }, [products]);

  const featuredProducts = useMemo(
    () =>
      featuredProductsList.length > 0
        ? featuredProductsList
        : products.filter((p) => p.is_featured).slice(0, 6),
    [featuredProductsList, products]
  );

  const bestSellingProducts = useMemo(
    () =>
      [...products]
        .filter((p) => p.is_best_seller)
        .sort((a, b) => b.popularity_score - a.popularity_score)
        .slice(0, 6),
    [products]
  );

  const latestProducts = useMemo(
    () =>
      [...products]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 6),
    [products]
  );

  const displayedShowcaseProducts = useMemo(() => {
    if (activeCollection === 'bestsellers') return bestSellingProducts;
    if (activeCollection === 'latest') return latestProducts;
    return featuredProducts.length > 0 ? featuredProducts : products.slice(0, 6);
  }, [activeCollection, bestSellingProducts, latestProducts, featuredProducts, products]);

  const activeCollectionCopy = useMemo(() => {
    if (activeCollection === 'bestsellers') {
      return {
        title: t.home.bestSellersTitle,
        subtitle: t.home.bestSellersSubtitle,
      };
    }
    if (activeCollection === 'latest') {
      return {
        title: t.home.latestTitle,
        subtitle: t.home.latestSubtitle,
      };
    }
    return {
      title: t.home.featuredTitle,
      subtitle: t.home.featuredSubtitle,
    };
  }, [activeCollection, t.home]);

  function handleHeroSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const q = heroSearch.trim();
    navigate(q ? `/products?search=${encodeURIComponent(q)}` : '/products');
  }

  return (
    <div className="space-y-20 pb-8">
      {/* 1. Split Hero Showcase */}
      <section className="relative overflow-hidden border-b border-slate-800/80 bg-[#0B0F1A]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 start-1/4 h-[420px] w-[520px] rounded-full bg-indigo-600/12 blur-[120px]"
        />
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Hero Copy & Search */}
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-semibold tracking-wider text-indigo-400">
                {t.hero.eyebrow}
              </p>

              <h1 className="mt-4 text-balance text-3xl font-bold leading-[1.12] tracking-tight text-white sm:text-4xl lg:text-[46px]">
                {t.hero.headline}
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300">
                {t.hero.subheadline}
              </p>

              {/* Inline Catalog Search Bar */}
              <form
                onSubmit={handleHeroSearchSubmit}
                className="mt-8 flex flex-col gap-2.5 sm:flex-row"
              >
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-slate-500"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={heroSearch}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    placeholder={t.hero.searchPlaceholder}
                    className="h-12 w-full rounded-lg border border-slate-700/80 bg-[#101524] ps-10 pe-4 text-sm text-white placeholder:text-slate-500 transition-colors focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="h-12 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-6 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-all hover:from-indigo-500 hover:to-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
                >
                  {t.hero.searchButton}
                </button>
              </form>

              {/* Direct Navigation Actions */}
              <div className="mt-5 flex flex-wrap items-center gap-5 text-sm">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-1.5 font-semibold text-indigo-300 transition-colors hover:text-white"
                >
                  <span>{t.hero.primaryCta}</span>
                  <ArrowRight
                    className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </Link>
                <span aria-hidden="true" className="text-slate-700">
                  /
                </span>
                <a
                  href={STORE_CONFIG.telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-slate-300 transition-colors hover:text-white"
                >
                  <Send className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                  <span>{t.hero.secondaryCta}</span>
                </a>
              </div>
            </div>

            {/* Hero Editorial Media */}
            <div className="lg:col-span-6">
              <div className="h-full overflow-hidden rounded-2xl border border-slate-800/80 bg-[#101524]">
                <ProductImage
                  src={STORE_CONFIG.heroImage}
                  alt={t.meta.siteTitle}
                  aspectClass="aspect-[16/10] lg:aspect-auto lg:h-full"
                  priority
                />
              </div>
            </div>
          </div>

          {/* Full-Width 4-Column Verifiable Marketplace Facts Strip */}
          <div className="mt-12 grid grid-cols-2 gap-6 border-t border-slate-800/80 pt-8 lg:grid-cols-4">
            {t.hero.trustItems.map((item) => (
              <div key={item.label} className="space-y-1">
                <p className="text-xs text-slate-500">{item.label}</p>
                <p className="text-sm font-semibold text-slate-100">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Product Categories Grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {t.home.categoriesTitle}
            </h2>
            <p className="max-w-2xl text-sm text-slate-400">
              {t.home.categoriesSubtitle}
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-400 whitespace-nowrap shrink-0 transition-colors hover:text-indigo-300"
          >
            <span>{t.home.viewAllCategories}</span>
            <ArrowRight
              className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {loading
            ? Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-36 animate-pulse rounded-xl border border-slate-800/70 bg-[#101524]"
                />
              ))
            : categories.map((cat) => {
                const Icon = getCategoryIcon(cat.icon_name);
                const count = categoryCounts[cat.id] ?? 0;
                return (
                  <Link
                    key={cat.id}
                    to={`/products?category=${encodeURIComponent(cat.slug)}`}
                    className="group flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#101524] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-500/40"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <Icon
                        className="h-5 w-5 text-indigo-400 transition-colors group-hover:text-indigo-300"
                        aria-hidden="true"
                      />
                      <span className="font-mono text-xs text-slate-500 font-tabular">
                        {count} {t.home.itemsCount}
                      </span>
                    </div>
                    <div className="mt-5 space-y-1.5">
                      <h3 className="text-sm font-semibold text-white transition-colors group-hover:text-indigo-300">
                        {lang === 'ar' ? cat.name_ar : cat.name_en}
                      </h3>
                      <p className="line-clamp-2 text-xs leading-relaxed text-slate-400">
                        {lang === 'ar' ? cat.description_ar : cat.description_en}
                      </p>
                    </div>
                  </Link>
                );
              })}
        </div>
      </section>

      {/* 3. Curated Collections: Featured / Best-Selling / Latest */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {activeCollectionCopy.title}
            </h2>
            <p className="max-w-2xl text-sm text-slate-400">
              {activeCollectionCopy.subtitle}
            </p>
          </div>

          {/* Segmented Collection Selector */}
          <div
            role="tablist"
            aria-label="Product collections"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#101524] p-1 self-start lg:self-auto"
          >
            {(
              [
                { id: 'featured', label: t.home.featuredTitle },
                { id: 'bestsellers', label: t.home.bestSellersTitle },
                { id: 'latest', label: t.home.latestTitle },
              ] as { id: ShowcaseTab; label: string }[]
            ).map((tab) => {
              const isActive = activeCollection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCollection(tab.id)}
                  className={`h-9 rounded-md px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="mt-8 rounded-xl border border-rose-500/30 bg-rose-950/20 p-6 text-sm text-rose-200">
            {error}
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-[370px] animate-pulse rounded-xl border border-slate-800/70 bg-[#101524]"
                />
              ))
            : displayedShowcaseProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
        </div>

        <div className="mt-10 flex justify-center">
          <Link
            to="/products"
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-slate-700/80 bg-[#101524] px-6 text-sm font-semibold text-white transition-colors hover:border-indigo-500/50 hover:bg-[#151C30]"
          >
            <span>{t.home.viewAllProducts}</span>
            <ArrowRight
              className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </Link>
        </div>
      </section>

      {/* 4. Why Choose BuraqFlow */}
      <section className="border-y border-slate-800/80 bg-[#0C101C]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {t.home.whyTitle}
            </h2>
            <p className="text-sm leading-relaxed text-slate-400">
              {t.home.whySubtitle}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {t.home.whyCards.map((card, index) => (
              <div
                key={card.title}
                className="space-y-3 border-t border-slate-800 pt-6"
              >
                <span className="font-mono text-xs font-medium text-indigo-400 font-tabular">
                  0{index + 1}.
                </span>
                <h3 className="text-base font-semibold text-white">{card.title}</h3>
                <p className="text-sm leading-relaxed text-slate-400">
                  {card.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. FAQ & Direct Telegram CTA */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {t.home.faqTitle}
              </h2>
              <p className="text-sm leading-relaxed text-slate-400">
                {t.home.faqSubtitle}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-[#101524] p-6 space-y-4">
              <h3 className="text-base font-semibold text-white">
                {t.home.ctaBannerTitle}
              </h3>
              <p className="text-sm leading-relaxed text-slate-400">
                {t.home.ctaBannerSubtitle}
              </p>
              <a
                href={STORE_CONFIG.telegramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-sm font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{t.home.ctaBannerButton}</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-7">
            <FaqAccordion items={t.home.faqs} />
          </div>
        </div>
      </section>
    </div>
  );
}
