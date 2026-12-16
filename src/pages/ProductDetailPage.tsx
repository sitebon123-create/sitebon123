import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Minus,
  Package,
  Plus,
  Send,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { formatCurrency } from '../config/store';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { buildTelegramOrderMessage, buildTelegramOrderUrl } from '../lib/telegram';
import {
  getProductById,
  getProductsByCategory,
} from '../services/catalogService';
import { createCustomerOrder } from '../services/customerService';
import {
  deriveStockStatus,
  type CreateOrderRpcResult,
  type Product,
} from '../types/database';
import { OrderStatusLabel } from '../components/common/OrderStatusLabel';
import { ProductImage } from '../components/common/ProductImage';
import { ProductCard } from '../components/store/ProductCard';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { lang, isRtl, t } = useLanguage();

  const initialQtyParam = Number(searchParams.get('qty') ?? '1');
  const parsedInitialQty =
    Number.isInteger(initialQtyParam) && initialQtyParam >= 1 ? initialQtyParam : 1;

  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [quantity, setQuantity] = useState(parsedInitialQty);
  const [customerNote, setCustomerNote] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<CreateOrderRpcResult | null>(null);

  const [showMessagePreview, setShowMessagePreview] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    setQuantity(parsedInitialQty);
    setCustomerNote('');
    setOrderError(null);
    setConfirmedOrder(null);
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
  }, [id, parsedInitialQty, t.catalog.errorTitle]);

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
      ? `${t.catalog.stockLimited} (${product.stock_quantity})`
      : `${t.catalog.stockInStock} (${product.stock_quantity})`;

  const stockColorClass =
    stockStatus === 'in_stock'
      ? 'text-emerald-400'
      : stockStatus === 'limited'
      ? 'text-amber-400'
      : 'text-rose-400';

  const safeQuantity = Math.min(quantity, maxOrderQty);
  const displayedEstimateTotal = product.price * safeQuantity;

  const returnToProductPath = `/products/${encodeURIComponent(product.id)}?qty=${safeQuantity}`;
  const loginRedirectUrl = `/account/login?redirect=${encodeURIComponent(returnToProductPath)}`;
  const registerRedirectUrl = `/account/register?redirect=${encodeURIComponent(returnToProductPath)}`;

  const orderPayload = {
    productName,
    productId: product.id,
    unitPrice: product.price,
    currency: confirmedOrder?.currency || product.currency,
    quantity: safeQuantity,
    language: lang,
    orderNumber: confirmedOrder?.orderNumber,
    serverTotalAmount: confirmedOrder?.totalAmount,
  };

  const telegramOrderUrl = buildTelegramOrderUrl(orderPayload);
  const telegramMessagePreview = buildTelegramOrderMessage(orderPayload);

  async function handleOrderAction() {
    if (!product || isOutOfStock || submittingOrder) return;

    if (!user) {
      navigate(loginRedirectUrl);
      return;
    }

    setSubmittingOrder(true);
    setOrderError(null);

    // Exclusively call secure RPC passing ONLY product_id and quantity
    const res = await createCustomerOrder(
      [{ product_id: product.id, quantity: safeQuantity }],
      customerNote
    );

    setSubmittingOrder(false);

    if (res.error || !res.data) {
      setOrderError(res.error || 'Unable to submit order. Please try again.');
      return;
    }

    setConfirmedOrder(res.data);
  }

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
    <div className="mx-auto max-w-7xl px-4 py-7 sm:py-10 sm:px-6 lg:px-8">
      {/* Breadcrumb Back Link */}
      <Link
        to="/products"
        className="inline-flex min-h-[36px] items-center gap-2 text-xs font-medium text-slate-400 transition-colors hover:text-white"
      >
        <ArrowLeft
          className={`h-3.5 w-3.5 ${isRtl ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
        <span>{t.productDetail.backToCatalog}</span>
      </Link>

      {/* Main Contiguous Product Module: Mobile puts Image -> Purchase Card (Name/Desc/Price/Qty/Total/CTA) -> Steps */}
      <div className="mt-5 sm:mt-6 grid grid-cols-1 gap-7 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:items-start lg:gap-10">
        {/* 1. Product Image */}
        <div className="min-w-0 lg:col-span-7 lg:col-start-1 lg:row-start-1">
          <div className="overflow-hidden rounded-2xl border border-slate-800/80 bg-[#101524]">
            <ProductImage
              src={product.image_url}
              alt={productName}
              aspectClass="aspect-[4/3]"
              priority
            />
          </div>
        </div>

        {/* 2. Purchase Module (Mobile 2nd: Name, Description, Price, Qty, Total, Order CTA; Desktop Right Sticky) */}
        <aside className="min-w-0 lg:sticky lg:top-24 lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:row-span-2">
          <div className="rounded-2xl border border-slate-800/80 bg-[#101524] p-5 sm:p-7 space-y-5 sm:space-y-6">
            {/* Unboxed Metadata Line */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                {categoryName && <span className="truncate">{categoryName}</span>}
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-500 truncate max-w-[140px]">
                  {t.productDetail.productIdLabel}: {product.id}
                </span>
              </div>
              <span className={`shrink-0 font-mono font-semibold font-tabular ${stockColorClass}`}>
                {stockLabel}
              </span>
            </div>

            {/* Product Name */}
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-3xl text-balance break-words">
              {productName}
            </h1>

            {/* Mobile Product Description (Shown under Name before Price on < lg) */}
            {productDescription && (
              <p className="lg:hidden text-sm leading-relaxed text-slate-300 whitespace-pre-line break-words">
                {productDescription}
              </p>
            )}

            {/* Dynamic Price & Currency */}
            <div className="flex items-baseline justify-between gap-3 border-y border-slate-800/80 py-3.5 sm:py-4">
              <span className="font-mono text-2xl sm:text-3xl font-bold text-white font-tabular">
                {formatCurrency(product.price, product.currency)}
              </span>
              <span className="font-mono text-xs text-slate-400 uppercase">
                {product.currency}
              </span>
            </div>

            {confirmedOrder ? (
              /* Confirmed Order State (Returned from secure RPC) */
              <div className="space-y-4 sm:space-y-5">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 sm:p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className="h-5 w-5 shrink-0 text-emerald-400 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <h2 className="text-base font-bold text-white break-words">
                        {t.productDetail.orderConfirmedTitle}
                      </h2>
                      <p className="text-xs leading-relaxed text-slate-300 break-words">
                        {t.productDetail.orderConfirmedSubtitle}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 border-t border-emerald-500/20 pt-4 sm:grid-cols-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-400">
                        {t.productDetail.orderNumberLabel}
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-white break-all">
                        {confirmedOrder.orderNumber}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-400">
                        {t.productDetail.serverTotalLabel}
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-white font-tabular">
                        {formatCurrency(
                          confirmedOrder.totalAmount,
                          confirmedOrder.currency
                        )}
                      </p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-[11px] text-slate-400">
                        {t.productDetail.orderStatusLabel}
                      </p>
                      <div className="mt-1">
                        <OrderStatusLabel status={confirmedOrder.status} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Primary Telegram Handoff with Confirmed Order Number */}
                <a
                  href={telegramOrderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-center text-sm font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
                >
                  <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.productDetail.contactTelegramWithOrder}</span>
                </a>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Link
                    to="/account/orders"
                    className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-indigo-400 transition-colors hover:text-indigo-300"
                  >
                    <Package className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.productDetail.viewOrderHistory}</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setConfirmedOrder(null);
                      setCustomerNote('');
                      setOrderError(null);
                    }}
                    className="min-h-[36px] text-xs font-medium text-slate-400 transition-colors hover:text-white"
                  >
                    {t.productDetail.placeAnotherOrder}
                  </button>
                </div>
              </div>
            ) : (
              /* Order Configuration Form */
              <>
                {/* Quantity Stepper + Displayed Total */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-slate-300">
                      {t.productDetail.quantity}
                    </span>
                    <div className="inline-flex items-center rounded-lg border border-slate-800 bg-[#0B0F1A]">
                      <button
                        type="button"
                        disabled={isOutOfStock || safeQuantity <= 1 || submittingOrder}
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        aria-label="Decrease quantity"
                        className="inline-flex h-11 w-11 items-center justify-center text-slate-300 transition-colors hover:text-white disabled:opacity-40"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="w-10 text-center font-mono text-sm font-semibold text-white font-tabular">
                        {safeQuantity}
                      </span>
                      <button
                        type="button"
                        disabled={
                          isOutOfStock || safeQuantity >= maxOrderQty || submittingOrder
                        }
                        onClick={() => setQuantity((q) => Math.min(maxOrderQty, q + 1))}
                        aria-label="Increase quantity"
                        className="inline-flex h-11 w-11 items-center justify-center text-slate-300 transition-colors hover:text-white disabled:opacity-40"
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
                      {formatCurrency(displayedEstimateTotal, product.currency)}
                    </span>
                  </div>
                </div>

                {/* Optional Customer Note (only shown when authenticated & in stock) */}
                {!isOutOfStock && user && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="order-customer-note"
                      className="block text-xs font-semibold text-slate-300"
                    >
                      {t.productDetail.customerNoteLabel}
                    </label>
                    <textarea
                      id="order-customer-note"
                      rows={2}
                      maxLength={500}
                      value={customerNote}
                      onChange={(e) => setCustomerNote(e.target.value)}
                      placeholder={t.productDetail.customerNotePlaceholder}
                      className="w-full rounded-lg border border-slate-800 bg-[#090C15] p-3 text-base sm:text-xs text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                )}

                {orderError && (
                  <div className="rounded-lg border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200 break-words">
                    {orderError}
                  </div>
                )}

                {/* Primary Order CTA */}
                <div className="space-y-3 pt-1">
                  {isOutOfStock ? (
                    <button
                      type="button"
                      disabled
                      className="inline-flex min-h-[48px] h-12 w-full items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-sm font-semibold text-slate-500 cursor-not-allowed"
                    >
                      {t.productDetail.outOfStockButton}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submittingOrder || authLoading}
                      onClick={handleOrderAction}
                      className="inline-flex min-h-[48px] h-12 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-sm font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400 disabled:opacity-60"
                    >
                      <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        {submittingOrder
                          ? t.productDetail.placingOrder
                          : user
                          ? t.productDetail.placeOrderButton
                          : t.productDetail.signInToOrder}
                      </span>
                    </button>
                  )}

                  {!isOutOfStock && !user && !authLoading && (
                    <div className="text-center">
                      <Link
                        to={registerRedirectUrl}
                        className="inline-block py-1 text-xs font-medium text-indigo-400 transition-colors hover:text-indigo-300"
                      >
                        {t.productDetail.registerToOrderPrompt}
                      </Link>
                    </div>
                  )}

                  <p className="text-xs leading-relaxed text-slate-400">
                    {t.productDetail.manualOrderNotice}
                  </p>
                </div>
              </>
            )}

            {/* Collapsible Prepared Telegram Message Preview & Copy */}
            {!isOutOfStock && (
              <div className="border-t border-slate-800/80 pt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setShowMessagePreview((prev) => !prev)}
                    className="min-h-[36px] text-xs font-medium text-indigo-400 transition-colors hover:text-indigo-300"
                  >
                    {showMessagePreview
                      ? t.productDetail.hideMessageToggle
                      : t.productDetail.previewMessageToggle}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyMessage}
                    className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-slate-400 transition-colors hover:text-white"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        <span className="text-emerald-400">
                          {t.productDetail.copiedMessage}
                        </span>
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
                  <pre className="max-w-full overflow-x-auto whitespace-pre-wrap break-words rounded-lg border border-slate-800 bg-[#090C15] p-3.5 font-mono text-xs leading-relaxed text-slate-300">
                    {telegramMessagePreview}
                  </pre>
                )}
              </div>
            )}

            {/* Fulfillment Meta */}
            <div className="flex items-center gap-2.5 border-t border-slate-800/80 pt-4 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 shrink-0 text-indigo-400" aria-hidden="true" />
              <span className="min-w-0 break-words">
                {t.productDetail.fulfillmentLabel}: {t.productDetail.fulfillmentValue}
              </span>
            </div>
          </div>
        </aside>

        {/* 3. Desktop Features Description + Manual Order Process Steps */}
        <div className="min-w-0 space-y-8 lg:col-span-7 lg:col-start-1 lg:row-start-2">
          {/* Desktop Product Description (already shown in Purchase Card on mobile) */}
          <div className="hidden lg:block space-y-4 border-t border-slate-800/80 pt-8">
            <h2 className="text-lg font-semibold text-white">
              {t.productDetail.featuresTitle}
            </h2>
            <p className="text-sm leading-relaxed text-slate-300 whitespace-pre-line">
              {productDescription}
            </p>
          </div>

          {/* Manual Order Process Steps */}
          <div className="space-y-4 border-t border-slate-800/80 pt-7 sm:pt-8">
            <h2 className="text-lg font-semibold text-white">
              {t.productDetail.howItWorksTitle}
            </h2>
            <ol className="space-y-3">
              {t.productDetail.howItWorksSteps.map((step, index) => (
                <li
                  key={step}
                  className="flex items-start gap-3 text-sm leading-relaxed text-slate-400"
                >
                  <span className="font-mono text-xs font-semibold text-indigo-400 font-tabular pt-0.5 shrink-0">
                    0{index + 1}.
                  </span>
                  <span className="min-w-0 break-words">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-14 sm:mt-20 border-t border-slate-800/80 pt-10 sm:pt-14">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            {t.productDetail.relatedTitle}
          </h2>
          <div className="mt-6 sm:mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
