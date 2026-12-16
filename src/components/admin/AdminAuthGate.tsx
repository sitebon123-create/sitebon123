import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Database,
  Eye,
  Globe,
  Lock,
  LogOut,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { isSupabaseConfigured, supabaseEnv } from '../../lib/supabase';
import { BrandLogo } from '../common/BrandLogo';

interface AdminAuthGateProps {
  onEnterReadOnlyPreview?: () => void;
}

export function AdminAuthGate({ onEnterReadOnlyPreview }: AdminAuthGateProps) {
  const { user, isAdmin, loading, authError, signIn, signOut } = useAuth();
  const { isRtl, toggleLang, t } = useLanguage();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setSubmitting(true);
    setLocalError(null);
    const res = await signIn(email, password);
    setSubmitting(false);

    if (res.error) {
      setLocalError(res.error);
      return;
    }

    navigate('/admin', { replace: true });
  }

  function handleInspectPreview() {
    if (onEnterReadOnlyPreview) {
      onEnterReadOnlyPreview();
    } else {
      navigate('/admin?preview=1', { replace: true });
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#090C15] text-slate-100">
      {/* Top Minimal Header */}
      <header className="border-b border-slate-800/80 bg-[#0B0F1A]">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-3.5 sm:gap-4 sm:px-6">
          <Link to="/" className="inline-flex min-w-0 items-center gap-2 sm:gap-3">
            <BrandLogo />
          </Link>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex min-h-[40px] h-10 sm:h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-[#101524] px-2.5 sm:px-3 text-xs font-medium text-slate-200 hover:border-slate-700"
            >
              <Globe className="h-3.5 w-3.5 text-indigo-400 shrink-0" aria-hidden="true" />
              <span>{t.nav.switchLanguage}</span>
            </button>
            <Link
              to="/"
              className="inline-flex min-h-[40px] h-10 sm:h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-[#101524] px-2.5 sm:px-3 text-xs font-medium text-slate-300 hover:text-white"
            >
              <ArrowLeft
                className={`h-3.5 w-3.5 shrink-0 ${isRtl ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
              <span className="max-[359px]:hidden">{t.admin.backToStore}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Gate Card */}
      <main className="flex flex-1 items-center justify-center px-3.5 py-8 sm:px-4 sm:py-14">
        <div className="w-full max-w-md rounded-2xl border border-slate-800/80 bg-[#101524] p-5 sm:p-8 space-y-6">
          {!isSupabaseConfigured ? (
            /* Case 1: Supabase env vars missing */
            <>
              <div className="space-y-2">
                <Database className="h-7 w-7 text-amber-400" aria-hidden="true" />
                <h1 className="text-xl font-bold text-white">
                  {t.admin.notConfiguredTitle}
                </h1>
                <p className="text-sm leading-relaxed text-slate-400">
                  {t.admin.notConfiguredDescription}
                </p>
              </div>

              {supabaseEnv.issues.length > 0 && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-950/25 p-3 text-xs text-rose-200 space-y-1 break-words">
                  {supabaseEnv.issues.map((issue) => (
                    <p key={issue}>{issue}</p>
                  ))}
                </div>
              )}

              <div className="overflow-x-auto rounded-lg border border-slate-800 bg-[#090C15] p-3.5 sm:p-4 font-mono text-xs text-slate-300 space-y-1.5">
                <p className="text-slate-500"># .env.local</p>
                <p className="break-all">VITE_SUPABASE_URL=&quot;https://...supabase.co&quot;</p>
                <p className="break-all">VITE_SUPABASE_ANON_KEY=&quot;eyJ...&quot;</p>
              </div>

              <div className="space-y-3 pt-1">
                {!supabaseEnv.isProduction && (
                  <button
                    type="button"
                    onClick={handleInspectPreview}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-sm font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500"
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    <span>{t.admin.openPreviewMode}</span>
                  </button>
                )}
                <p className="text-xs leading-relaxed text-slate-500">
                  {t.admin.noPublicRegistration}
                </p>
              </div>
            </>
          ) : loading ? (
            <div className="py-10 text-center text-sm text-slate-400">
              {t.admin.signingIn}
            </div>
          ) : user && !isAdmin ? (
            /* Case 2: Authenticated user NOT in admin_users */
            <div className="space-y-5">
              <div className="space-y-2">
                <ShieldAlert className="h-7 w-7 text-rose-400" aria-hidden="true" />
                <h1 className="text-xl font-bold text-white">
                  {t.admin.unauthorizedTitle}
                </h1>
                <p className="text-sm leading-relaxed text-slate-400">
                  {t.admin.unauthorizedDescription}
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-[#090C15] px-4 py-3 text-xs text-slate-300 space-y-1">
                <div>
                  <span className="text-slate-500">Account: </span>
                  <span className="font-mono break-all">{user.email}</span>
                </div>
                <div>
                  <span className="text-slate-500">Status: </span>
                  <span className="font-mono text-rose-400">not in admin_users</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => signOut()}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#151C30] text-sm font-semibold text-white hover:bg-[#1B243D]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{t.admin.signOut}</span>
              </button>
            </div>
          ) : (
            /* Case 3: Live Supabase Admin Sign-In Form (No Public Signup) */
            <>
              <div className="space-y-2">
                <Lock className="h-6 w-6 text-indigo-400" aria-hidden="true" />
                <h1 className="text-xl font-bold text-white">{t.admin.loginTitle}</h1>
                <p className="text-sm leading-relaxed text-slate-400">
                  {t.admin.loginSubtitle}
                </p>
              </div>

              {(localError || authError) && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200 break-words">
                  {localError || authError}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-email"
                    className="block text-xs font-semibold text-slate-300"
                  >
                    {t.admin.emailLabel}
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-11 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-base sm:text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-password"
                    className="block text-xs font-semibold text-slate-300"
                  >
                    {t.admin.passwordLabel}
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-base sm:text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-sm font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60"
                >
                  {submitting ? t.admin.signingIn : t.admin.signInButton}
                </button>
              </form>

              <p className="border-t border-slate-800/80 pt-4 text-xs leading-relaxed text-slate-500">
                {t.admin.noPublicRegistration}
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
