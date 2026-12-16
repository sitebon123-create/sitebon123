import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Cpu,
  CreditCard,
  Film,
  Gift,
  KeyRound,
  Layers,
  Megaphone,
  PackagePlus,
  PenTool,
  Search,
  Send,
} from 'lucide-react';
import { STORE_CONFIG } from '../config/store';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getCategories, getProducts } from '../services/catalogService';
import type { Category, Product } from '../types/database';
import { ProductImage } from '../components/common/ProductImage';
import { FaqAccordion } from '../components/store/FaqAccordion';
import { ProductCard } from '../components/store/ProductCard';

type ShowcaseTab = 'featured' | 'in_stock' | 'latest';

function getCategoryIconBySlug(slug: string) {
  const lower = slug.toLowerCase();
  if (lower.includes('ai')) return Cpu;
  if (lower.includes('design') || lower.includes('graphic')) return PenTool;
  if (lower.includes('video') || lower.includes('edit')) return Film;
  if (lower.includes('other') || lower.includes('key') || lower.includes('vault')) {
    return KeyRound;
  }
  return Layers;
}

export function HomePage() {
  const { user } = useAuth();
  const { lang, isRtl, t } = useLanguage();
  const navigate = useNavigate();

  const [heroSearch, setHeroSearch] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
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
      getProducts({ sort: 'order', page: 1, pageSize: 24 }),
    ])
      .then(([catRes, prodRes]) => {
        if (!mounted) return;
        if (catRes.error || prodRes.error) {
          setError(catRes.error || prodRes.error);
        }
        setCategories(catRes.data);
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

  const orderedProducts = useMemo(() => products.slice(0, 6), [products]);

  const availableNowProducts = useMemo(
    () =>
      [...products]
        .filter((p) => p.stock_quantity > 0)
        .sort((a, b) => b.stock_quantity - a.stock_quantity)
        .slice(0, 6),
    [products]
  );

  const latestProducts = useMemo(
    () =>
      [...products]
        .sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        )
        .slice(0, 6),
    [products]
  );

  const displayedShowcaseProducts = useMemo(() => {
    if (activeCollection === 'in_stock') return availableNowProducts;
    if (activeCollection === 'latest') return latestProducts;
    return orderedProducts;
  }, [activeCollection, availableNowProducts, latestProducts, orderedProducts]);

  const activeCollectionCopy = useMemo(() => {
    if (activeCollection === 'in_stock') {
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
    <div className="pb-8">
      {!user && (
        <section
          aria-labelledby="welcome-gift-cta-title"
          className="border-b border-slate-800/70 bg-[#090C15]"
        >
          <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
            <div className="relative overflow-hidden rounded-2xl border border-indigo-400/40 bg-gradient-to-r from-indigo-950/95 via-[#181E42] to-violet-950/90 p-5 sm:p-7 lg:p-8 shadow-[0_14px_45px_-16px_rgba(99,102,241,0.55)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 start-10 h-44 w-64 rounded-full bg-indigo-500/20 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-20 end-10 h-44 w-64 rounded-full bg-violet-500/20 blur-3xl"
              />

              <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
                <div className="flex min-w-0 items-start gap-4 sm:gap-5">
                  <div className="hidden sm:inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-indigo-400/35 bg-gradient-to-br from-indigo-500/25 to-violet-500/25 text-indigo-200">
                    <Gift className="h-7 w-7" aria-hidden="true" />
                  </div>

                  <div className="min-w-0 space-y-2">
                    <div className="inline-flex items-center rounded-lg border border-indigo-300/35 bg-indigo-500/20 px-3 py-1 text-xs font-bold tracking-wide text-indigo-100">
                      <span>{t.home.welcomeGiftCta.badge}</span>
                    </div>

                    <h2
                      id="welcome-gift-cta-title"
                      className="text-xl font-extrabold leading-tight tracking-tight text-white sm:text-2xl lg:text-3xl"
                    >
                      {t.home.welcomeGiftCta.title}
                    </h2>

                    <p className="max-w-2xl text-sm leading-relaxed text-slate-200/90 sm:text-base">
                      {t.home.welcomeGiftCta.description}
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  <Link
                    to="/account/register?redirect=%2Faccount%2Fgifts"
                    className="inline-flex min-h-[48px] h-12 w-full sm:w-auto items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-indigo-500 via-indigo-500 to-violet-500 px-7 sm:px-9 text-sm sm:text-base font-bold text-white shadow-[0_10px_28px_-8px_rgba(99,102,241,0.75)] transition-all duration-200 hover:-translate-y-0.5 hover:from-indigo-400 hover:to-violet-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300 whitespace-nowrap"
                  >
                    <Gift className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>{t.home.welcomeGiftCta.button}</span>
                    <ArrowRight
                      className={`h-4 w-4 shrink-0 ${isRtl ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="space-y-12 sm:space-y-16 lg:space-y-20">
        {/* 1. Split Hero Showcase */}
        <section className="relative overflow-hidden border-b border-slate-800/80 bg-[#0B0F1A]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 start-1/4 h-[420px] w-[520px] rounded-full bg-indigo-600/12 blur-[120px]"
        />
        <div className="mx-auto max-w-7xl px-4 py-10 sm:py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-stretch gap-8 sm:gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Hero Copy & Search */}
            <div className="flex min-w-0 flex-col justify-center lg:col-span-6">
              <p className="text-xs font-semibold tracking-wider text-indigo-400">
                {t.hero.eyebrow}
              </p>

              <h1 className="mt-3 sm:mt-4 text-balance text-[26px] font-bold leading-[1.16] tracking-tight text-white sm:text-4xl lg:text-[46px]">
                {t.hero.headline}
              </h1>

              <p className="mt-4 sm:mt-5 max-w-xl text-sm sm:text-base leading-relaxed text-slate-300">
                {t.hero.subheadline}
              </p>

              {/* Inline Catalog Search Bar */}
              <form
                onSubmit={handleHeroSearchSubmit}
                className="mt-6 sm:mt-8 flex flex-col gap-2.5 sm:flex-row"
              >
                <div className="relative flex-1 min-w-0">
                  <Search
                    className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-slate-500"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={heroSearch}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    placeholder={t.hero.searchPlaceholder}
                    className="h-12 w-full rounded-lg border border-slate-700/80 bg-[#101524] ps-10 pe-4 text-base sm:text-sm text-white placeholder:text-slate-500 transition-colors focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="h-12 w-full sm:w-auto rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-6 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-all hover:from-indigo-500 hover:to-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
                >
                  {t.hero.searchButton}
                </button>
              </form>

              {/* Direct Navigation Actions */}
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2.5 text-sm">
                <Link
                  to="/products"
                  className="inline-flex min-h-[36px] items-center gap-1.5 font-semibold text-indigo-300 transition-colors hover:text-white"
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
                  className="inline-flex min-h-[36px] items-center gap-1.5 font-medium text-slate-300 transition-colors hover:text-white"
                >
                  <Send className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                  <span>{t.hero.secondaryCta}</span>
                </a>
              </div>
            </div>

            {/* Hero Editorial Media */}
            <div className="min-w-0 lg:col-span-6">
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
          <div className="mt-10 sm:mt-12 grid grid-cols-2 gap-4 sm:gap-6 border-t border-slate-800/80 pt-6 sm:pt-8 lg:grid-cols-4">
            {t.hero.trustItems.map((item) => (
              <div key={item.label} className="min-w-0 space-y-1">
                <p className="text-xs text-slate-500">{item.label}</p>
                <p className="text-sm font-semibold text-slate-100 break-words">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Beta Store Announcement Banner */}
      <section aria-labelledby="beta-announcement-title" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-[#101524] via-[#12192E] to-[#0D1220] p-5 sm:p-8 space-y-5 sm:space-y-6">
          {/* Header & Intro */}
          <div className="space-y-2.5 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-lg border border-indigo-500/30 bg-indigo-600/15 px-3 py-1 text-xs font-semibold text-indigo-300">
              <Megaphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.home.betaAnnouncement.badge}</span>
            </div>

            <h2
              id="beta-announcement-title"
              className="text-lg font-bold tracking-tight text-white sm:text-2xl"
            >
              {t.home.betaAnnouncement.title}
            </h2>

            <p className="text-sm leading-relaxed text-slate-300">
              {t.home.betaAnnouncement.intro}
            </p>
          </div>

          {/* 3 Informational Pillars */}
          <div className="grid grid-cols-1 gap-3.5 sm:gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-slate-800/80 bg-[#0B0F1A]/80 p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-indigo-500/25 bg-indigo-600/15 text-indigo-400">
                  <CreditCard className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-semibold text-white">
                  {t.home.betaAnnouncement.paymentTitle}
                </h3>
              </div>
              <p className="text-xs leading-relaxed text-slate-400">
                {t.home.betaAnnouncement.paymentDescription}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-[#0B0F1A]/80 p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-500/25 bg-sky-500/10 text-sky-400">
                  <PackagePlus className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-semibold text-white">
                  {t.home.betaAnnouncement.productsTitle}
                </h3>
              </div>
              <p className="text-xs leading-relaxed text-slate-400">
                {t.home.betaAnnouncement.productsDescription}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-[#0B0F1A]/80 p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-violet-500/25 bg-violet-600/15 text-violet-300">
                  <Gift className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-semibold text-white">
                  {t.home.betaAnnouncement.giftsTitle}
                </h3>
              </div>
              <p className="text-xs leading-relaxed text-slate-400">
                {t.home.betaAnnouncement.giftsDescription}
              </p>
            </div>
          </div>

          {/* Bottom Action Buttons */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 border-t border-slate-800/80 pt-5">
            <Link
              to={user ? '/account/gifts' : '/account/register'}
              className="inline-flex min-h-[44px] h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-sm font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
            >
              <Gift className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.home.betaAnnouncement.primaryCta}</span>
            </Link>

            <a
              href={STORE_CONFIG.telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-slate-700/80 bg-[#0B0F1A] px-5 text-sm font-semibold text-slate-100 transition-colors hover:border-indigo-500/50 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
            >
              <Send className="h-4 w-4 shrink-0 text-indigo-400" aria-hidden="true" />
              <span>{t.home.betaAnnouncement.telegramCta}</span>
            </a>
          </div>
        </div>
      </section>

      {/* 3. Product Categories Grid */}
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
                  className="h-32 animate-pulse rounded-xl border border-slate-800/70 bg-[#101524]"
                />
              ))
            : categories.map((cat) => {
                const Icon = getCategoryIconBySlug(cat.slug);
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
                    <div className="mt-5 space-y-1">
                      <h3 className="text-sm font-semibold text-white transition-colors group-hover:text-indigo-300">
                        {lang === 'ar' ? cat.name_ar : cat.name_en}
                      </h3>
                      <p className="font-mono text-[11px] text-slate-500 truncate">
                        /{cat.slug}
                      </p>
                    </div>
                  </Link>
                );
              })}
        </div>
      </section>

      {/* 3. Curated Collections */}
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

          <div className="max-w-full overflow-x-auto self-start lg:self-auto pb-1">
            <div
              role="tablist"
              aria-label="Product collections"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-[#101524] p-1"
            >
              {(
                [
                  { id: 'featured', label: t.home.featuredTitle },
                  { id: 'in_stock', label: t.home.bestSellersTitle },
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
                    className={`min-h-[38px] h-9 rounded-md px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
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
        <div className="mx-auto max-w-7xl px-4 py-12 sm:py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {t.home.whyTitle}
            </h2>
            <p className="text-sm leading-relaxed text-slate-400">
              {t.home.whySubtitle}
            </p>
          </div>

          <div className="mt-8 sm:mt-10 grid grid-cols-1 gap-6 sm:gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {t.home.whyCards.map((card, index) => (
              <div
                key={card.title}
                className="space-y-3 border-t border-slate-800 pt-5 sm:pt-6"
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
        <div className="grid grid-cols-1 gap-8 sm:gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div className="space-y-2">
              <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {t.home.faqTitle}
              </h2>
              <p className="text-sm leading-relaxed text-slate-400">
                {t.home.faqSubtitle}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800/80 bg-[#101524] p-5 sm:p-6 space-y-4">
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
                className="inline-flex min-h-[44px] h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-sm font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500"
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
    </div>
  );
}
