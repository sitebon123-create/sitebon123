import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Globe, Menu, Send, User, X } from 'lucide-react';
import { STORE_CONFIG } from '../../config/store';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import { getCategories } from '../../services/catalogService';
import type { Category } from '../../types/database';
import { BrandLogo } from '../common/BrandLogo';

interface StoreLayoutProps {
  children: ReactNode;
}

export function StoreLayout({ children }: StoreLayoutProps) {
  const { user } = useAuth();
  const { lang, toggleLang, t } = useLanguage();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [announcementDismissed, setAnnouncementDismissed] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    let mounted = true;
    getCategories().then((catRes) => {
      if (!mounted) return;
      setCategories(catRes.data);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const announcementText =
    lang === 'ar'
      ? `اشتراكات رقمية موثقة تُسلّم مباشرة عبر تيليجرام الرسمي @${STORE_CONFIG.telegramHandle}.`
      : `Verified digital subscriptions fulfilled directly via @${STORE_CONFIG.telegramHandle} on Telegram.`;

  const navLinks = [
    { to: '/', label: t.nav.home, end: true },
    { to: '/products', label: t.nav.products, end: false },
    { to: '/contact', label: t.nav.contact, end: false },
    { to: '/admin', label: t.nav.admin, end: false },
  ];

  const telegramHref = STORE_CONFIG.telegramUrl;

  return (
    <div className="min-h-screen flex flex-col bg-[#090C15] text-slate-100">
      {/* Slim Dismissible Announcement Bar */}
      {!announcementDismissed && (
        <div className="border-b border-indigo-500/20 bg-gradient-to-r from-[#11162B] via-[#171A38] to-[#11162B]">
          <div className="mx-auto flex max-w-7xl items-start sm:items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
            <p className="min-w-0 flex-1 text-xs leading-relaxed font-medium text-slate-200">
              {announcementText}
            </p>
            <button
              type="button"
              onClick={() => setAnnouncementDismissed(true)}
              aria-label={t.nav.closeMenu}
              className="shrink-0 rounded p-1.5 text-slate-400 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-indigo-400"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Clean 3-Zone Top Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#090C15]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 sm:gap-4 lg:gap-8 px-3.5 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to="/"
            className="min-w-0 shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-400"
          >
            <BrandLogo />
          </Link>

          {/* Zone 2: Primary Text Navigation */}
          <nav
            aria-label="Main navigation"
            className="hidden md:flex items-center gap-7"
          >
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    isActive
                      ? 'text-white after:absolute after:inset-x-0 after:-bottom-[21px] after:h-[2px] after:bg-gradient-to-r after:from-indigo-500 after:to-violet-500'
                      : 'text-slate-400 hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Language Switcher, Account Entry & Primary Action */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-800 bg-[#101524] px-2.5 sm:px-3 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0 transition-colors hover:border-slate-700 hover:text-white focus-visible:outline-2 focus-visible:outline-indigo-400"
              aria-label="Switch language"
            >
              <Globe className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
              <span>{t.nav.switchLanguage}</span>
            </button>

            <Link
              to={user ? '/account' : '/account/login'}
              className="hidden sm:inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-800 bg-[#101524] px-3.5 text-xs font-medium text-slate-200 whitespace-nowrap shrink-0 transition-colors hover:border-indigo-500/50 hover:text-white focus-visible:outline-2 focus-visible:outline-indigo-400"
            >
              <User className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
              <span>{user ? t.nav.account : t.nav.signIn}</span>
            </Link>

            <a
              href={telegramHref}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex h-10 items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-all duration-150 hover:from-indigo-500 hover:to-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.nav.orderTelegram}</span>
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? t.nav.closeMenu : t.nav.openMenu}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-800 bg-[#101524] text-slate-200 md:hidden focus-visible:outline-2 focus-visible:outline-indigo-400"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Navigation */}
        {mobileMenuOpen && (
          <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-slate-800/80 bg-[#0D1220] md:hidden">
            <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4">
              {navLinks.slice(0, 2).map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex min-h-[44px] items-center rounded-lg px-3.5 py-2.5 text-sm font-medium text-start transition-colors ${
                      isActive
                        ? 'bg-indigo-600/15 text-white'
                        : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}

              <div className="my-1.5 border-t border-slate-800/70 pt-1.5 flex flex-col gap-1">
                {user ? (
                  <>
                    <NavLink
                      to="/account"
                      end
                      className={({ isActive }) =>
                        `flex min-h-[44px] items-center rounded-lg px-3.5 py-2.5 text-sm font-medium text-start transition-colors ${
                          isActive
                            ? 'bg-indigo-600/15 text-white'
                            : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                        }`
                      }
                    >
                      {t.nav.account}
                    </NavLink>
                    <NavLink
                      to="/account/orders"
                      className={({ isActive }) =>
                        `flex min-h-[44px] items-center rounded-lg px-3.5 py-2.5 text-sm font-medium text-start transition-colors ${
                          isActive
                            ? 'bg-indigo-600/15 text-white'
                            : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                        }`
                      }
                    >
                      {t.nav.myOrders}
                    </NavLink>
                    <NavLink
                      to="/account/gifts"
                      className={({ isActive }) =>
                        `flex min-h-[44px] items-center rounded-lg px-3.5 py-2.5 text-sm font-medium text-start transition-colors ${
                          isActive
                            ? 'bg-indigo-600/15 text-white'
                            : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                        }`
                      }
                    >
                      {t.nav.myGifts}
                    </NavLink>
                  </>
                ) : (
                  <>
                    <NavLink
                      to="/account/login"
                      className={({ isActive }) =>
                        `flex min-h-[44px] items-center rounded-lg px-3.5 py-2.5 text-sm font-medium text-start transition-colors ${
                          isActive
                            ? 'bg-indigo-600/15 text-white'
                            : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                        }`
                      }
                    >
                      {t.nav.signIn}
                    </NavLink>
                    <NavLink
                      to="/account/register"
                      className={({ isActive }) =>
                        `flex min-h-[44px] items-center rounded-lg px-3.5 py-2.5 text-sm font-medium text-start transition-colors ${
                          isActive
                            ? 'bg-indigo-600/15 text-white'
                            : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                        }`
                      }
                    >
                      {t.nav.register}
                    </NavLink>
                  </>
                )}
              </div>

              <div className="my-1.5 border-t border-slate-800/70 pt-1.5 flex flex-col gap-1">
                {navLinks.slice(2).map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex min-h-[44px] items-center rounded-lg px-3.5 py-2.5 text-sm font-medium text-start transition-colors ${
                        isActive
                          ? 'bg-indigo-600/15 text-white'
                          : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>

              <a
                href={telegramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex min-h-[44px] h-11 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-sm font-semibold text-white"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{t.nav.orderTelegram}</span>
              </a>
            </div>
          </div>
        )}
      </header>

      {/* Transparent Local Preview Indicator (only when Supabase is unconfigured) */}
      {!isSupabaseConfigured && (
        <div className="border-b border-amber-500/20 bg-[#13111E]">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center gap-2 text-slate-300">
              <span className="font-semibold text-amber-300">{t.previewNotice.label}</span>
              <span aria-hidden="true" className="text-slate-600">
                /
              </span>
              <span>{t.previewNotice.description}</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0">{children}</main>

      {/* Commercial Footer */}
      <footer className="mt-14 sm:mt-20 border-t border-slate-800/80 bg-[#0B0F1A]">
        <div className="mx-auto max-w-7xl px-4 py-10 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-10 md:grid-cols-12">
            {/* Brand Column */}
            <div className="sm:col-span-2 md:col-span-4 space-y-4">
              <BrandLogo />
              <p className="max-w-sm text-sm leading-relaxed text-slate-400">
                {t.footer.description}
              </p>
              <p className="text-xs text-slate-500">{t.footer.manualFulfillmentNote}</p>
            </div>

            {/* Marketplace Links */}
            <div className="md:col-span-2 space-y-3">
              <h3 className="text-sm font-semibold text-white">
                {t.footer.marketplaceHeading}
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-400">
                <li>
                  <Link to="/" className="inline-block py-0.5 transition-colors hover:text-white">
                    {t.nav.home}
                  </Link>
                </li>
                <li>
                  <Link to="/products" className="transition-colors hover:text-white">
                    {t.nav.products}
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="transition-colors hover:text-white">
                    {t.nav.contact}
                  </Link>
                </li>
                <li>
                  <Link
                    to={user ? '/account' : '/account/login'}
                    className="transition-colors hover:text-white"
                  >
                    {user ? t.nav.account : t.nav.signIn}
                  </Link>
                </li>
                <li>
                  <Link
                    to={user ? '/account/orders' : '/account/register'}
                    className="transition-colors hover:text-white"
                  >
                    {user ? t.nav.myOrders : t.nav.register}
                  </Link>
                </li>
                {user && (
                  <li>
                    <Link
                      to="/account/gifts"
                      className="transition-colors hover:text-white"
                    >
                      {t.nav.myGifts}
                    </Link>
                  </li>
                )}
                <li>
                  <Link to="/admin" className="transition-colors hover:text-white">
                    {t.nav.admin}
                  </Link>
                </li>
              </ul>
            </div>

            {/* Categories Links */}
            <div className="md:col-span-3 space-y-3">
              <h3 className="text-sm font-semibold text-white">
                {t.footer.categoriesHeading}
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-400">
                {categories.map((cat) => (
                  <li key={cat.id}>
                    <Link
                      to={`/products?category=${encodeURIComponent(cat.slug)}`}
                      className="transition-colors hover:text-white"
                    >
                      {lang === 'ar' ? cat.name_ar : cat.name_en}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Support Column */}
            <div className="md:col-span-3 space-y-3">
              <h3 className="text-sm font-semibold text-white">
                {t.footer.supportHeading}
              </h3>
              <div className="space-y-2 text-sm text-slate-400">
                <p>
                  {t.footer.officialTelegram}:{' '}
                  <a
                    href={telegramHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-indigo-400 transition-colors hover:text-indigo-300"
                  >
                    @{STORE_CONFIG.telegramHandle}
                  </a>
                </p>
                <p className="text-xs leading-relaxed text-slate-500">
                  {lang === 'ar'
                    ? 'يومياً من 09:00 صباحاً حتى 11:00 مساءً بتوقيت UTC'
                    : 'Daily, 09:00 – 23:00 UTC'}
                </p>
              </div>
              <div className="pt-2">
                <a
                  href={telegramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] h-11 sm:h-10 w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-slate-700/80 bg-[#11172A] px-4 text-xs font-semibold text-white transition-colors hover:border-indigo-500/60 hover:bg-[#161E35]"
                >
                  <Send className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                  <span>{t.nav.orderTelegram}</span>
                </a>
              </div>
            </div>
          </div>

          <div className="mt-10 sm:mt-12 flex flex-col items-start justify-between gap-4 border-t border-slate-800/70 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
            <p>
              © {new Date().getFullYear()} {STORE_CONFIG.brandName}. {t.footer.rightsReserved}
            </p>
            <button
              type="button"
              onClick={toggleLang}
              className="min-h-[36px] text-slate-400 transition-colors hover:text-white"
            >
              {t.nav.switchLanguage}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
