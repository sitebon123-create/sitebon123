import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Database, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { sanitizeInternalRedirect } from '../services/customerService';

export function CustomerLoginPage() {
  const { user, loading, signInCustomer } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const rawRedirect = searchParams.get('redirect');
  const redirectTarget = sanitizeInternalRedirect(rawRedirect, '/account');
  const hasProductRedirect = Boolean(rawRedirect && rawRedirect.startsWith('/products/'));

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isSupabaseConfigured && !loading && user) {
    return <Navigate to={redirectTarget} replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setSubmitting(true);
    setError(null);

    const res = await signInCustomer(email, password);
    setSubmitting(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    navigate(redirectTarget, { replace: true });
  }

  const registerHref = rawRedirect
    ? `/account/register?redirect=${encodeURIComponent(redirectTarget)}`
    : '/account/register';

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-2xl border border-slate-800/80 bg-[#101524] p-7 sm:p-8 space-y-6">
        {!isSupabaseConfigured ? (
          <div className="space-y-3">
            <Database className="h-7 w-7 text-amber-400" aria-hidden="true" />
            <h1 className="text-xl font-bold text-white">
              {t.account.notConfiguredTitle}
            </h1>
            <p className="text-sm leading-relaxed text-slate-400">
              {t.account.notConfiguredBody}
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <Lock className="h-6 w-6 text-indigo-400" aria-hidden="true" />
              <h1 className="text-2xl font-bold tracking-tight text-white">
                {t.account.loginTitle}
              </h1>
              <p className="text-sm leading-relaxed text-slate-400">
                {t.account.loginSubtitle}
              </p>
            </div>

            {hasProductRedirect && (
              <div className="rounded-lg border border-indigo-500/30 bg-indigo-950/25 px-4 py-3 text-xs text-indigo-200">
                {t.account.redirectNotice}
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="customer-login-email"
                  className="block text-xs font-semibold text-slate-300"
                >
                  {t.account.emailLabel}
                </label>
                <input
                  id="customer-login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="customer-login-password"
                    className="block text-xs font-semibold text-slate-300"
                  >
                    {t.account.passwordLabel}
                  </label>
                  <Link
                    to="/account/reset-password"
                    className="text-xs font-medium text-indigo-400 transition-colors hover:text-indigo-300"
                  >
                    {t.account.forgotPasswordLink}
                  </Link>
                </div>
                <input
                  id="customer-login-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-sm font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60"
              >
                {submitting ? t.account.signingIn : t.account.signInButton}
              </button>
            </form>

            <p className="border-t border-slate-800/80 pt-4 text-center text-xs text-slate-400">
              {t.account.noAccountPrompt}{' '}
              <Link
                to={registerHref}
                className="font-semibold text-indigo-400 transition-colors hover:text-indigo-300"
              >
                {t.account.createAccountLink}
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
