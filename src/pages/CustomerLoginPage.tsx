import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Database, Lock, Mail } from 'lucide-react';
import {
  resolveCustomerAuthErrorMessage,
  useAuth,
} from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { normalizeGmailAddress } from '../lib/gmail';
import { isSupabaseConfigured } from '../lib/supabase';
import { sanitizeInternalRedirect } from '../services/customerService';

const RESEND_COOLDOWN_SECONDS = 60;

export function CustomerLoginPage() {
  const {
    user,
    isAdmin,
    isEmailConfirmed,
    loading,
    signInCustomer,
    resendCustomerConfirmation,
  } = useAuth();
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

  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendSuccess, setResendSuccess] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  if (isSupabaseConfigured && !loading && user && (isAdmin || isEmailConfirmed)) {
    return <Navigate to={redirectTarget} replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) return;

    setError(null);
    setUnconfirmedEmail(null);
    setResendSuccess(false);

    const normalized = normalizeGmailAddress(email);
    if (!normalized.ok) {
      setError(
        normalized.code === 'non_gmail_domain'
          ? t.account.gmailOnlyError
          : t.account.invalidEmailError
      );
      return;
    }

    setSubmitting(true);
    const res = await signInCustomer(normalized.normalizedEmail, password);
    setSubmitting(false);

    if (res.error) {
      setError(resolveCustomerAuthErrorMessage(res.errorCode, res.error, t.account));
      if (res.emailNotConfirmed) {
        setUnconfirmedEmail(res.normalizedEmail || normalized.normalizedEmail);
      }
      return;
    }

    navigate(redirectTarget, { replace: true });
  }

  async function handleResendConfirmation() {
    if (!unconfirmedEmail || resending || resendCooldown > 0) return;

    setResending(true);
    setResendSuccess(false);

    const res = await resendCustomerConfirmation(unconfirmedEmail);
    setResending(false);

    if (res.error) {
      setError(resolveCustomerAuthErrorMessage(res.errorCode, res.error, t.account));
      return;
    }

    setResendSuccess(true);
    setResendCooldown(RESEND_COOLDOWN_SECONDS);
  }

  const registerHref = rawRedirect
    ? `/account/register?redirect=${encodeURIComponent(redirectTarget)}`
    : '/account/register';

  return (
    <div className="mx-auto max-w-md px-4 py-8 sm:py-14 sm:px-6">
      <div className="rounded-2xl border border-slate-800/80 bg-[#101524] p-5 sm:p-8 space-y-6">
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
              <div className="rounded-lg border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200 space-y-3">
                <p>{error}</p>
                {unconfirmedEmail && (
                  <button
                    type="button"
                    onClick={handleResendConfirmation}
                    disabled={resending || resendCooldown > 0}
                    className="inline-flex min-h-[44px] h-11 sm:h-9 w-full items-center justify-center gap-2 rounded-lg border border-rose-400/30 bg-rose-950/50 px-3 text-xs font-semibold text-white transition-colors hover:bg-rose-900/50 disabled:opacity-60"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {resending
                        ? t.account.resendingConfirm
                        : resendCooldown > 0
                        ? `${t.account.resendCooldownHint} ${resendCooldown}${t.account.secondsShort}`
                        : t.account.resendConfirmButton}
                    </span>
                  </button>
                )}
              </div>
            )}

            {resendSuccess && (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/25 px-4 py-3 text-xs text-emerald-200">
                {t.account.resendConfirmSuccess}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                  <label
                    htmlFor="customer-login-email"
                    className="block text-xs font-semibold text-slate-300"
                  >
                    {t.account.emailLabel}
                  </label>
                  <span className="text-[11px] text-slate-500">
                    {t.account.gmailOnlyHint}
                  </span>
                </div>
                <input
                  id="customer-login-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="name@gmail.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (unconfirmedEmail) {
                      setUnconfirmedEmail(null);
                      setResendSuccess(false);
                    }
                  }}
                  className="h-11 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-base sm:text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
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
                  className="h-11 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-base sm:text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[44px] h-11 w-full items-center justify-center rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-sm font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60"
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
