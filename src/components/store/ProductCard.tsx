import { Link } from 'react-router-dom';
import { ArrowUpRight, ShoppingBag } from 'lucide-react';
import { formatCurrency } from '../../config/store';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { deriveStockStatus, type Product } from '../../types/database';
import { ProductImage } from '../common/ProductImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { user } = useAuth();
  const { lang, t } = useLanguage();

  const name = lang === 'ar' ? product.name_ar : product.name_en;
  const description = lang === 'ar' ? product.description_ar : product.description_en;
  const categoryName = product.category
    ? lang === 'ar'
      ? product.category.name_ar
      : product.category.name_en
    : '';

  const stockStatus = deriveStockStatus(product.stock_quantity);
  const isOutOfStock = stockStatus === 'out_of_stock';

  const stockLabel =
    stockStatus === 'out_of_stock'
      ? t.catalog.stockOutOfStock
      : stockStatus === 'limited'
      ? lang === 'ar'
        ? `${t.catalog.stockLimited} (${product.stock_quantity})`
        : `${product.stock_quantity} left`
      : `${t.catalog.stockInStock} (${product.stock_quantity})`;

  const stockColorClass =
    stockStatus === 'in_stock'
      ? 'text-emerald-400'
      : stockStatus === 'limited'
      ? 'text-amber-400'
      : 'text-rose-400';

  const productHref = `/products/${encodeURIComponent(product.id)}`;
  const orderActionHref = user
    ? productHref
    : `/account/login?redirect=${encodeURIComponent(productHref)}`;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-800/80 bg-[#101524] transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-indigo-500/40">
      <Link
        to={productHref}
        className="block focus-visible:outline-2 focus-visible:outline-indigo-400"
      >
        <ProductImage src={product.image_url} alt={name} aspectClass="aspect-[4/3]" />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5">
        {/* Clean Unboxed Metadata Line (Zero-Pill Discipline) */}
        <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex min-w-0 items-center gap-1.5">
            {categoryName && <span className="truncate">{categoryName}</span>}
          </div>
          <span
            className={`shrink-0 font-mono text-[11px] font-medium font-tabular ${stockColorClass}`}
          >
            {stockLabel}
          </span>
        </div>

        {/* Product Title */}
        <h3 className="mt-2.5 text-base font-semibold leading-snug text-white break-words transition-colors group-hover:text-indigo-300">
          <Link to={productHref} className="line-clamp-2">
            {name}
          </Link>
        </h3>

        {/* Short Bilingual Description */}
        {description && (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-400 break-words">
            {description}
          </p>
        )}

        {/* Pricing Baseline */}
        <div className="mt-auto pt-4 sm:pt-5">
          <div className="flex items-baseline justify-between gap-2 border-t border-slate-800/70 pt-3.5 sm:pt-4">
            <span className="font-mono text-lg font-semibold text-white font-tabular">
              {formatCurrency(product.price, product.currency)}
            </span>
            <span className="font-mono text-[11px] text-slate-500 uppercase">
              {product.currency}
            </span>
          </div>

          {/* Card Actions */}
          <div className="mt-3.5 sm:mt-4 flex flex-col min-[360px]:flex-row items-stretch min-[360px]:items-center gap-2 sm:gap-2.5">
            <Link
              to={productHref}
              className="inline-flex min-h-[44px] h-11 sm:h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#151C30] px-3 text-xs font-semibold text-slate-100 whitespace-nowrap transition-colors hover:border-slate-600 hover:bg-[#1B243D]"
            >
              <span>{t.catalog.viewDetails}</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
            </Link>

            {isOutOfStock ? (
              <span className="inline-flex min-h-[44px] h-11 sm:h-10 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/60 px-3.5 text-xs font-medium text-slate-500 whitespace-nowrap cursor-not-allowed">
                {t.catalog.stockOutOfStock}
              </span>
            ) : (
              <Link
                to={orderActionHref}
                className="inline-flex min-h-[44px] h-11 sm:h-10 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-xs font-semibold text-white whitespace-nowrap transition-all hover:from-indigo-500 hover:to-violet-500"
              >
                <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t.catalog.orderNow}</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
