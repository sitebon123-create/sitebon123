import { Link } from 'react-router-dom';
import { ArrowUpRight, Send } from 'lucide-react';
import { formatCurrency } from '../../config/store';
import { useLanguage } from '../../context/LanguageContext';
import { buildTelegramOrderUrl } from '../../lib/telegram';
import type { Product } from '../../types/database';
import { ProductImage } from '../common/ProductImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { lang, t } = useLanguage();

  const name = lang === 'ar' ? product.name_ar : product.name_en;
  const categoryName = product.category
    ? lang === 'ar'
      ? product.category.name_ar
      : product.category.name_en
    : '';
  const primaryDuration =
    product.duration_options?.[0]
      ? lang === 'ar'
        ? product.duration_options[0].label_ar
        : product.duration_options[0].label_en
      : product.duration;

  const isOutOfStock = product.stock_status === 'out_of_stock';
  const stockLabel =
    product.stock_status === 'in_stock'
      ? t.catalog.stockInStock
      : product.stock_status === 'limited'
      ? t.catalog.stockLimited
      : t.catalog.stockOutOfStock;

  const stockColorClass =
    product.stock_status === 'in_stock'
      ? 'text-emerald-400'
      : product.stock_status === 'limited'
      ? 'text-amber-400'
      : 'text-rose-400';

  const savingsPercent =
    product.compare_at_price && product.compare_at_price > product.price
      ? Math.round(((product.compare_at_price - product.price) / product.compare_at_price) * 100)
      : null;

  const telegramOrderUrl = buildTelegramOrderUrl({
    productName: name,
    productId: product.sku || product.id,
    duration: primaryDuration,
    unitPrice: product.price,
    quantity: 1,
    language: lang,
  });

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-800/80 bg-[#101524] transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-indigo-500/40">
      <Link
        to={`/products/${encodeURIComponent(product.slug)}`}
        className="block focus-visible:outline-2 focus-visible:outline-indigo-400"
      >
        <ProductImage src={product.image_url} alt={name} aspectClass="aspect-[4/3]" />
      </Link>

      <div className="flex flex-1 flex-col p-5">
        {/* Clean Unboxed Metadata Line (Zero-Pill Discipline) */}
        <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-1.5 truncate">
            {categoryName && <span className="truncate">{categoryName}</span>}
            {categoryName && primaryDuration && <span aria-hidden="true">·</span>}
            {primaryDuration && <span className="shrink-0">{primaryDuration}</span>}
            {product.is_featured && (
              <>
                <span aria-hidden="true">·</span>
                <span className="shrink-0 font-medium text-indigo-300">
                  {t.catalog.featuredLabel}
                </span>
              </>
            )}
          </div>
          <span className={`shrink-0 font-medium ${stockColorClass}`}>{stockLabel}</span>
        </div>

        {/* Product Title */}
        <h3 className="mt-2.5 text-base font-semibold leading-snug text-white transition-colors group-hover:text-indigo-300">
          <Link to={`/products/${encodeURIComponent(product.slug)}`} className="line-clamp-2">
            {name}
          </Link>
        </h3>

        {/* Pricing Baseline */}
        <div className="mt-auto pt-5">
          <div className="flex items-baseline justify-between gap-2 border-t border-slate-800/70 pt-4">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-lg font-semibold text-white font-tabular">
                {formatCurrency(product.price)}
              </span>
              {product.compare_at_price && product.compare_at_price > product.price && (
                <span className="font-mono text-xs text-slate-500 line-through font-tabular">
                  {formatCurrency(product.compare_at_price)}
                </span>
              )}
            </div>
            {savingsPercent !== null && savingsPercent >= 10 && (
              <span className="font-mono text-xs font-medium text-indigo-300 font-tabular">
                {t.catalog.savePercent} {savingsPercent}%
              </span>
            )}
          </div>

          {/* Card Actions */}
          <div className="mt-4 flex items-center gap-2.5">
            <Link
              to={`/products/${encodeURIComponent(product.slug)}`}
              className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#151C30] px-3 text-xs font-semibold text-slate-100 whitespace-nowrap transition-colors hover:border-slate-600 hover:bg-[#1B243D]"
            >
              <span>{t.catalog.viewDetails}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            </Link>

            {isOutOfStock ? (
              <span className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/60 px-3.5 text-xs font-medium text-slate-500 whitespace-nowrap cursor-not-allowed">
                {t.catalog.stockOutOfStock}
              </span>
            ) : (
              <a
                href={telegramOrderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-xs font-semibold text-white whitespace-nowrap transition-all hover:from-indigo-500 hover:to-violet-500"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.catalog.orderNow}</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
