import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Database, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { sanitizeInternalRedirect } from '../services/customerService';

export function CustomerRegisterPage() {
  const { user, loading, registerCustomer } = useAuth();
  const { lang, t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const rawRedirect = searchParams.get('redirect');
  const redirectTarget = sanitizeInternalRedirect(rawRedirect, '/account');
  const hasProductRedirect = Boolean(rawRedirect && rawRedirect.startsWith('/products/'));

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);

  if (isSupabaseConfigured && !loading && user && !awaitingConfirmation) {
    return <Navigate to={redirectTarget} replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError(
        lang === 'ar'
          ? 'الاسم الكامل مطلوب.'
          : 'Full name is required.'
      );
      return;
    }
    if (password.length < 6) {
      setError(t.account.passwordLengthError);
      return;
    }
    if (password !== confirmPassword) {
      setError(t.account.passwordMismatchError);
      return;
    }

    setSubmitting(true);
    const res = await registerCustomer({
      email,
      password,
      fullName,
      phone,
    });
    setSubmitting(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    if (res.requiresEmailConfirmation) {
      setAwaitingConfirmation(true);
      return;
    }

    navigate(redirectTarget, { replace: true });
  }

  const loginHref = rawRedirect
    ? `/account/login?redirect=${encodeURIComponent(redirectTarget)}`
    : '/account/login';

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
        ) : awaitingConfirmation ? (
          <div className="space-y-5">
            <div className="space-y-2">
              <CheckCircle2 className="h-7 w-7 text-emerald-400" aria-hidden="true" />
              <h1 className="text-xl font-bold text-white">
                {t.account.emailConfirmTitle}
              </h1>
              <p className="text-sm leading-relaxed text-slate-300">
                {t.account.emailConfirmBody}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800 bg-[#090C15] px-4 py-3 font-mono text-xs text-slate-300">
              {email.trim()}
            </div>
            <Link
              to={loginHref}
              className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-sm font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500"
            >
              {t.account.backToLogin}
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <UserPlus className="h-6 w-6 text-indigo-400" aria-hidden="true" />
              <h1 className="text-2xl font-bold tracking-tight text-white">
                {t.account.registerTitle}
              </h1>
              <p className="text-sm leading-relaxed text-slate-400">
                {t.account.registerSubtitle}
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
                  htmlFor="register-fullname"
                  className="block text-xs font-semibold text-slate-300"
                >
                  {t.account.fullNameLabel}
                </label>
                <input
                  id="register-fullname"
                  type="text"
                  required
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="register-phone"
                    className="block text-xs font-semibold text-slate-300"
                  >
                    {t.account.phoneLabel}
                  </label>
                  <span className="text-[11px] text-slate-500">
                    {t.account.phoneOptionalHint}
                  </span>
                </div>
                <input
                  id="register-phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="register-email"
                  className="block text-xs font-semibold text-slate-300"
                >
                  {t.account.emailLabel}
                </label>
                <input
                  id="register-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="register-password"
                  className="block text-xs font-semibold text-slate-300"
                >
                  {t.account.passwordLabel}
                </label>
                <input
                  id="register-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="register-confirm-password"
                  className="block text-xs font-semibold text-slate-300"
                >
                  {t.account.confirmPasswordLabel}
                </label>
                <input
                  id="register-confirm-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-sm font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60"
              >
                {submitting ? t.account.registering : t.account.registerButton}
              </button>
            </form>

            <p className="border-t border-slate-800/80 pt-4 text-center text-xs text-slate-400">
              {t.account.haveAccountPrompt}{' '}
              <Link
                to={loginHref}
                className="font-semibold text-indigo-400 transition-colors hover:text-indigo-300"
              >
                {t.account.signInLink}
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
