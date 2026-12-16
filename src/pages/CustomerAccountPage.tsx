import { useEffect, useState, type FormEvent } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { CheckCircle2, Gift, LogOut, Package, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  getMyCustomerProfile,
  updateMyCustomerProfile,
} from '../services/customerService';
import type { CustomerProfile } from '../types/database';

export function CustomerAccountPage() {
  const { user, signOut } = useAuth();
  const { lang, t } = useLanguage();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);

    getMyCustomerProfile().then((res) => {
      if (!mounted) return;
      if (res.error) {
        setError(res.error);
      }
      if (res.data) {
        setProfile(res.data);
        setFullName(res.data.full_name ?? '');
        setPhone(res.data.phone ?? '');
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedNotice(false);

    const res = await updateMyCustomerProfile({
      full_name: fullName,
      phone,
    });

    setSaving(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    if (res.data) {
      setProfile(res.data);
      setFullName(res.data.full_name ?? '');
      setPhone(res.data.phone ?? '');
    }
    setSavedNotice(true);
  }

  async function handleSignOut() {
    await signOut();
    navigate('/', { replace: true });
  }

  const formattedCreatedAt = profile?.created_at
    ? new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }).format(new Date(profile.created_at))
    : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-7 sm:py-10 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
      {/* Header & Account Sub-Navigation */}
      <div className="flex flex-col gap-4 border-b border-slate-800/80 pb-5 sm:pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {t.account.title}
          </h1>
          <p className="text-sm text-slate-400">{t.account.subtitle}</p>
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

      {/* Profile Form Card */}
      <div className="grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-2.5 sm:space-y-3">
          <h2 className="text-lg font-semibold text-white">
            {t.account.profileHeading}
          </h2>
          <p className="text-sm leading-relaxed text-slate-400">
            {t.account.profileSubtitle}
          </p>
          {formattedCreatedAt && (
            <div className="pt-1 sm:pt-2 text-xs text-slate-500">
              <span>{t.account.memberSinceLabel}: </span>
              <span className="font-mono text-slate-300">{formattedCreatedAt}</span>
            </div>
          )}
        </div>

        <div className="min-w-0 lg:col-span-8">
          <div className="rounded-2xl border border-slate-800/80 bg-[#101524] p-5 sm:p-7 space-y-5">
            {error && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
                {error}
              </div>
            )}

            {savedNotice && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/25 px-4 py-3 text-xs text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.account.profileSavedNotice}</span>
              </div>
            )}

            {loading ? (
              <div className="space-y-4">
                <div className="h-11 animate-pulse rounded-lg bg-slate-800/60" />
                <div className="h-11 animate-pulse rounded-lg bg-slate-800/60" />
                <div className="h-11 animate-pulse rounded-lg bg-slate-800/60" />
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                    <label
                      htmlFor="profile-email"
                      className="block text-xs font-semibold text-slate-300"
                    >
                      {t.account.accountEmailLabel}
                    </label>
                    <span className="text-[11px] text-slate-500">
                      {t.account.accountEmailHint}
                    </span>
                  </div>
                  <input
                    id="profile-email"
                    type="email"
                    value={user?.email ?? ''}
                    readOnly
                    disabled
                    className="h-11 w-full rounded-lg border border-slate-800/70 bg-[#090C15]/70 px-3.5 font-mono text-base sm:text-sm text-slate-400 cursor-not-allowed"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="profile-fullname"
                    className="block text-xs font-semibold text-slate-300"
                  >
                    {t.account.fullNameLabel}
                  </label>
                  <input
                    id="profile-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      setSavedNotice(false);
                    }}
                    className="h-11 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                    <label
                      htmlFor="profile-phone"
                      className="block text-xs font-semibold text-slate-300"
                    >
                      {t.account.phoneLabel}
                    </label>
                    <span className="text-[11px] text-slate-500">
                      {t.account.phoneOptionalHint}
                    </span>
                  </div>
                  <input
                    id="profile-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      setSavedNotice(false);
                    }}
                    className="h-11 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="flex justify-end border-t border-slate-800/80 pt-5">
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex min-h-[44px] h-11 w-full sm:w-auto items-center justify-center rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-6 text-sm font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60"
                  >
                    {saving ? t.account.savingProfile : t.account.saveProfileButton}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
