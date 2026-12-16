import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ChevronUp,
  Gift,
  LogOut,
  Package,
  RefreshCw,
  Send,
  User,
} from 'lucide-react';
import { formatCurrency } from '../config/store';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { buildTelegramOrderUrl } from '../lib/telegram';
import { getMyCustomerOrders } from '../services/customerService';
import type { CustomerOrderRecord } from '../types/database';
import { OrderStatusLabel } from '../components/common/OrderStatusLabel';
import { ProductImage } from '../components/common/ProductImage';

export function CustomerOrdersPage() {
  const { signOut } = useAuth();
  const { lang, t } = useLanguage();
  const navigate = useNavigate();

  const [orders, setOrders] = useState<CustomerOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await getMyCustomerOrders();
    if (res.error) {
      setError(res.error);
    }
    setOrders(res.data);
    setExpandedOrderId((prev) =>
      prev ?? (res.data.length > 0 ? res.data[0].id : null)
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function handleSignOut() {
    await signOut();
    navigate('/', { replace: true });
  }

  function formatDate(iso: string): string {
    try {
      return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-7 sm:py-10 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
      {/* Header & Account Sub-Navigation */}
      <div className="flex flex-col gap-4 border-b border-slate-800/80 pb-5 sm:pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {t.account.ordersHeading}
          </h1>
          <p className="text-sm text-slate-400">{t.account.ordersSubtitle}</p>
        </div>

        <div className="flex max-w-full items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <NavLink
            to="/account"
            end
            className={({ isActive }) =>
              `inline-flex min-h-[44px] h-11 sm:h-10 shrink-0 items-center gap-2 rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-indigo-600/20 text-white border border-indigo-500/40'
                  : 'border border-slate-800 bg-[#101524] text-slate-300 hover:text-white'
              }`
            }
          >
            <User className="h-3.5 w-3.5 text-indigo-400 shrink-0" aria-hidden="true" />
            <span>{t.account.navProfile}</span>
          </NavLink>

          <NavLink
            to="/account/orders"
            className={({ isActive }) =>
              `inline-flex min-h-[44px] h-11 sm:h-10 shrink-0 items-center gap-2 rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-indigo-600/20 text-white border border-indigo-500/40'
                  : 'border border-slate-800 bg-[#101524] text-slate-300 hover:text-white'
              }`
            }
          >
            <Package className="h-3.5 w-3.5 text-indigo-400 shrink-0" aria-hidden="true" />
            <span>{t.account.navOrders}</span>
          </NavLink>

          <NavLink
            to="/account/gifts"
            className={({ isActive }) =>
              `inline-flex min-h-[44px] h-11 sm:h-10 shrink-0 items-center gap-2 rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-indigo-600/20 text-white border border-indigo-500/40'
                  : 'border border-slate-800 bg-[#101524] text-slate-300 hover:text-white'
              }`
            }
          >
            <Gift className="h-3.5 w-3.5 text-indigo-400 shrink-0" aria-hidden="true" />
            <span>{t.account.navGifts}</span>
          </NavLink>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex min-h-[44px] h-11 sm:h-10 shrink-0 items-center gap-1.5 rounded-lg border border-slate-800 bg-[#101524] px-3.5 text-xs font-medium text-slate-300 whitespace-nowrap transition-colors hover:border-slate-700 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.nav.signOut}</span>
          </button>
        </div>
      </div>

      {/* Manual Process Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-[#101524] px-4 sm:px-5 py-3.5 text-xs text-slate-300">
        <span className="min-w-0 flex-1 leading-relaxed">{t.account.manualProcessReminder}</span>
        <button
          type="button"
          onClick={loadOrders}
          disabled={loading}
          className="inline-flex items-center gap-1.5 font-medium text-indigo-400 hover:text-indigo-300 disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{t.catalog.retry}</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-xl border border-slate-800 bg-[#101524]"
            />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-slate-800/80 bg-[#101524] px-6 py-16 text-center space-y-4">
          <h2 className="text-lg font-semibold text-white">
            {t.account.ordersEmptyTitle}
          </h2>
          <p className="mx-auto max-w-md text-sm text-slate-400">
            {t.account.ordersEmptyBody}
          </p>
          <Link
            to="/products"
            className="inline-flex h-11 items-center justify-center rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-6 text-sm font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500"
          >
            {t.account.browseProductsCta}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const isExpanded = expandedOrderId === order.id;
            const primaryItem = order.items[0];
            const primaryProductName = primaryItem
              ? lang === 'ar'
                ? primaryItem.product_name_ar_snapshot
                : primaryItem.product_name_en_snapshot
              : order.order_number;
            const totalQty = order.items.reduce((sum, item) => sum + item.quantity, 0);

            const telegramUrl = buildTelegramOrderUrl({
              orderNumber: order.order_number,
              productName: primaryProductName,
              productId: primaryItem?.product_id ?? order.id,
              unitPrice: primaryItem?.unit_price ?? order.total_amount,
              quantity: Math.max(1, totalQty),
              currency: order.currency,
              serverTotalAmount: order.total_amount,
              language: lang,
            });

            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-xl border border-slate-800/80 bg-[#101524]"
              >
                {/* Order Summary Row */}
                <div className="flex flex-col gap-4 p-4 sm:p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="grid grid-cols-2 gap-x-4 sm:gap-x-6 gap-y-2.5 sm:flex sm:flex-wrap sm:items-center sm:gap-8">
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500">
                        {t.productDetail.orderNumberLabel}
                      </p>
                      <p className="font-mono text-sm font-semibold text-white break-all">
                        {order.order_number}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500">
                        {t.account.orderDateLabel}
                      </p>
                      <p className="text-xs text-slate-300">
                        {formatDate(order.created_at)}
                      </p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500">
                        {t.productDetail.orderStatusLabel}
                      </p>
                      <div className="mt-0.5">
                        <OrderStatusLabel status={order.status} />
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500">
                        {t.account.orderTotalLabel}
                      </p>
                      <p className="font-mono text-sm font-semibold text-white font-tabular">
                        {formatCurrency(order.total_amount, order.currency)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedOrderId((prev) => (prev === order.id ? null : order.id))
                    }
                    className="inline-flex min-h-[44px] h-11 sm:h-9 w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:border-indigo-500/40 hover:text-white shrink-0"
                  >
                    <span>
                      {isExpanded ? t.account.hideDetails : t.account.viewDetails}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {/* Expanded Order Details & Item Snapshots */}
                {isExpanded && (
                  <div className="border-t border-slate-800/80 bg-[#0C101C] p-4 sm:p-5 space-y-4 sm:space-y-5">
                    <div className="space-y-3">
                      <h3 className="text-xs font-semibold text-slate-400">
                        {t.account.orderItemsHeading}
                      </h3>

                      <div className="divide-y divide-slate-800/70 rounded-lg border border-slate-800/80 bg-[#101524]">
                        {order.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="h-12 w-16 shrink-0 overflow-hidden rounded border border-slate-800">
                                <ProductImage
                                  src={item.image_url}
                                  alt={
                                    lang === 'ar'
                                      ? item.product_name_ar_snapshot
                                      : item.product_name_en_snapshot
                                  }
                                  aspectClass="aspect-[4/3]"
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-white truncate">
                                  {lang === 'ar'
                                    ? item.product_name_ar_snapshot
                                    : item.product_name_en_snapshot}
                                </p>
                                <p className="mt-0.5 font-mono text-xs text-slate-400 font-tabular">
                                  {t.account.unitPriceLabel}:{' '}
                                  {formatCurrency(item.unit_price, item.currency)} ×{' '}
                                  {item.quantity}
                                </p>
                              </div>
                            </div>

                            <div className="text-end font-mono text-sm font-semibold text-white font-tabular shrink-0">
                              {formatCurrency(item.line_total, item.currency)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {order.customer_note && (
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-slate-400">
                          {t.account.yourNoteLabel}
                        </p>
                        <p className="rounded-lg border border-slate-800/80 bg-[#101524] p-3 text-xs leading-relaxed text-slate-300 whitespace-pre-line">
                          {order.customer_note}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/70 pt-4">
                      <div className="text-xs text-slate-400">
                        <span>{t.account.orderTotalLabel}: </span>
                        <span className="font-mono text-sm font-bold text-white font-tabular">
                          {formatCurrency(order.total_amount, order.currency)}
                        </span>
                      </div>

                      <a
                        href={telegramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] h-11 sm:h-9 w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-xs font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500"
                      >
                        <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{t.account.contactSupportOrder}</span>
                      </a>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
