import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CheckCircle2,
  FolderKanban,
  Gift,
  Globe,
  LayoutDashboard,
  LogOut,
  Minus,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  XCircle,
} from 'lucide-react';
import { formatCurrency } from '../config/store';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  isSupabaseConfigured,
  supabaseEnv,
  testSupabaseConnection,
  type ConnectionTestResult,
} from '../lib/supabase';
import {
  createAdminProduct,
  deleteAdminCategory,
  deleteAdminProduct,
  getAdminWorkspaceData,
  toggleCategoryActiveStatus,
  toggleProductActiveStatus,
  updateAdminCategory,
  updateAdminOrder,
  updateAdminProduct,
  updateCategorySortOrder,
  updateProductSortOrder,
  updateProductStockQuantity,
  type AdminWorkspaceData,
} from '../services/adminService';
import {
  createAdminGiftOffer,
  deleteAdminGiftOffer,
  getAdminGiftCenterData,
  toggleGiftOfferActiveStatus,
  updateAdminGiftOffer,
  updateAdminGiftRequest,
  updateGiftOfferSortOrder,
  type AdminGiftCenterData,
} from '../services/giftService';
import {
  ORDER_STATUSES,
  deriveStockStatus,
  type AdminGiftRequestUpdateInput,
  type AdminOrderRecord,
  type AdminOrderUpdateInput,
  type Category,
  type CategoryUpdateInput,
  type GiftOffer,
  type GiftOfferMutationInput,
  type OrderStatus,
  type Product,
  type ProductMutationInput,
} from '../types/database';
import { AdminCategoryModal } from '../components/admin/AdminCategoryModal';
import { AdminGiftOffers } from '../components/admin/AdminGiftOffers';
import { AdminGiftRequests } from '../components/admin/AdminGiftRequests';
import { AdminOrderModal } from '../components/admin/AdminOrderModal';
import { AdminProductModal } from '../components/admin/AdminProductModal';
import { BrandLogo } from '../components/common/BrandLogo';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { OrderStatusLabel } from '../components/common/OrderStatusLabel';
import { ProductImage } from '../components/common/ProductImage';

type AdminTab = 'overview' | 'orders' | 'products' | 'categories' | 'gifts';

export function AdminPage() {
  const { user, isAdmin, loading: authLoading, signOut } = useAuth();
  const { lang, isRtl, toggleLang, t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const isDevPreview =
    !isSupabaseConfigured &&
    !supabaseEnv.isProduction &&
    searchParams.get('preview') === '1';

  const canRenderDashboard =
    (isSupabaseConfigured && Boolean(user) && isAdmin) || isDevPreview;
  const isReadOnly = !isSupabaseConfigured || !isAdmin;

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [workspace, setWorkspace] = useState<AdminWorkspaceData | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  // Filters
  const [productFilter, setProductFilter] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');

  // Inline stock quantity editing drafts keyed by product ID
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});
  const [savingStockId, setSavingStockId] = useState<string | null>(null);

  // Modals & Confirmation state
  const [productModalState, setProductModalState] = useState<{
    open: boolean;
    editing: Product | null;
  }>({ open: false, editing: null });

  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  const [pendingDelete, setPendingDelete] = useState<
    | { type: 'product'; item: Product }
    | { type: 'category'; item: Category }
    | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  // Live Supabase connectivity check
  const [testingConn, setTestingConn] = useState(false);
  const [connResult, setConnResult] = useState<ConnectionTestResult | null>(null);

  // Gift Center state (isolated so existing admin tabs remain unaffected)
  const [giftSubTab, setGiftSubTab] = useState<'offers' | 'requests'>('offers');
  const [giftData, setGiftData] = useState<AdminGiftCenterData>({
    offers: [],
    requests: [],
    adminNotesError: null,
  });
  const [giftLoading, setGiftLoading] = useState(false);
  const [giftError, setGiftError] = useState<string | null>(null);

  const loadWorkspace = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    const res = await getAdminWorkspaceData();
    if (res.error) {
      setDataError(res.error);
    }
    setWorkspace(res.data);
    setStockDrafts({});
    setLoadingData(false);
  }, []);

  const loadGiftCenter = useCallback(async () => {
    setGiftLoading(true);
    setGiftError(null);
    const res = await getAdminGiftCenterData();
    if (res.error) {
      setGiftError(res.error);
    }
    setGiftData(res.data);
    setGiftLoading(false);
  }, []);

  useEffect(() => {
    if (canRenderDashboard) {
      loadWorkspace();
      loadGiftCenter();
    }
  }, [canRenderDashboard, loadWorkspace, loadGiftCenter]);

  const sortedCategories = useMemo(() => {
    if (!workspace) return [];
    return [...workspace.categories].sort((a, b) => a.sort_order - b.sort_order);
  }, [workspace]);

  const sortedProducts = useMemo(() => {
    if (!workspace) return [];
    return [...workspace.products].sort((a, b) => a.sort_order - b.sort_order);
  }, [workspace]);

  const filteredProducts = useMemo(() => {
    const q = productFilter.trim().toLowerCase();
    return sortedProducts.filter((p) => {
      const matchesCat =
        productCategoryFilter === 'all' || p.category_id === productCategoryFilter;
      const matchesText =
        !q ||
        p.name_en.toLowerCase().includes(q) ||
        p.name_ar.toLowerCase().includes(q) ||
        p.description_en.toLowerCase().includes(q) ||
        p.description_ar.toLowerCase().includes(q);
      return matchesCat && matchesText;
    });
  }, [sortedProducts, productFilter, productCategoryFilter]);

  const filteredOrders = useMemo(() => {
    if (!workspace) return [];
    const q = orderSearch.trim().toLowerCase();
    return workspace.orders.filter((ord) => {
      const matchesStatus =
        orderStatusFilter === 'all' || ord.status === orderStatusFilter;
      const customerName = (
        ord.customer_full_name ??
        ord.customer_profile?.full_name ??
        ''
      ).toLowerCase();
      const customerEmail = ord.customer_email?.toLowerCase() ?? '';
      const customerPhone = (
        ord.customer_phone ??
        ord.customer_profile?.phone ??
        ''
      ).toLowerCase();
      const matchesText =
        !q ||
        ord.order_number.toLowerCase().includes(q) ||
        customerName.includes(q) ||
        customerEmail.includes(q) ||
        customerPhone.includes(q);
      return matchesStatus && matchesText;
    });
  }, [workspace, orderSearch, orderStatusFilter]);

  const selectedOrder: AdminOrderRecord | null = useMemo(() => {
    if (!selectedOrderId || !workspace) return null;
    return workspace.orders.find((o) => o.id === selectedOrderId) ?? null;
  }, [selectedOrderId, workspace]);

  // Wait for Supabase Auth session check before redirecting
  if (isSupabaseConfigured && authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#090C15] text-sm text-slate-400">
        {t.admin.signingIn}
      </div>
    );
  }

  // Protected /admin route: redirect unauthenticated or non-admin users to /admin/login
  if (!canRenderDashboard) {
    return <Navigate to="/admin/login" replace />;
  }

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: t.admin.tabs.overview, icon: LayoutDashboard },
    { id: 'orders', label: t.admin.tabs.orders, icon: ShoppingBag },
    { id: 'products', label: t.admin.tabs.products, icon: Package },
    { id: 'categories', label: t.admin.tabs.categories, icon: FolderKanban },
    { id: 'gifts', label: t.admin.tabs.gifts, icon: Gift },
  ];

  async function handleSignOut() {
    await signOut();
    navigate('/admin/login', { replace: true });
  }

  async function handleRunConnectionTest() {
    setTestingConn(true);
    const result = await testSupabaseConnection();
    setConnResult(result);
    setTestingConn(false);
  }

  async function handleSaveProduct(input: ProductMutationInput, productId?: string) {
    const res = productId
      ? await updateAdminProduct(productId, input)
      : await createAdminProduct(input);
    if (!res.error) {
      await loadWorkspace();
    }
    return res;
  }

  async function handleToggleProductActive(productId: string, currentActive: boolean) {
    if (isReadOnly) return;
    setDataError(null);
    const res = await toggleProductActiveStatus(productId, !currentActive);
    if (res.error) {
      setDataError(res.error);
    } else {
      await loadWorkspace();
    }
  }

  async function handleUpdateStock(productId: string, nextStock: number) {
    if (isReadOnly) return;
    if (!Number.isInteger(nextStock) || nextStock < 0) {
      setDataError('Stock quantity must be a whole number of 0 or greater.');
      return;
    }
    setSavingStockId(productId);
    setDataError(null);
    const res = await updateProductStockQuantity(productId, nextStock);
    setSavingStockId(null);
    if (res.error) {
      setDataError(res.error);
    } else {
      await loadWorkspace();
    }
  }

  async function handleMoveProduct(product: Product, direction: -1 | 1) {
    if (isReadOnly) return;
    const index = sortedProducts.findIndex((p) => p.id === product.id);
    const targetIndex = index + direction;
    if (index === -1 || targetIndex < 0 || targetIndex >= sortedProducts.length) return;

    const current = sortedProducts[index];
    const swapWith = sortedProducts[targetIndex];
    const nextCurrentOrder =
      current.sort_order === swapWith.sort_order
        ? current.sort_order + direction
        : swapWith.sort_order;
    const nextSwapOrder =
      current.sort_order === swapWith.sort_order
        ? swapWith.sort_order
        : current.sort_order;

    setDataError(null);
    const [resA, resB] = await Promise.all([
      updateProductSortOrder(current.id, nextCurrentOrder),
      updateProductSortOrder(swapWith.id, nextSwapOrder),
    ]);

    if (resA.error || resB.error) {
      setDataError(resA.error || resB.error);
    } else {
      await loadWorkspace();
    }
  }

  async function handleSaveCategory(categoryId: string, input: CategoryUpdateInput) {
    const res = await updateAdminCategory(categoryId, input);
    if (!res.error) {
      await loadWorkspace();
    }
    return res;
  }

  async function handleUpdateOrder(orderId: string, input: AdminOrderUpdateInput) {
    const res = await updateAdminOrder(orderId, input);
    if (!res.error) {
      await loadWorkspace();
    }
    return res;
  }

  async function handleSaveGiftOffer(
    input: GiftOfferMutationInput,
    offerId?: string
  ) {
    const res = offerId
      ? await updateAdminGiftOffer(offerId, input)
      : await createAdminGiftOffer(input);
    if (!res.error) {
      await loadGiftCenter();
    }
    return res;
  }

  async function handleToggleGiftOfferActive(
    offerId: string,
    currentActive: boolean
  ) {
    if (isReadOnly) return;
    setGiftError(null);
    const res = await toggleGiftOfferActiveStatus(offerId, !currentActive);
    if (res.error) {
      setGiftError(res.error);
    } else {
      await loadGiftCenter();
    }
  }

  async function handleMoveGiftOffer(offer: GiftOffer, direction: -1 | 1) {
    if (isReadOnly) return;
    const sorted = [...giftData.offers].sort(
      (a, b) => a.sort_order - b.sort_order
    );
    const index = sorted.findIndex((o) => o.id === offer.id);
    const targetIndex = index + direction;
    if (index === -1 || targetIndex < 0 || targetIndex >= sorted.length) return;

    const current = sorted[index];
    const swapWith = sorted[targetIndex];
    const nextCurrentOrder =
      current.sort_order === swapWith.sort_order
        ? current.sort_order + direction
        : swapWith.sort_order;
    const nextSwapOrder =
      current.sort_order === swapWith.sort_order
        ? swapWith.sort_order
        : current.sort_order;

    setGiftError(null);
    const [resA, resB] = await Promise.all([
      updateGiftOfferSortOrder(current.id, nextCurrentOrder),
      updateGiftOfferSortOrder(swapWith.id, nextSwapOrder),
    ]);

    if (resA.error || resB.error) {
      setGiftError(resA.error || resB.error);
    } else {
      await loadGiftCenter();
    }
  }

  async function handleDeleteGiftOffer(offer: GiftOffer) {
    if (isReadOnly) return;
    setGiftError(null);
    const res = await deleteAdminGiftOffer(offer.id, offer.image_url);
    if (res.error) {
      setGiftError(res.error);
    } else {
      await loadGiftCenter();
    }
  }

  async function handleUpdateGiftRequest(
    requestId: string,
    input: AdminGiftRequestUpdateInput
  ) {
    const res = await updateAdminGiftRequest(requestId, input);
    if (!res.error) {
      await loadGiftCenter();
    }
    return res;
  }

  function formatOrderDate(iso: string): string {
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

  async function handleToggleCategoryActive(categoryId: string, currentActive: boolean) {
    if (isReadOnly) return;
    setDataError(null);
    const res = await toggleCategoryActiveStatus(categoryId, !currentActive);
    if (res.error) {
      setDataError(res.error);
    } else {
      await loadWorkspace();
    }
  }

  async function handleMoveCategory(index: number, direction: -1 | 1) {
    if (isReadOnly) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sortedCategories.length) return;

    const current = sortedCategories[index];
    const swapWith = sortedCategories[targetIndex];
    const nextCurrentOrder =
      current.sort_order === swapWith.sort_order
        ? current.sort_order + direction
        : swapWith.sort_order;
    const nextSwapOrder =
      current.sort_order === swapWith.sort_order
        ? swapWith.sort_order
        : current.sort_order;

    setDataError(null);
    const [resA, resB] = await Promise.all([
      updateCategorySortOrder(current.id, nextCurrentOrder),
      updateCategorySortOrder(swapWith.id, nextSwapOrder),
    ]);

    if (resA.error || resB.error) {
      setDataError(resA.error || resB.error);
    } else {
      await loadWorkspace();
    }
  }

  async function handleConfirmDelete() {
    if (!pendingDelete || isReadOnly) return;
    setDeleting(true);
    setDataError(null);

    if (pendingDelete.type === 'product') {
      const res = await deleteAdminProduct(
        pendingDelete.item.id,
        pendingDelete.item.image_path
      );
      if (res.error) {
        setDataError(res.error);
      } else {
        await loadWorkspace();
      }
    } else {
      const res = await deleteAdminCategory(pendingDelete.item.id);
      if (res.error) {
        setDataError(res.error);
      } else {
        await loadWorkspace();
      }
    }

    setDeleting(false);
    setPendingDelete(null);
  }

  const activeTabLabel = navItems.find((n) => n.id === activeTab)?.label ?? '';
  const nextProductSortOrder =
    sortedProducts.length > 0
      ? Math.max(...sortedProducts.map((p) => p.sort_order)) + 1
      : 1;

  return (
    <div className="min-h-screen bg-[#090C15] text-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full border-b border-slate-800/80 bg-[#0B0F1A] lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-e flex flex-col">
        <div className="flex h-14 lg:h-16 items-center justify-between px-4 lg:px-5 border-b border-slate-800/80">
          <Link to="/" className="min-w-0 focus-visible:outline-2 focus-visible:outline-indigo-400">
            <BrandLogo />
          </Link>
        </div>

        <nav
          aria-label="Admin sections"
          className="flex gap-1.5 overflow-x-auto px-3 py-2.5 lg:p-3 lg:flex-col lg:overflow-visible"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex min-h-[40px] h-10 items-center gap-2.5 lg:gap-3 rounded-lg px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-indigo-600/15 text-white'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${active ? 'text-indigo-400' : 'text-slate-500'}`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block border-t border-slate-800/80 p-4 mt-auto space-y-2">
          <Link
            to="/"
            className="flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-medium text-slate-400 hover:bg-slate-800/60 hover:text-white"
          >
            <ArrowLeft
              className={`h-3.5 w-3.5 ${isRtl ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
            <span>{t.admin.backToStore}</span>
          </Link>
          {isReadOnly ? (
            <button
              type="button"
              onClick={() => navigate('/admin/login', { replace: true })}
              className="flex h-9 w-full items-center gap-2 rounded-lg px-3 text-xs font-medium text-amber-300 hover:bg-slate-800/60"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.admin.exitPreviewMode}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSignOut}
              className="flex h-9 w-full items-center gap-2 rounded-lg px-3 text-xs font-medium text-slate-400 hover:bg-slate-800/60 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.admin.signOut}</span>
            </button>
          )}
        </div>
      </aside>

      {/* Workspace Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Breadcrumb Bar */}
        <header className="flex flex-wrap min-h-14 sm:h-16 items-center justify-between gap-2.5 border-b border-slate-800/80 bg-[#0B0F1A]/90 px-4 py-2 sm:py-0 sm:px-8">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2 text-xs sm:text-sm truncate">
            <span className="text-slate-500 truncate">{t.admin.title}</span>
            <span aria-hidden="true" className="text-slate-700 shrink-0">
              /
            </span>
            <span className="font-semibold text-white truncate">{activeTabLabel}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user?.email && (
              <span className="hidden md:inline font-mono text-xs text-slate-400">
                {user.email}
              </span>
            )}
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex min-h-[38px] h-9.5 sm:h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-[#101524] px-2.5 sm:px-3 text-xs font-medium text-slate-200 hover:border-slate-700"
            >
              <Globe className="h-3.5 w-3.5 text-indigo-400 shrink-0" aria-hidden="true" />
              <span>{t.nav.switchLanguage}</span>
            </button>
            <button
              type="button"
              onClick={isReadOnly ? () => navigate('/admin/login', { replace: true }) : handleSignOut}
              className="inline-flex lg:hidden min-h-[38px] h-9.5 sm:h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-[#101524] px-2.5 sm:px-3 text-xs font-medium text-slate-300"
            >
              <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.admin.signOut}</span>
            </button>
          </div>
        </header>

        {/* Read-Only Preview Banner */}
        {isReadOnly && (
          <div className="border-b border-amber-500/20 bg-[#15121F] px-4 py-2.5 text-xs sm:px-8 break-words">
            <span className="font-semibold text-amber-300">
              {t.admin.previewBannerTitle}
            </span>
            <span className="mx-2 text-slate-600">/</span>
            <span className="text-slate-300">{t.admin.previewBannerText}</span>
          </div>
        )}

        {/* Content Container */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-8">
          {dataError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-950/25 px-4 py-3 text-xs text-rose-200 flex items-center justify-between gap-4 break-words">
              <span className="min-w-0 break-words">{dataError}</span>
              <button
                type="button"
                onClick={() => setDataError(null)}
                className="inline-flex h-8 w-8 items-center justify-center text-rose-300 hover:text-white shrink-0"
              >
                ×
              </button>
            </div>
          )}

          {loadingData || !workspace ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-xl border border-slate-800 bg-[#101524]"
                />
              ))}
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-slate-800/80 bg-[#101524] p-5 space-y-2">
                      <p className="text-xs text-slate-400">
                        {t.admin.metrics.totalProducts}
                      </p>
                      <p className="font-mono text-2xl font-bold text-white font-tabular">
                        {workspace.products.length}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-800/80 bg-[#101524] p-5 space-y-2">
                      <p className="text-xs text-slate-400">
                        {t.admin.metrics.activeProducts}
                      </p>
                      <p className="font-mono text-2xl font-bold text-emerald-400 font-tabular">
                        {workspace.products.filter((p) => p.is_active).length}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-800/80 bg-[#101524] p-5 space-y-2">
                      <p className="text-xs text-slate-400">
                        {t.admin.metrics.lowOrOutStock}
                      </p>
                      <p className="font-mono text-2xl font-bold text-amber-400 font-tabular">
                        {workspace.products.filter((p) => p.stock_quantity <= 5).length}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-800/80 bg-[#101524] p-5 space-y-2">
                      <p className="text-xs text-slate-400">
                        {t.admin.metrics.activeCategories}
                      </p>
                      <p className="font-mono text-2xl font-bold text-white font-tabular">
                        {workspace.categories.filter((c) => c.is_active).length} /{' '}
                        {workspace.categories.length}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* Runtime Context & Live Connection Check */}
                    <div className="rounded-xl border border-slate-800/80 bg-[#101524] p-5 sm:p-6 lg:col-span-5 space-y-5">
                      <div className="space-y-1">
                        <p className="text-xs text-slate-500">
                          {t.admin.overview.dataSourceLabel}
                        </p>
                        <p className="text-sm font-semibold text-white">
                          {workspace.source === 'supabase'
                            ? t.admin.overview.liveSupabase
                            : t.admin.overview.localPreview}
                        </p>
                      </div>

                      <div className="border-t border-slate-800/80 pt-4 space-y-1">
                        <p className="text-xs text-slate-500">
                          {t.admin.overview.fulfillmentModeLabel}
                        </p>
                        <p className="text-sm font-semibold text-indigo-300">
                          {t.admin.overview.fulfillmentModeValue}
                        </p>
                      </div>

                      <div className="border-t border-slate-800/80 pt-4 space-y-3">
                        <button
                          type="button"
                          onClick={handleRunConnectionTest}
                          disabled={testingConn}
                          className="inline-flex min-h-[44px] h-11 sm:h-9 w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#151C30] px-3.5 text-xs font-semibold text-white transition-colors hover:border-indigo-500/50 disabled:opacity-50"
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 ${testingConn ? 'animate-spin' : ''}`}
                            aria-hidden="true"
                          />
                          <span>
                            {testingConn
                              ? t.admin.connection.testing
                              : t.admin.connection.testButton}
                          </span>
                        </button>

                        {connResult && (
                          <div
                            className={`rounded-lg border p-3 text-xs space-y-1 break-words ${
                              connResult.ok
                                ? 'border-emerald-500/30 bg-emerald-950/20 text-emerald-200'
                                : 'border-rose-500/30 bg-rose-950/20 text-rose-200'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 font-semibold">
                              {connResult.ok ? (
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              ) : (
                                <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              )}
                              <span>
                                {connResult.ok
                                  ? `${t.admin.connection.connected} (${connResult.latencyMs}ms)`
                                  : t.admin.connection.failed}
                              </span>
                            </div>
                            {connResult.error && (
                              <p className="text-[11px] opacity-90 break-words">{connResult.error}</p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Connected Schema & Quick Navigation */}
                    <div className="rounded-xl border border-slate-800/80 bg-[#101524] p-5 sm:p-6 lg:col-span-7 space-y-4">
                      <div>
                        <h2 className="text-base font-semibold text-white">
                          Connected Supabase Resources
                        </h2>
                        <p className="mt-1 text-xs text-slate-400">
                          Directly bound to your existing tables and public storage bucket with Row Level Security enforced.
                        </p>
                      </div>

                      <div className="divide-y divide-slate-800/80 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                          <span className="font-mono text-slate-200">public.admin_users</span>
                          <span className="text-emerald-400">Admin Auth Verification</span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                          <span className="font-mono text-slate-200">public.categories</span>
                          <span className="text-slate-400">
                            {workspace.categories.length} rows
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                          <span className="font-mono text-slate-200">public.products</span>
                          <span className="text-slate-400">
                            {workspace.products.length} rows
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                          <span className="font-mono text-slate-200">public.orders</span>
                          <span className="text-slate-400">
                            {workspace.orders.length} rows
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                          <span className="font-mono text-slate-200">
                            storage: product-images
                          </span>
                          <span className="text-indigo-300 break-all">image_path + getPublicUrl()</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ORDERS TAB */}
              {activeTab === 'orders' && (
                <div className="space-y-5">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <h1 className="text-xl font-bold text-white">
                        {t.admin.ordersManager.heading}
                      </h1>
                      <p className="mt-1 text-xs text-slate-400">
                        {t.admin.ordersManager.subtitle}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
                      <div className="relative w-full sm:w-56">
                        <Search
                          className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-slate-500"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={orderSearch}
                          onChange={(e) => setOrderSearch(e.target.value)}
                          placeholder={t.admin.ordersManager.searchPlaceholder}
                          className="h-11 sm:h-10 w-full rounded-lg border border-slate-800 bg-[#101524] ps-9 pe-3 text-base sm:text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>

                      <select
                        value={orderStatusFilter}
                        onChange={(e) =>
                          setOrderStatusFilter(e.target.value as 'all' | OrderStatus)
                        }
                        aria-label={t.admin.ordersManager.colStatus}
                        className="h-11 sm:h-10 w-full sm:w-auto rounded-lg border border-slate-800 bg-[#101524] px-3 text-base sm:text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
                      >
                        <option value="all">{t.admin.ordersManager.allStatuses}</option>
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {t.orderStatuses[st]}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={loadWorkspace}
                        className="inline-flex h-11 sm:h-10 w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-[#101524] px-3 text-xs font-medium text-slate-200 hover:border-slate-700"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.catalog.retry}</span>
                      </button>
                    </div>
                  </div>

                  {workspace.adminNotesError && (
                    <div className="rounded-xl border border-amber-500/35 bg-amber-950/25 px-4 py-3 text-xs text-amber-200 break-words">
                      {workspace.adminNotesError}
                    </div>
                  )}

                  {/* Orders Mobile Cards (< 768px) */}
                  <div className="md:hidden space-y-3">
                    {filteredOrders.length === 0 ? (
                      <div className="rounded-xl border border-slate-800/80 bg-[#101524] px-4 py-10 text-center">
                        <p className="text-sm font-semibold text-white">
                          {t.admin.ordersManager.emptyTitle}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {t.admin.ordersManager.emptyDescription}
                        </p>
                      </div>
                    ) : (
                      filteredOrders.map((ord) => {
                        const totalQty = ord.items.reduce(
                          (sum, item) => sum + item.quantity,
                          0
                        );
                        const firstItem = ord.items[0];
                        const firstItemName = firstItem
                          ? lang === 'ar'
                            ? firstItem.product_name_ar_snapshot
                            : firstItem.product_name_en_snapshot
                          : '—';

                        return (
                          <div
                            key={ord.id}
                            className="rounded-xl border border-slate-800/80 bg-[#101524] p-4 space-y-3.5"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="font-mono text-xs font-semibold text-white break-all">
                                  {ord.order_number}
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-400">
                                  {formatOrderDate(ord.created_at)}
                                </p>
                              </div>
                              <OrderStatusLabel status={ord.status} />
                            </div>

                            <div className="space-y-0.5 border-t border-slate-800/70 pt-3 text-xs">
                              <p className="font-medium text-white break-words">
                                {ord.customer_full_name ||
                                  ord.customer_profile?.full_name ||
                                  t.admin.ordersManager.noProfileValue}
                              </p>
                              {ord.customer_email && (
                                <p className="font-mono text-[11px] text-slate-300 break-all">
                                  {ord.customer_email}
                                </p>
                              )}
                              {(ord.customer_phone || ord.customer_profile?.phone) && (
                                <p className="font-mono text-[11px] text-slate-400 break-all">
                                  {ord.customer_phone || ord.customer_profile?.phone}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#090C15] p-3 text-xs">
                              <div className="min-w-0">
                                <p className="text-slate-200 break-words">
                                  {firstItemName}
                                </p>
                                <p className="font-mono text-[11px] text-slate-500 font-tabular">
                                  {t.account.quantityLabel}: {totalQty}
                                  {ord.items.length > 1
                                    ? ` (+${ord.items.length - 1})`
                                    : ''}
                                </p>
                              </div>
                              <p className="font-mono text-sm font-semibold text-white font-tabular shrink-0">
                                {formatCurrency(ord.total_amount, ord.currency)}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => setSelectedOrderId(ord.id)}
                              className="inline-flex min-h-[44px] h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#151C30] px-3 text-xs font-semibold text-white transition-colors hover:border-indigo-500/50 hover:bg-[#1B243D]"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{t.admin.ordersManager.manageButton}</span>
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Orders Desktop Table (>= 768px) */}
                  <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-800/80 bg-[#101524]">
                    <table className="w-full text-start text-xs">
                      <thead className="border-b border-slate-800 bg-[#0D1220] text-slate-400">
                        <tr>
                          <th className="px-4 py-3 text-start font-semibold">
                            {t.admin.ordersManager.colOrderNumber}
                          </th>
                          <th className="px-4 py-3 text-start font-semibold">
                            {t.admin.ordersManager.colCustomer}
                          </th>
                          <th className="px-4 py-3 text-start font-semibold">
                            {t.admin.ordersManager.colItems}
                          </th>
                          <th className="px-4 py-3 text-end font-semibold">
                            {t.admin.ordersManager.colTotal}
                          </th>
                          <th className="px-4 py-3 text-start font-semibold">
                            {t.admin.ordersManager.colStatus}
                          </th>
                          <th className="px-4 py-3 text-start font-semibold">
                            {t.admin.ordersManager.colDate}
                          </th>
                          <th className="px-4 py-3 text-end font-semibold">
                            {t.admin.ordersManager.colActions}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {filteredOrders.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="px-4 py-12 text-center">
                              <p className="text-sm font-semibold text-white">
                                {t.admin.ordersManager.emptyTitle}
                              </p>
                              <p className="mt-1 text-xs text-slate-400">
                                {t.admin.ordersManager.emptyDescription}
                              </p>
                            </td>
                          </tr>
                        ) : (
                          filteredOrders.map((ord) => {
                            const totalQty = ord.items.reduce(
                              (sum, item) => sum + item.quantity,
                              0
                            );
                            const firstItem = ord.items[0];
                            const firstItemName = firstItem
                              ? lang === 'ar'
                                ? firstItem.product_name_ar_snapshot
                                : firstItem.product_name_en_snapshot
                              : '—';

                            return (
                              <tr
                                key={ord.id}
                                className="transition-colors hover:bg-slate-800/30"
                              >
                                <td className="px-4 py-3 font-mono font-semibold text-white whitespace-nowrap">
                                  {ord.order_number}
                                </td>
                                <td className="px-4 py-3">
                                  <div className="font-medium text-white truncate max-w-[180px]">
                                    {ord.customer_full_name ||
                                      ord.customer_profile?.full_name ||
                                      t.admin.ordersManager.noProfileValue}
                                  </div>
                                  {ord.customer_email && (
                                    <div className="font-mono text-[11px] text-slate-300 truncate max-w-[200px]">
                                      {ord.customer_email}
                                    </div>
                                  )}
                                  {(ord.customer_phone || ord.customer_profile?.phone) && (
                                    <div className="font-mono text-[11px] text-slate-400">
                                      {ord.customer_phone || ord.customer_profile?.phone}
                                    </div>
                                  )}
                                </td>
                                <td className="px-4 py-3">
                                  <div className="text-slate-200 truncate max-w-[220px]">
                                    {firstItemName}
                                  </div>
                                  <div className="font-mono text-[11px] text-slate-500 font-tabular">
                                    {t.account.quantityLabel}: {totalQty}
                                    {ord.items.length > 1
                                      ? ` (+${ord.items.length - 1})`
                                      : ''}
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-end font-mono font-semibold text-white font-tabular whitespace-nowrap">
                                  {formatCurrency(ord.total_amount, ord.currency)}
                                </td>
                                <td className="px-4 py-3 whitespace-nowrap">
                                  <OrderStatusLabel status={ord.status} />
                                </td>
                                <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                                  {formatOrderDate(ord.created_at)}
                                </td>
                                <td className="px-4 py-3 text-end whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedOrderId(ord.id)}
                                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#151C30] px-3 text-xs font-semibold text-white transition-colors hover:border-indigo-500/50 hover:bg-[#1B243D]"
                                  >
                                    <Pencil className="h-3 w-3" aria-hidden="true" />
                                    <span>{t.admin.ordersManager.manageButton}</span>
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* PRODUCTS TAB */}
              {activeTab === 'products' && (
                <div className="space-y-5">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <h1 className="text-xl font-bold text-white">
                      {t.admin.products.heading}
                    </h1>
                    <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
                      <div className="relative w-full sm:w-56">
                        <Search
                          className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-slate-500"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={productFilter}
                          onChange={(e) => setProductFilter(e.target.value)}
                          placeholder={t.admin.products.searchPlaceholder}
                          className="h-11 sm:h-10 w-full rounded-lg border border-slate-800 bg-[#101524] ps-9 pe-3 text-base sm:text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>

                      <select
                        value={productCategoryFilter}
                        onChange={(e) => setProductCategoryFilter(e.target.value)}
                        aria-label={t.admin.products.colCategory}
                        className="h-11 sm:h-10 w-full sm:w-auto rounded-lg border border-slate-800 bg-[#101524] px-3 text-base sm:text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
                      >
                        <option value="all">{t.catalog.allCategories}</option>
                        {sortedCategories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {lang === 'ar' ? c.name_ar : c.name_en}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          setProductModalState({ open: true, editing: null })
                        }
                        className="inline-flex min-h-[44px] h-11 sm:h-10 w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:from-indigo-500 hover:to-violet-500"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>{t.admin.products.addButton}</span>
                      </button>
                    </div>
                  </div>

                  {/* Products Mobile Cards (< 768px) */}
                  <div className="md:hidden space-y-3">
                    {filteredProducts.length === 0 ? (
                      <div className="rounded-xl border border-slate-800/80 bg-[#101524] px-4 py-10 text-center text-xs text-slate-400">
                        {t.admin.products.empty}
                      </div>
                    ) : (
                      filteredProducts.map((prod) => {
                        const stockStatus = deriveStockStatus(prod.stock_quantity);
                        const draftVal = stockDrafts[prod.id];
                        const hasDraft =
                          draftVal !== undefined &&
                          draftVal !== String(prod.stock_quantity);
                        const prodIdx = sortedProducts.findIndex(
                          (p) => p.id === prod.id
                        );

                        return (
                          <div
                            key={prod.id}
                            className="rounded-xl border border-slate-800/80 bg-[#101524] p-4 space-y-3.5"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-800">
                                  <ProductImage
                                    src={prod.image_url}
                                    alt={prod.name_en}
                                    aspectClass="aspect-[4/3]"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-white break-words">
                                    {lang === 'ar' ? prod.name_ar : prod.name_en}
                                  </p>
                                  <p className="text-[11px] text-slate-500 break-words">
                                    {lang === 'ar' ? prod.name_en : prod.name_ar}
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={isReadOnly}
                                onClick={() =>
                                  handleToggleProductActive(prod.id, prod.is_active)
                                }
                                className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold disabled:opacity-60 ${
                                  prod.is_active
                                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                                    : 'border-slate-700 bg-slate-800/60 text-slate-400'
                                }`}
                              >
                                {prod.is_active
                                  ? t.admin.products.active
                                  : t.admin.products.hidden}
                              </button>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="text-slate-400">
                                {prod.category
                                  ? lang === 'ar'
                                    ? prod.category.name_ar
                                    : prod.category.name_en
                                  : '—'}
                              </span>
                              <span className="font-mono text-sm font-semibold text-white font-tabular">
                                {formatCurrency(prod.price, prod.currency)}
                              </span>
                            </div>

                            {/* Inline Stock Controls */}
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#090C15] p-2.5">
                              <span className="text-[11px] text-slate-400">
                                {t.admin.products.colStock}
                              </span>
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={
                                    isReadOnly ||
                                    savingStockId === prod.id ||
                                    prod.stock_quantity <= 0
                                  }
                                  onClick={() =>
                                    handleUpdateStock(
                                      prod.id,
                                      Math.max(0, prod.stock_quantity - 1)
                                    )
                                  }
                                  aria-label={`Decrease stock for ${prod.name_en}`}
                                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#101524] text-slate-300 hover:border-slate-700 hover:text-white disabled:opacity-35"
                                >
                                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                <input
                                  type="number"
                                  min={0}
                                  step={1}
                                  disabled={isReadOnly || savingStockId === prod.id}
                                  value={draftVal ?? String(prod.stock_quantity)}
                                  onChange={(e) =>
                                    setStockDrafts((prev) => ({
                                      ...prev,
                                      [prod.id]: e.target.value,
                                    }))
                                  }
                                  aria-label={`Stock quantity for ${prod.name_en}`}
                                  className={`h-10 w-16 rounded-lg border border-slate-800 bg-[#101524] px-2 text-center font-mono text-base sm:text-xs font-tabular focus:border-indigo-500 focus:outline-none disabled:opacity-60 ${
                                    stockStatus === 'in_stock'
                                      ? 'text-emerald-400'
                                      : stockStatus === 'limited'
                                      ? 'text-amber-400'
                                      : 'text-rose-400'
                                  }`}
                                />
                                <button
                                  type="button"
                                  disabled={isReadOnly || savingStockId === prod.id}
                                  onClick={() =>
                                    handleUpdateStock(
                                      prod.id,
                                      prod.stock_quantity + 1
                                    )
                                  }
                                  aria-label={`Increase stock for ${prod.name_en}`}
                                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#101524] text-slate-300 hover:border-slate-700 hover:text-white disabled:opacity-35"
                                >
                                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                {hasDraft && (
                                  <button
                                    type="button"
                                    disabled={isReadOnly || savingStockId === prod.id}
                                    onClick={() =>
                                      handleUpdateStock(prod.id, Number(draftVal))
                                    }
                                    aria-label={`Save stock for ${prod.name_en}`}
                                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-40"
                                  >
                                    <Check className="h-4 w-4" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                              <div className="inline-flex items-center gap-1 font-mono text-xs text-slate-300 font-tabular">
                                <span className="text-slate-500">{t.admin.products.colOrder}:</span>
                                <span>{prod.sort_order}</span>
                                <button
                                  type="button"
                                  disabled={isReadOnly || prodIdx <= 0}
                                  onClick={() => handleMoveProduct(prod, -1)}
                                  aria-label={`Move ${prod.name_en} up`}
                                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-[#090C15] text-slate-400 hover:text-white disabled:opacity-30"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  disabled={
                                    isReadOnly ||
                                    prodIdx === -1 ||
                                    prodIdx >= sortedProducts.length - 1
                                  }
                                  onClick={() => handleMoveProduct(prod, 1)}
                                  aria-label={`Move ${prod.name_en} down`}
                                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-[#090C15] text-slate-400 hover:text-white disabled:opacity-30"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </div>

                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setProductModalState({
                                      open: true,
                                      editing: prod,
                                    })
                                  }
                                  aria-label={`${t.admin.products.editAction} ${prod.name_en}`}
                                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#090C15] text-slate-300 hover:border-indigo-500/40 hover:text-white"
                                >
                                  <Pencil className="h-4 w-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  disabled={isReadOnly}
                                  onClick={() =>
                                    setPendingDelete({ type: 'product', item: prod })
                                  }
                                  aria-label={`${t.admin.products.deleteAction} ${prod.name_en}`}
                                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#090C15] text-slate-300 hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-35"
                                >
                                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Products Desktop Table (>= 768px) */}
                  <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-800/80 bg-[#101524]">
                    <table className="w-full text-start text-xs">
                      <thead className="border-b border-slate-800 bg-[#0D1220] text-slate-400">
                        <tr>
                          <th className="px-4 py-3 text-start font-semibold">
                            {t.admin.products.colProduct}
                          </th>
                          <th className="px-4 py-3 text-start font-semibold">
                            {t.admin.products.colCategory}
                          </th>
                          <th className="px-4 py-3 text-end font-semibold">
                            {t.admin.products.colPrice}
                          </th>
                          <th className="px-4 py-3 text-start font-semibold">
                            {t.admin.products.colStock}
                          </th>
                          <th className="px-4 py-3 text-end font-semibold">
                            {t.admin.products.colOrder}
                          </th>
                          <th className="px-4 py-3 text-start font-semibold">
                            {t.admin.products.colStatus}
                          </th>
                          <th className="px-4 py-3 text-end font-semibold">
                            {t.admin.products.colActions}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {filteredProducts.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                              {t.admin.products.empty}
                            </td>
                          </tr>
                        ) : (
                          filteredProducts.map((prod) => {
                            const stockStatus = deriveStockStatus(prod.stock_quantity);
                            const draftVal = stockDrafts[prod.id];
                            const hasDraft =
                              draftVal !== undefined &&
                              draftVal !== String(prod.stock_quantity);
                            const prodIdx = sortedProducts.findIndex(
                              (p) => p.id === prod.id
                            );

                            return (
                              <tr
                                key={prod.id}
                                className="transition-colors hover:bg-slate-800/30"
                              >
                                <td className="px-4 py-3">
                                  <div className="flex items-center gap-3">
                                    <div className="h-10 w-14 shrink-0 overflow-hidden rounded border border-slate-800">
                                      <ProductImage
                                        src={prod.image_url}
                                        alt={prod.name_en}
                                        aspectClass="aspect-[4/3]"
                                      />
                                    </div>
                                    <div className="min-w-0">
                                      <div className="font-medium text-white truncate max-w-[220px]">
                                        {lang === 'ar' ? prod.name_ar : prod.name_en}
                                      </div>
                                      <div className="text-[11px] text-slate-500 truncate max-w-[220px]">
                                        {lang === 'ar' ? prod.name_en : prod.name_ar}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-slate-300">
                                  {prod.category
                                    ? lang === 'ar'
                                      ? prod.category.name_ar
                                      : prod.category.name_en
                                    : '—'}
                                </td>
                                <td className="px-4 py-3 text-end font-mono font-tabular text-white whitespace-nowrap">
                                  {formatCurrency(prod.price, prod.currency)}
                                </td>
                                <td className="px-4 py-3">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={
                                        isReadOnly ||
                                        savingStockId === prod.id ||
                                        prod.stock_quantity <= 0
                                      }
                                      onClick={() =>
                                        handleUpdateStock(
                                          prod.id,
                                          Math.max(0, prod.stock_quantity - 1)
                                        )
                                      }
                                      aria-label={`Decrease stock for ${prod.name_en}`}
                                      className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-800 bg-[#090C15] text-slate-300 hover:border-slate-700 hover:text-white disabled:opacity-35"
                                    >
                                      <Minus className="h-3 w-3" aria-hidden="true" />
                                    </button>
                                    <input
                                      type="number"
                                      min={0}
                                      step={1}
                                      disabled={isReadOnly || savingStockId === prod.id}
                                      value={draftVal ?? String(prod.stock_quantity)}
                                      onChange={(e) =>
                                        setStockDrafts((prev) => ({
                                          ...prev,
                                          [prod.id]: e.target.value,
                                        }))
                                      }
                                      aria-label={`Stock quantity for ${prod.name_en}`}
                                      className={`h-7 w-16 rounded border border-slate-800 bg-[#090C15] px-2 text-center font-mono text-xs font-tabular focus:border-indigo-500 focus:outline-none disabled:opacity-60 ${
                                        stockStatus === 'in_stock'
                                          ? 'text-emerald-400'
                                          : stockStatus === 'limited'
                                          ? 'text-amber-400'
                                          : 'text-rose-400'
                                      }`}
                                    />
                                    <button
                                      type="button"
                                      disabled={isReadOnly || savingStockId === prod.id}
                                      onClick={() =>
                                        handleUpdateStock(
                                          prod.id,
                                          prod.stock_quantity + 1
                                        )
                                      }
                                      aria-label={`Increase stock for ${prod.name_en}`}
                                      className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-800 bg-[#090C15] text-slate-300 hover:border-slate-700 hover:text-white disabled:opacity-35"
                                    >
                                      <Plus className="h-3 w-3" aria-hidden="true" />
                                    </button>
                                    {hasDraft && (
                                      <button
                                        type="button"
                                        disabled={isReadOnly || savingStockId === prod.id}
                                        onClick={() =>
                                          handleUpdateStock(prod.id, Number(draftVal))
                                        }
                                        aria-label={`Save stock for ${prod.name_en}`}
                                        className="inline-flex h-7 w-7 items-center justify-center rounded bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-40"
                                      >
                                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                                <td className="px-4 py-3 text-end">
                                  <div className="inline-flex items-center gap-1 font-mono text-slate-300 font-tabular">
                                    <span>{prod.sort_order}</span>
                                    <button
                                      type="button"
                                      disabled={isReadOnly || prodIdx <= 0}
                                      onClick={() => handleMoveProduct(prod, -1)}
                                      aria-label={`Move ${prod.name_en} up`}
                                      className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                                    >
                                      <ArrowUp className="h-3 w-3" aria-hidden="true" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={
                                        isReadOnly ||
                                        prodIdx === -1 ||
                                        prodIdx >= sortedProducts.length - 1
                                      }
                                      onClick={() => handleMoveProduct(prod, 1)}
                                      aria-label={`Move ${prod.name_en} down`}
                                      className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                                    >
                                      <ArrowDown className="h-3 w-3" aria-hidden="true" />
                                    </button>
                                  </div>
                                </td>
                                <td className="px-4 py-3">
                                  <button
                                    type="button"
                                    disabled={isReadOnly}
                                    onClick={() =>
                                      handleToggleProductActive(prod.id, prod.is_active)
                                    }
                                    className={`text-xs font-medium disabled:opacity-60 ${
                                      prod.is_active
                                        ? 'text-emerald-400 hover:text-emerald-300'
                                        : 'text-slate-500 hover:text-slate-300'
                                    }`}
                                  >
                                    {prod.is_active
                                      ? t.admin.products.active
                                      : t.admin.products.hidden}
                                  </button>
                                </td>
                                <td className="px-4 py-3 text-end">
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setProductModalState({
                                          open: true,
                                          editing: prod,
                                        })
                                      }
                                      aria-label={`${t.admin.products.editAction} ${prod.name_en}`}
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                                    >
                                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isReadOnly}
                                      onClick={() =>
                                        setPendingDelete({ type: 'product', item: prod })
                                      }
                                      aria-label={`${t.admin.products.deleteAction} ${prod.name_en}`}
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-35 disabled:hover:bg-transparent"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* CATEGORIES TAB */}
              {activeTab === 'categories' && (
                <div className="space-y-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <h1 className="text-xl font-bold text-white">
                      {t.admin.categories.heading}
                    </h1>
                  </div>

                  {/* Categories Mobile Cards (< 768px) */}
                  <div className="md:hidden space-y-3">
                    {sortedCategories.length === 0 ? (
                      <div className="rounded-xl border border-slate-800/80 bg-[#101524] px-4 py-10 text-center text-xs text-slate-400">
                        {t.admin.categories.empty}
                      </div>
                    ) : (
                      sortedCategories.map((cat, index) => (
                        <div
                          key={cat.id}
                          className="rounded-xl border border-slate-800/80 bg-[#101524] p-4 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 space-y-0.5">
                              <p className="text-sm font-semibold text-white break-words">
                                {cat.name_en}
                              </p>
                              <p className="text-xs text-slate-300 break-words">
                                {cat.name_ar}
                              </p>
                              <p className="font-mono text-[11px] text-slate-400 break-all">
                                {cat.slug}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={isReadOnly}
                              onClick={() =>
                                handleToggleCategoryActive(cat.id, cat.is_active)
                              }
                              className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold disabled:opacity-60 ${
                                cat.is_active
                                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                                  : 'border-slate-700 bg-slate-800/60 text-slate-400'
                              }`}
                            >
                              {cat.is_active
                                ? t.admin.products.active
                                : t.admin.products.hidden}
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                            <div className="inline-flex items-center gap-1 font-mono text-xs text-slate-300 font-tabular">
                              <span className="text-slate-500">{t.admin.categories.colOrder}:</span>
                              <span>{cat.sort_order}</span>
                              <button
                                type="button"
                                disabled={isReadOnly || index === 0}
                                onClick={() => handleMoveCategory(index, -1)}
                                aria-label={`Move ${cat.name_en} up`}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-[#090C15] text-slate-400 hover:text-white disabled:opacity-30"
                              >
                                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={
                                  isReadOnly || index === sortedCategories.length - 1
                                }
                                onClick={() => handleMoveCategory(index, 1)}
                                aria-label={`Move ${cat.name_en} down`}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-[#090C15] text-slate-400 hover:text-white disabled:opacity-30"
                              >
                                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>

                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingCategory(cat)}
                                aria-label={`${t.admin.products.editAction} ${cat.name_en}`}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#090C15] text-slate-300 hover:border-indigo-500/40 hover:text-white"
                              >
                                <Pencil className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={isReadOnly}
                                onClick={() =>
                                  setPendingDelete({ type: 'category', item: cat })
                                }
                                aria-label={`${t.admin.products.deleteAction} ${cat.name_en}`}
                                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#090C15] text-slate-300 hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-35"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Categories Desktop Table (>= 768px) */}
                  <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-800/80 bg-[#101524]">
                    <table className="w-full text-start text-xs">
                      <thead className="border-b border-slate-800 bg-[#0D1220] text-slate-400">
                        <tr>
                          <th className="px-4 py-3 text-start font-semibold">
                            {t.admin.categories.colNameEn}
                          </th>
                          <th className="px-4 py-3 text-start font-semibold">
                            {t.admin.categories.colNameAr}
                          </th>
                          <th className="px-4 py-3 text-start font-semibold">
                            {t.admin.categories.colSlug}
                          </th>
                          <th className="px-4 py-3 text-end font-semibold">
                            {t.admin.categories.colOrder}
                          </th>
                          <th className="px-4 py-3 text-start font-semibold">
                            {t.admin.categories.colStatus}
                          </th>
                          <th className="px-4 py-3 text-end font-semibold">
                            {t.admin.categories.colActions}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {sortedCategories.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                              {t.admin.categories.empty}
                            </td>
                          </tr>
                        ) : (
                          sortedCategories.map((cat, index) => (
                            <tr key={cat.id} className="hover:bg-slate-800/30">
                              <td className="px-4 py-3 font-medium text-white">
                                {cat.name_en}
                              </td>
                              <td className="px-4 py-3 text-slate-200">{cat.name_ar}</td>
                              <td className="px-4 py-3 font-mono text-slate-400">
                                {cat.slug}
                              </td>
                              <td className="px-4 py-3 text-end">
                                <div className="inline-flex items-center gap-1.5 font-mono text-slate-300 font-tabular">
                                  <span>{cat.sort_order}</span>
                                  <button
                                    type="button"
                                    disabled={isReadOnly || index === 0}
                                    onClick={() => handleMoveCategory(index, -1)}
                                    aria-label={`Move ${cat.name_en} up`}
                                    className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                                  >
                                    <ArrowUp className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={
                                      isReadOnly || index === sortedCategories.length - 1
                                    }
                                    onClick={() => handleMoveCategory(index, 1)}
                                    aria-label={`Move ${cat.name_en} down`}
                                    className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                                  >
                                    <ArrowDown className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <button
                                  type="button"
                                  disabled={isReadOnly}
                                  onClick={() =>
                                    handleToggleCategoryActive(cat.id, cat.is_active)
                                  }
                                  className={`text-xs font-medium disabled:opacity-60 ${
                                    cat.is_active
                                      ? 'text-emerald-400 hover:text-emerald-300'
                                      : 'text-slate-500 hover:text-slate-300'
                                  }`}
                                >
                                  {cat.is_active
                                    ? t.admin.products.active
                                    : t.admin.products.hidden}
                                </button>
                              </td>
                              <td className="px-4 py-3 text-end">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => setEditingCategory(cat)}
                                    aria-label={`${t.admin.products.editAction} ${cat.name_en}`}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                                  >
                                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isReadOnly}
                                    onClick={() =>
                                      setPendingDelete({ type: 'category', item: cat })
                                    }
                                    aria-label={`${t.admin.products.deleteAction} ${cat.name_en}`}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-35 disabled:hover:bg-transparent"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* GIFT CENTER TAB */}
              {activeTab === 'gifts' && (
                <div className="space-y-5">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <h1 className="text-xl font-bold text-white">
                        {t.gifts.admin.heading}
                      </h1>
                      <p className="mt-1 text-xs text-slate-400">
                        {t.gifts.admin.subtitle}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto rounded-lg border border-slate-800 bg-[#0D1220] p-1 self-start">
                      <button
                        type="button"
                        onClick={() => setGiftSubTab('offers')}
                        className={`min-h-[40px] h-10 sm:h-8 rounded-md px-3.5 text-xs font-semibold transition-colors ${
                          giftSubTab === 'offers'
                            ? 'bg-indigo-600/20 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {t.gifts.admin.subTabOffers} ({giftData.offers.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setGiftSubTab('requests')}
                        className={`min-h-[40px] h-10 sm:h-8 rounded-md px-3.5 text-xs font-semibold transition-colors ${
                          giftSubTab === 'requests'
                            ? 'bg-indigo-600/20 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {t.gifts.admin.subTabRequests} ({giftData.requests.length})
                      </button>
                    </div>
                  </div>

                  {giftError && (
                    <div className="rounded-xl border border-rose-500/30 bg-rose-950/25 px-4 py-3 text-xs text-rose-200 flex items-center justify-between gap-4 break-words">
                      <span className="min-w-0 break-words">{giftError}</span>
                      <button
                        type="button"
                        onClick={() => setGiftError(null)}
                        className="inline-flex h-8 w-8 items-center justify-center text-rose-300 hover:text-white shrink-0"
                      >
                        ×
                      </button>
                    </div>
                  )}

                  {giftLoading ? (
                    <div className="space-y-3">
                      {Array.from({ length: 3 }).map((_, idx) => (
                        <div
                          key={idx}
                          className="h-16 animate-pulse rounded-xl border border-slate-800 bg-[#101524]"
                        />
                      ))}
                    </div>
                  ) : giftSubTab === 'offers' ? (
                    <AdminGiftOffers
                      offers={giftData.offers}
                      requests={giftData.requests}
                      readOnly={isReadOnly}
                      onSaveOffer={handleSaveGiftOffer}
                      onToggleActive={handleToggleGiftOfferActive}
                      onMoveOffer={handleMoveGiftOffer}
                      onDeleteOffer={handleDeleteGiftOffer}
                    />
                  ) : (
                    <AdminGiftRequests
                      offers={giftData.offers}
                      requests={giftData.requests}
                      adminNotesError={giftData.adminNotesError}
                      readOnly={isReadOnly}
                      onRefresh={loadGiftCenter}
                      onUpdateRequest={handleUpdateGiftRequest}
                    />
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Product Modal */}
      {productModalState.open && workspace && (
        <AdminProductModal
          categories={sortedCategories}
          initialProduct={productModalState.editing}
          defaultSortOrder={nextProductSortOrder}
          readOnly={isReadOnly}
          onClose={() => setProductModalState({ open: false, editing: null })}
          onSubmit={handleSaveProduct}
        />
      )}

      {/* Category Edit Modal */}
      {editingCategory && (
        <AdminCategoryModal
          category={editingCategory}
          readOnly={isReadOnly}
          onClose={() => setEditingCategory(null)}
          onSubmit={handleSaveCategory}
        />
      )}

      {/* Order Inspection & Update Modal */}
      {selectedOrder && (
        <AdminOrderModal
          order={selectedOrder}
          readOnly={isReadOnly}
          adminNotesError={workspace?.adminNotesError ?? null}
          onClose={() => setSelectedOrderId(null)}
          onSubmit={handleUpdateOrder}
        />
      )}

      {/* Delete Confirmation Dialog */}
      {pendingDelete && (
        <ConfirmDialog
          title={
            pendingDelete.type === 'product'
              ? t.admin.products.deleteConfirmTitle
              : t.admin.categories.deleteConfirmTitle
          }
          message={
            pendingDelete.type === 'product'
              ? `${t.admin.products.deleteConfirmMessage} (${pendingDelete.item.name_en})`
              : `${t.admin.categories.deleteConfirmMessage} (${pendingDelete.item.name_en})`
          }
          confirmLabel={t.admin.products.confirmDelete}
          cancelLabel={t.admin.products.cancel}
          busy={deleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => !deleting && setPendingDelete(null)}
        />
      )}
    </div>
  );
}
