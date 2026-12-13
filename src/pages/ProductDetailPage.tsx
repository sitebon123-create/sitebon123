import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  Minus,
  Plus,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { formatCurrency } from '../config/store';
import { useLanguage } from '../context/LanguageContext';
import { buildTelegramOrderMessage, buildTelegramOrderUrl } from '../lib/telegram';
import {
  getProductById,
  getProductsByCategory,
} from '../services/catalogService';
import { deriveStockStatus, type Product } from '../types/database';
import { ProductImage } from '../components/common/ProductImage';
import { ProductCard } from '../components/store/ProductCard';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { lang, isRtl, t } = useLanguage();

  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [quantity, setQuantity] = useState(1);
  const [showMessagePreview, setShowMessagePreview] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    setQuantity(1);
    setShowMessagePreview(false);

    if (!id) {
      setProduct(null);
      setLoading(false);
      return;
    }

    getProductById(id)
      .then(async (res) => {
        if (!mounted) return;
        if (res.error) {
          setError(res.error);
        }
        setProduct(res.data);

        if (res.data?.category?.slug) {
          const relRes = await getProductsByCategory(res.data.category.slug, {
            page: 1,
            pageSize: 4,
          });
          if (mounted) {
            setRelatedProducts(
              relRes.data.filter((item) => item.id !== res.data?.id).slice(0, 3)
            );
          }
        } else {
          setRelatedProducts([]);
        }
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
  }, [id, t.catalog.errorTitle]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="h-[420px] animate-pulse rounded-2xl bg-[#101524] lg:col-span-7" />
          <div className="h-[460px] animate-pulse rounded-2xl bg-[#101524] lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <h1 className="text-2xl font-bold text-white">
          {error ? t.catalog.errorTitle : t.productDetail.notFoundTitle}
        </h1>
        <p className="mt-3 text-sm text-slate-400">
          {error || t.productDetail.notFoundDescription}
        </p>
        <Link
          to="/products"
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-sm font-semibold text-white"
        >
          <ArrowLeft
            className={`h-4 w-4 ${isRtl ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
          <span>{t.productDetail.backToCatalog}</span>
        </Link>
      </div>
    );
  }

  const productName = lang === 'ar' ? product.name_ar : product.name_en;
  const productDescription =
    lang === 'ar' ? product.description_ar : product.description_en;
  const categoryName = product.category
    ? lang === 'ar'
      ? product.category.name_ar
      : product.category.name_en
    : '';

  const stockStatus = deriveStockStatus(product.stock_quantity);
  const isOutOfStock = stockStatus === 'out_of_stock';
  const maxOrderQty = Math.max(1, Math.min(20, product.stock_quantity || 1));

  const stockLabel =
    stockStatus === 'out_of_stock'
      ? t.catalog.stockOutOfStock
      : stockStatus === 'limited'
      ? lang === 'ar'
        ? `${t.catalog.stockLimited} (${product.stock_quantity})`
        : `${t.catalog.stockLimited} (${product.stock_quantity})`
      : lang === 'ar'
      ? `${t.catalog.stockInStock} (${product.stock_quantity})`
      : `${t.catalog.stockInStock} (${product.stock_quantity})`;

  const stockColorClass =
    stockStatus === 'in_stock'
      ? 'text-emerald-400'
      : stockStatus === 'limited'
      ? 'text-amber-400'
      : 'text-rose-400';

  const safeQuantity = Math.min(quantity, maxOrderQty);
  const totalPrice = product.price * safeQuantity;

  const orderPayload = {
    productName,
    productId: product.id,
    unitPrice: product.price,
    currency: product.currency,
    quantity: safeQuantity,
    language: lang,
  };

  const telegramOrderUrl = buildTelegramOrderUrl(orderPayload);
  const telegramMessagePreview = buildTelegramOrderMessage(orderPayload);

  async function handleCopyMessage() {
    try {
      await navigator.clipboard.writeText(telegramMessagePreview);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Breadcrumb Back Link */}
      <Link
        to="/products"
        className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 transition-colors hover:text-white"
      >
        <ArrowLeft
          className={`h-3.5 w-3.5 ${isRtl ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
        <span>{t.productDetail.backToCatalog}</span>
      </Link>

      {/* Main Contiguous Product Module */}
      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
        {/* Left: Visual + Description + Steps */}
        <div className="space-y-8 lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-slate-800/80 bg-[#101524]">
            <ProductImage
              src={product.image_url}
              alt={productName}
              aspectClass="aspect-[4/3]"
              priority
            />
          </div>

          {/* Product Description */}
          <div className="space-y-4 border-t border-slate-800/80 pt-8">
            <h2 className="text-lg font-semibold text-white">
              {t.productDetail.featuresTitle}
            </h2>
            <p className="text-sm leading-relaxed text-slate-300 whitespace-pre-line">
              {productDescription}
            </p>
          </div>

          {/* Manual Order Process Steps */}
          <div className="space-y-4 border-t border-slate-800/80 pt-8">
            <h2 className="text-lg font-semibold text-white">
              {t.productDetail.howItWorksTitle}
            </h2>
            <ol className="space-y-3">
              {t.productDetail.howItWorksSteps.map((step, index) => (
                <li
                  key={step}
                  className="flex items-start gap-3 text-sm leading-relaxed text-slate-400"
                >
                  <span className="font-mono text-xs font-semibold text-indigo-400 font-tabular pt-0.5">
                    0{index + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Right: Sticky Contiguous Purchase Module */}
        <aside className="lg:sticky lg:top-24 lg:col-span-5">
          <div className="rounded-2xl border border-slate-800/80 bg-[#101524] p-6 sm:p-7 space-y-6">
            {/* Unboxed Metadata Line */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <div className="flex items-center gap-2 min-w-0">
                {categoryName && <span className="truncate">{categoryName}</span>}
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-500 truncate max-w-[140px]">
                  {t.productDetail.productIdLabel}: {product.id}
                </span>
              </div>
              <span className={`font-mono font-semibold font-tabular ${stockColorClass}`}>
                {stockLabel}
              </span>
            </div>

            {/* Product Name */}
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl text-balance">
              {productName}
            </h1>

            {/* Dynamic Price & Currency */}
            <div className="flex items-baseline justify-between gap-3 border-y border-slate-800/80 py-4">
              <span className="font-mono text-3xl font-bold text-white font-tabular">
                {formatCurrency(product.price, product.currency)}
              </span>
              <span className="font-mono text-xs text-slate-400 uppercase">
                {product.currency}
              </span>
            </div>

            {/* Quantity Stepper + Displayed Total */}
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-slate-300">
                  {t.productDetail.quantity}
                </span>
                <div className="inline-flex items-center rounded-lg border border-slate-800 bg-[#0B0F1A]">
                  <button
                    type="button"
                    disabled={isOutOfStock || safeQuantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="inline-flex h-10 w-10 items-center justify-center text-slate-300 transition-colors hover:text-white disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="w-10 text-center font-mono text-sm font-semibold text-white font-tabular">
                    {safeQuantity}
                  </span>
                  <button
                    type="button"
                    disabled={isOutOfStock || safeQuantity >= maxOrderQty}
                    onClick={() => setQuantity((q) => Math.min(maxOrderQty, q + 1))}
                    aria-label="Increase quantity"
                    className="inline-flex h-10 w-10 items-center justify-center text-slate-300 transition-colors hover:text-white disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="text-end">
                <span className="block text-xs text-slate-400">
                  {t.productDetail.totalPrice}
                </span>
                <span className="mt-1 block font-mono text-xl font-bold text-white font-tabular">
                  {formatCurrency(totalPrice, product.currency)}
                </span>
              </div>
            </div>

            {/* Primary Telegram Order CTA */}
            <div className="space-y-3 pt-1">
              {isOutOfStock ? (
                <button
                  type="button"
                  disabled
                  className="inline-flex h-12 w-full items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-sm font-semibold text-slate-500 cursor-not-allowed"
                >
                  {t.productDetail.outOfStockButton}
                </button>
              ) : (
                <a
                  href={telegramOrderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-6 text-sm font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>{t.productDetail.orderViaTelegram}</span>
                </a>
              )}

              <p className="text-xs leading-relaxed text-slate-400">
                {t.productDetail.manualOrderNotice}
              </p>
            </div>

            {/* Collapsible Prepared Message Preview & Copy */}
            {!isOutOfStock && (
              <div className="border-t border-slate-800/80 pt-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowMessagePreview((prev) => !prev)}
                    className="text-xs font-medium text-indigo-400 transition-colors hover:text-indigo-300"
                  >
                    {showMessagePreview
                      ? t.productDetail.hideMessageToggle
                      : t.productDetail.previewMessageToggle}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-white"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        <span className="text-emerald-400">{t.productDetail.copiedMessage}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.productDetail.copyMessage}</span>
                      </>
                    )}
                  </button>
                </div>

                {showMessagePreview && (
                  <pre className="whitespace-pre-wrap rounded-lg border border-slate-800 bg-[#090C15] p-3.5 font-mono text-xs leading-relaxed text-slate-300">
                    {telegramMessagePreview}
                  </pre>
                )}
              </div>
            )}

            {/* Fulfillment Meta */}
            <div className="flex items-center gap-2.5 border-t border-slate-800/80 pt-4 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 shrink-0 text-indigo-400" aria-hidden="true" />
              <span>
                {t.productDetail.fulfillmentLabel}: {t.productDetail.fulfillmentValue}
              </span>
            </div>
          </div>
        </aside>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-20 border-t border-slate-800/80 pt-14">
          <h2 className="text-2xl font-bold tracking-tight text-white">
            {t.productDetail.relatedTitle}
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
