import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  FolderKanban,
  Globe,
  LayoutDashboard,
  LogOut,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShoppingBag,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { formatCurrency } from '../config/store';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  isSupabaseConfigured,
  testSupabaseConnection,
  type ConnectionTestResult,
} from '../lib/supabase';
import {
  createAdminCategory,
  createAdminProduct,
  deleteAdminCategory,
  deleteAdminProduct,
  getAdminWorkspaceData,
  toggleCategoryActiveStatus,
  toggleProductActiveStatus,
  updateAdminCategory,
  updateAdminProduct,
  updateAdminStoreSettings,
  updateCategoryDisplayOrder,
  type AdminOverviewData,
} from '../services/adminService';
import type {
  Category,
  CategoryMutationInput,
  Language,
  Product,
  ProductMutationInput,
} from '../types/database';
import { AdminAuthGate } from '../components/admin/AdminAuthGate';
import { AdminCategoryModal } from '../components/admin/AdminCategoryModal';
import { AdminProductModal } from '../components/admin/AdminProductModal';
import { BrandLogo } from '../components/common/BrandLogo';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ProductImage } from '../components/common/ProductImage';

type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'settings';

export function AdminPage() {
  const { user, isAdmin, loading: authLoading, signOut } = useAuth();
  const { lang, isRtl, toggleLang, t } = useLanguage();

  const [readOnlyPreview, setReadOnlyPreview] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [workspace, setWorkspace] = useState<AdminOverviewData | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  // Filters
  const [productFilter, setProductFilter] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('all');

  // Modals & Confirmation state
  const [productModalState, setProductModalState] = useState<{
    open: boolean;
    editing: Product | null;
  }>({ open: false, editing: null });

  const [categoryModalState, setCategoryModalState] = useState<{
    open: boolean;
    editing: Category | null;
  }>({ open: false, editing: null });

  const [pendingDelete, setPendingDelete] = useState<
    | { type: 'product'; item: Product }
    | { type: 'category'; item: Category }
    | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  // Live Supabase connectivity check
  const [testingConn, setTestingConn] = useState(false);
  const [connResult, setConnResult] = useState<ConnectionTestResult | null>(null);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState({
    store_name: 'BuraqFlow',
    telegram_handle: 'BURAQFLOW',
    announcement_en: '',
    announcement_ar: '',
    default_currency: 'USD',
    default_language: 'en' as Language,
  });
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null);

  const canRenderDashboard =
    (isSupabaseConfigured && isAdmin) || (!isSupabaseConfigured && readOnlyPreview);
  const isReadOnly = !isSupabaseConfigured || !isAdmin;

  const loadWorkspace = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    const res = await getAdminWorkspaceData();
    if (res.error) {
      setDataError(res.error);
    }
    setWorkspace(res.data);
    setSettingsForm({
      store_name: res.data.settings.store_name,
      telegram_handle: res.data.settings.telegram_handle,
      announcement_en: res.data.settings.announcement_en,
      announcement_ar: res.data.settings.announcement_ar,
      default_currency: res.data.settings.default_currency,
      default_language: res.data.settings.default_language ?? 'en',
    });
    setLoadingData(false);
  }, []);

  useEffect(() => {
    if (canRenderDashboard) {
      loadWorkspace();
    }
  }, [canRenderDashboard, loadWorkspace]);

  const filteredProducts = useMemo(() => {
    if (!workspace) return [];
    const q = productFilter.trim().toLowerCase();
    return workspace.products.filter((p) => {
      const matchesCat =
        productCategoryFilter === 'all' || p.category_id === productCategoryFilter;
      const matchesText =
        !q ||
        p.name_en.toLowerCase().includes(q) ||
        p.name_ar.toLowerCase().includes(q) ||
        (p.sku?.toLowerCase().includes(q) ?? false);
      return matchesCat && matchesText;
    });
  }, [workspace, productFilter, productCategoryFilter]);

  if (!canRenderDashboard) {
    return (
      <AdminAuthGate onEnterReadOnlyPreview={() => setReadOnlyPreview(true)} />
    );
  }

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: t.admin.tabs.overview, icon: LayoutDashboard },
    { id: 'products', label: t.admin.tabs.products, icon: Package },
    { id: 'categories', label: t.admin.tabs.categories, icon: FolderKanban },
    { id: 'orders', label: t.admin.tabs.orders, icon: ShoppingBag },
    { id: 'customers', label: t.admin.tabs.customers, icon: Users },
    { id: 'settings', label: t.admin.tabs.settings, icon: Settings },
  ];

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
    const res = await toggleProductActiveStatus(productId, !currentActive);
    if (res.error) {
      setDataError(res.error);
    } else {
      await loadWorkspace();
    }
  }

  async function handleSaveCategory(input: CategoryMutationInput, categoryId?: string) {
    const res = categoryId
      ? await updateAdminCategory(categoryId, input)
      : await createAdminCategory(input);
    if (!res.error) {
      await loadWorkspace();
    }
    return res;
  }

  async function handleToggleCategoryActive(categoryId: string, currentActive: boolean) {
    if (isReadOnly) return;
    const res = await toggleCategoryActiveStatus(categoryId, !currentActive);
    if (res.error) {
      setDataError(res.error);
    } else {
      await loadWorkspace();
    }
  }

  async function handleMoveCategory(index: number, direction: -1 | 1) {
    if (isReadOnly || !workspace) return;
    const sorted = [...workspace.categories].sort(
      (a, b) => a.display_order - b.display_order
    );
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sorted.length) return;

    const current = sorted[index];
    const swapWith = sorted[targetIndex];

    const [resA, resB] = await Promise.all([
      updateCategoryDisplayOrder(current.id, swapWith.display_order),
      updateCategoryDisplayOrder(swapWith.id, current.display_order),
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
        pendingDelete.item.image_path || pendingDelete.item.image_url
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

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    if (isReadOnly) return;
    setSettingsSavedMsg(null);
    setDataError(null);
    const res = await updateAdminStoreSettings(settingsForm);
    if (res.error) {
      setDataError(res.error);
    } else {
      setSettingsSavedMsg(t.admin.settings.savedNotice);
      await loadWorkspace();
    }
  }

  const activeTabLabel = navItems.find((n) => n.id === activeTab)?.label ?? '';
  const sortedCategories = workspace
    ? [...workspace.categories].sort((a, b) => a.display_order - b.display_order)
    : [];

  return (
    <div className="min-h-screen bg-[#090C15] text-slate-100 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full border-b border-slate-800/80 bg-[#0B0F1A] lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-e flex flex-col">
        <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800/80">
          <Link to="/" className="focus-visible:outline-2 focus-visible:outline-indigo-400">
            <BrandLogo />
          </Link>
        </div>

        <nav
          aria-label="Admin sections"
          className="flex gap-1 overflow-x-auto p-3 lg:flex-col lg:overflow-visible"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex h-10 items-center gap-3 rounded-lg px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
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
              onClick={() => setReadOnlyPreview(false)}
              className="flex h-9 w-full items-center gap-2 rounded-lg px-3 text-xs font-medium text-amber-300 hover:bg-slate-800/60"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.admin.exitPreviewMode}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => signOut()}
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
        <header className="flex h-16 items-center justify-between gap-4 border-b border-slate-800/80 bg-[#0B0F1A]/90 px-5 sm:px-8">
          <div className="flex items-center gap-2 text-xs sm:text-sm truncate">
            <span className="text-slate-500">{t.admin.title}</span>
            <span aria-hidden="true" className="text-slate-700">
              /
            </span>
            <span className="font-semibold text-white truncate">{activeTabLabel}</span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {user?.email && (
              <span className="hidden md:inline font-mono text-xs text-slate-400">
                {user.email}
              </span>
            )}
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-[#101524] px-3 text-xs font-medium text-slate-200 hover:border-slate-700"
            >
              <Globe className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
              <span>{t.nav.switchLanguage}</span>
            </button>
            <Link
              to="/"
              className="inline-flex lg:hidden h-9 items-center rounded-lg border border-slate-800 bg-[#101524] px-3 text-xs font-medium text-slate-300"
            >
              {t.admin.backToStore}
            </Link>
          </div>
        </header>

        {/* Read-Only Preview Banner */}
        {isReadOnly && (
          <div className="border-b border-amber-500/20 bg-[#15121F] px-5 py-2.5 text-xs sm:px-8">
            <span className="font-semibold text-amber-300">
              {t.admin.previewBannerTitle}
            </span>
            <span className="mx-2 text-slate-600">/</span>
            <span className="text-slate-300">{t.admin.previewBannerText}</span>
          </div>
        )}

        {/* Content Container */}
        <main className="flex-1 p-5 sm:p-8 space-y-8">
          {dataError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-950/25 px-4 py-3 text-xs text-rose-200">
              {dataError}
            </div>
          )}

          {loadingData || authLoading || !workspace ? (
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
                        {t.admin.metrics.activeCategories}
                      </p>
                      <p className="font-mono text-2xl font-bold text-white font-tabular">
                        {workspace.categories.filter((c) => c.is_active).length}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-800/80 bg-[#101524] p-5 space-y-2">
                      <p className="text-xs text-slate-400">
                        {t.admin.metrics.recordedOrders}
                      </p>
                      <p className="font-mono text-2xl font-bold text-white font-tabular">
                        {workspace.orders.length}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-800/80 bg-[#101524] p-5 space-y-2">
                      <p className="text-xs text-slate-400">
                        {t.admin.metrics.registeredCustomers}
                      </p>
                      <p className="font-mono text-2xl font-bold text-white font-tabular">
                        {workspace.customers.length}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* Runtime Context & Live Connection Check */}
                    <div className="rounded-xl border border-slate-800/80 bg-[#101524] p-6 lg:col-span-5 space-y-5">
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
                          className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-700 bg-[#151C30] px-3.5 text-xs font-semibold text-white transition-colors hover:border-indigo-500/50 disabled:opacity-50"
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
                            className={`rounded-lg border p-3 text-xs space-y-1 ${
                              connResult.ok
                                ? 'border-emerald-500/30 bg-emerald-950/20 text-emerald-200'
                                : 'border-rose-500/30 bg-rose-950/20 text-rose-200'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 font-semibold">
                              {connResult.ok ? (
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              <span>
                                {connResult.ok
                                  ? `${t.admin.connection.connected} (${connResult.latencyMs}ms)`
                                  : t.admin.connection.failed}
                              </span>
                            </div>
                            {connResult.error && (
                              <p className="text-[11px] opacity-90">{connResult.error}</p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Future Compatibility Roadmap */}
                    <div className="rounded-xl border border-slate-800/80 bg-[#101524] p-6 lg:col-span-7 space-y-4">
                      <div>
                        <h2 className="text-base font-semibold text-white">
                          {t.admin.overview.roadmapTitle}
                        </h2>
                        <p className="mt-1 text-xs text-slate-400">
                          {t.admin.overview.roadmapSubtitle}
                        </p>
                      </div>

                      <div className="divide-y divide-slate-800/80 text-xs">
                        {t.admin.overview.roadmapItems.map((item) => (
                          <div
                            key={item.name}
                            className="flex items-center justify-between gap-4 py-3"
                          >
                            <span className="text-slate-200">{item.name}</span>
                            <span className="font-mono text-indigo-300 whitespace-nowrap">
                              {item.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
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
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="relative">
                        <Search
                          className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-slate-500"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={productFilter}
                          onChange={(e) => setProductFilter(e.target.value)}
                          placeholder={t.admin.products.searchPlaceholder}
                          className="h-10 rounded-lg border border-slate-800 bg-[#101524] ps-9 pe-3 text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>

                      <select
                        value={productCategoryFilter}
                        onChange={(e) => setProductCategoryFilter(e.target.value)}
                        aria-label={t.admin.products.colCategory}
                        className="h-10 rounded-lg border border-slate-800 bg-[#101524] px-3 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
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
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:from-indigo-500 hover:to-violet-500"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>{t.admin.products.addButton}</span>
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-800/80 bg-[#101524]">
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
                            {t.admin.products.colDuration}
                          </th>
                          <th className="px-4 py-3 text-start font-semibold">
                            {t.admin.products.colStock}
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
                          filteredProducts.map((prod) => (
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
                                    <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500">
                                      <span>{prod.sku || prod.slug}</span>
                                      {prod.is_featured && (
                                        <>
                                          <span aria-hidden="true">·</span>
                                          <span className="text-indigo-300">
                                            {t.catalog.featuredLabel}
                                          </span>
                                        </>
                                      )}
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
                              <td className="px-4 py-3 text-end font-mono font-tabular">
                                <div className="text-white">
                                  {formatCurrency(prod.price)}
                                </div>
                                {prod.compare_at_price &&
                                  prod.compare_at_price > prod.price && (
                                    <div className="text-[11px] text-slate-500 line-through">
                                      {formatCurrency(prod.compare_at_price)}
                                    </div>
                                  )}
                              </td>
                              <td className="px-4 py-3 text-slate-300">{prod.duration}</td>
                              <td className="px-4 py-3">
                                <span
                                  className={
                                    prod.stock_status === 'in_stock'
                                      ? 'text-emerald-400'
                                      : prod.stock_status === 'limited'
                                      ? 'text-amber-400'
                                      : 'text-rose-400'
                                  }
                                >
                                  {prod.stock_status === 'in_stock'
                                    ? t.catalog.stockInStock
                                    : prod.stock_status === 'limited'
                                    ? t.catalog.stockLimited
                                    : t.catalog.stockOutOfStock}
                                </span>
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
                          ))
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
                    <button
                      type="button"
                      onClick={() =>
                        setCategoryModalState({ open: true, editing: null })
                      }
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:from-indigo-500 hover:to-violet-500"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>{t.admin.categories.addButton}</span>
                    </button>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-800/80 bg-[#101524]">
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
                                  <span>{cat.display_order}</span>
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
                                    onClick={() =>
                                      setCategoryModalState({
                                        open: true,
                                        editing: cat,
                                      })
                                    }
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

              {/* ORDERS TAB */}
              {activeTab === 'orders' && (
                <div className="space-y-5">
                  <div>
                    <h1 className="text-xl font-bold text-white">
                      {t.admin.orders.heading}
                    </h1>
                    <p className="mt-1 text-xs text-slate-400">
                      {t.admin.orders.subtitle}
                    </p>
                  </div>

                  {workspace.orders.length === 0 ? (
                    <div className="rounded-xl border border-slate-800/80 bg-[#101524] px-6 py-14 text-center">
                      <h2 className="text-base font-semibold text-white">
                        {t.admin.orders.emptyTitle}
                      </h2>
                      <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-slate-400">
                        {t.admin.orders.emptyDescription}
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-slate-800/80 bg-[#101524]">
                      <table className="w-full text-start text-xs">
                        <thead className="border-b border-slate-800 bg-[#0D1220] text-slate-400">
                          <tr>
                            <th className="px-4 py-3 text-start font-semibold">
                              {t.admin.orders.colOrderNumber}
                            </th>
                            <th className="px-4 py-3 text-start font-semibold">
                              {t.admin.orders.colCustomer}
                            </th>
                            <th className="px-4 py-3 text-start font-semibold">
                              {t.admin.orders.colChannel}
                            </th>
                            <th className="px-4 py-3 text-start font-semibold">
                              {t.admin.orders.colPayment}
                            </th>
                            <th className="px-4 py-3 text-end font-semibold">
                              {t.admin.orders.colTotal}
                            </th>
                            <th className="px-4 py-3 text-start font-semibold">
                              {t.admin.orders.colStatus}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {workspace.orders.map((ord) => (
                            <tr key={ord.id} className="hover:bg-slate-800/30">
                              <td className="px-4 py-3 font-mono text-white">
                                {ord.order_number}
                              </td>
                              <td className="px-4 py-3 text-slate-300">
                                {ord.telegram_handle || '—'}
                              </td>
                              <td className="px-4 py-3 font-mono text-slate-400">
                                {ord.fulfillment_channel}
                              </td>
                              <td className="px-4 py-3 font-mono text-slate-400">
                                {ord.payment_method}
                              </td>
                              <td className="px-4 py-3 text-end font-mono text-white font-tabular">
                                {formatCurrency(ord.total_amount, ord.currency)}
                              </td>
                              <td className="px-4 py-3 font-mono text-indigo-300">
                                {ord.status}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* CUSTOMERS TAB */}
              {activeTab === 'customers' && (
                <div className="space-y-5">
                  <div>
                    <h1 className="text-xl font-bold text-white">
                      {t.admin.customers.heading}
                    </h1>
                    <p className="mt-1 text-xs text-slate-400">
                      {t.admin.customers.subtitle}
                    </p>
                  </div>

                  {workspace.customers.length === 0 ? (
                    <div className="rounded-xl border border-slate-800/80 bg-[#101524] px-6 py-14 text-center">
                      <h2 className="text-base font-semibold text-white">
                        {t.admin.customers.emptyTitle}
                      </h2>
                      <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-slate-400">
                        {t.admin.customers.emptyDescription}
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-slate-800/80 bg-[#101524]">
                      <table className="w-full text-start text-xs">
                        <thead className="border-b border-slate-800 bg-[#0D1220] text-slate-400">
                          <tr>
                            <th className="px-4 py-3 text-start font-semibold">
                              {t.admin.customers.colName}
                            </th>
                            <th className="px-4 py-3 text-start font-semibold">
                              {t.admin.customers.colTelegram}
                            </th>
                            <th className="px-4 py-3 text-start font-semibold">
                              {t.admin.customers.colEmail}
                            </th>
                            <th className="px-4 py-3 text-start font-semibold">
                              {t.admin.customers.colLanguage}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {workspace.customers.map((cust) => (
                            <tr key={cust.id} className="hover:bg-slate-800/30">
                              <td className="px-4 py-3 font-medium text-white">
                                {cust.full_name || '—'}
                              </td>
                              <td className="px-4 py-3 font-mono text-indigo-300">
                                {cust.telegram_username ? `@${cust.telegram_username}` : '—'}
                              </td>
                              <td className="px-4 py-3 text-slate-300">
                                {cust.email || '—'}
                              </td>
                              <td className="px-4 py-3 font-mono text-slate-400">
                                {cust.preferred_language}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* SETTINGS TAB */}
              {activeTab === 'settings' && (
                <div className="max-w-2xl space-y-8">
                  <div>
                    <h1 className="text-xl font-bold text-white">
                      {t.admin.settings.heading}
                    </h1>
                    <p className="mt-1 text-xs text-slate-400">
                      {t.admin.settings.subtitle}
                    </p>
                  </div>

                  {settingsSavedMsg && (
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/25 px-4 py-3 text-xs text-emerald-200">
                      {settingsSavedMsg}
                    </div>
                  )}

                  <form
                    onSubmit={handleSaveSettings}
                    className="rounded-xl border border-slate-800/80 bg-[#101524] p-6 space-y-4"
                  >
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-slate-300">
                          {t.admin.settings.storeName}
                        </label>
                        <input
                          type="text"
                          value={settingsForm.store_name}
                          onChange={(e) =>
                            setSettingsForm((s) => ({ ...s, store_name: e.target.value }))
                          }
                          disabled={isReadOnly}
                          className="h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 text-sm text-white disabled:opacity-60 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-slate-300">
                          {t.admin.settings.telegramHandle}
                        </label>
                        <input
                          type="text"
                          value={settingsForm.telegram_handle}
                          onChange={(e) =>
                            setSettingsForm((s) => ({
                              ...s,
                              telegram_handle: e.target.value,
                            }))
                          }
                          disabled={isReadOnly}
                          className="h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 font-mono text-sm text-white disabled:opacity-60 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-slate-300">
                          {t.admin.settings.currency}
                        </label>
                        <input
                          type="text"
                          value={settingsForm.default_currency}
                          onChange={(e) =>
                            setSettingsForm((s) => ({
                              ...s,
                              default_currency: e.target.value.toUpperCase().slice(0, 6),
                            }))
                          }
                          disabled={isReadOnly}
                          className="h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 font-mono text-sm text-white disabled:opacity-60 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-slate-300">
                          {t.admin.settings.defaultLanguage}
                        </label>
                        <select
                          value={settingsForm.default_language}
                          onChange={(e) =>
                            setSettingsForm((s) => ({
                              ...s,
                              default_language: e.target.value as Language,
                            }))
                          }
                          disabled={isReadOnly}
                          className="h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 text-sm text-white disabled:opacity-60 focus:border-indigo-500 focus:outline-none"
                        >
                          <option value="en">English (EN)</option>
                          <option value="ar">العربية (AR)</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-300">
                        {t.admin.settings.announcementEn}
                      </label>
                      <input
                        type="text"
                        value={settingsForm.announcement_en}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            announcement_en: e.target.value,
                          }))
                        }
                        disabled={isReadOnly}
                        className="h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 text-sm text-white disabled:opacity-60 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-slate-300">
                        {t.admin.settings.announcementAr}
                      </label>
                      <input
                        type="text"
                        dir="rtl"
                        value={settingsForm.announcement_ar}
                        onChange={(e) =>
                          setSettingsForm((s) => ({
                            ...s,
                            announcement_ar: e.target.value,
                          }))
                        }
                        disabled={isReadOnly}
                        className="h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 text-sm text-white disabled:opacity-60 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={isReadOnly}
                        className="h-10 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-xs font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50"
                      >
                        {t.admin.settings.saveSettings}
                      </button>
                    </div>
                  </form>

                  {/* Future Phase Feature Flags */}
                  <div className="rounded-xl border border-slate-800/80 bg-[#101524] p-6 space-y-4">
                    <h2 className="text-sm font-semibold text-white">
                      {t.admin.settings.futureFlagsTitle}
                    </h2>
                    <div className="divide-y divide-slate-800/80 text-xs">
                      <div className="flex items-center justify-between py-3">
                        <span className="text-slate-300">{t.admin.settings.usdtFlag}</span>
                        <span className="font-mono text-slate-500">
                          {t.admin.settings.plannedLabel}
                        </span>
                      </div>
                      <div className="flex items-center justify-between py-3">
                        <span className="text-slate-300">
                          {t.admin.settings.autoDeliveryFlag}
                        </span>
                        <span className="font-mono text-slate-500">
                          {t.admin.settings.plannedLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Create / Edit Product Modal */}
      {productModalState.open && workspace && (
        <AdminProductModal
          categories={sortedCategories}
          initialProduct={productModalState.editing}
          readOnly={isReadOnly}
          onClose={() => setProductModalState({ open: false, editing: null })}
          onSubmit={handleSaveProduct}
        />
      )}

      {/* Create / Edit Category Modal */}
      {categoryModalState.open && workspace && (
        <AdminCategoryModal
          initialCategory={categoryModalState.editing}
          defaultDisplayOrder={sortedCategories.length + 1}
          readOnly={isReadOnly}
          onClose={() => setCategoryModalState({ open: false, editing: null })}
          onSubmit={handleSaveCategory}
        />
      )}

      {/* Destructive Delete Confirmation Dialog */}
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
          onCancel={() => setPendingDelete(null)}
        />
      )}
    </div>
  );
}
