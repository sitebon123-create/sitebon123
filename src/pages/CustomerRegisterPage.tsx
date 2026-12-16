import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Database, Mail, UserPlus } from 'lucide-react';
import {
  resolveCustomerAuthErrorMessage,
  useAuth,
} from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { normalizeGmailAddress } from '../lib/gmail';
import { isSupabaseConfigured } from '../lib/supabase';
import { sanitizeInternalRedirect } from '../services/customerService';

const RESEND_COOLDOWN_SECONDS = 60;

export function CustomerRegisterPage() {
  const {
    user,
    isAdmin,
    isEmailConfirmed,
    loading,
    registerCustomer,
    resendCustomerConfirmation,
  } = useAuth();
  const { t } = useLanguage();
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
  const [confirmedEmail, setConfirmedEmail] = useState('');
  const [wasEmailNormalized, setWasEmailNormalized] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [resendError, setResendError] = useState<string | null>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  if (
    isSupabaseConfigured &&
    !loading &&
    user &&
    (isAdmin || isEmailConfirmed) &&
    !awaitingConfirmation
  ) {
    return <Navigate to={redirectTarget} replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError(t.account.fullNameRequiredError);
      return;
    }

    const normalized = normalizeGmailAddress(email);
    if (!normalized.ok) {
      setError(
        normalized.code === 'non_gmail_domain'
          ? t.account.gmailOnlyError
          : t.account.invalidEmailError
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
      email: normalized.normalizedEmail,
      password,
      fullName,
      phone,
    });
    setSubmitting(false);

    if (res.error) {
      setError(resolveCustomerAuthErrorMessage(res.errorCode, res.error, t.account));
      return;
    }

    if (res.requiresEmailConfirmation) {
      setConfirmedEmail(res.normalizedEmail || normalized.normalizedEmail);
      setWasEmailNormalized(Boolean(res.wasEmailNormalized || normalized.wasTransformed));
      setResendSuccess(false);
      setResendError(null);
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      setAwaitingConfirmation(true);
      return;
    }

    navigate(redirectTarget, { replace: true });
  }

  async function handleResendConfirmation() {
    if (!confirmedEmail || resending || resendCooldown > 0) return;

    setResending(true);
    setResendError(null);
    setResendSuccess(false);

    const res = await resendCustomerConfirmation(confirmedEmail);
    setResending(false);

    if (res.error) {
      setResendError(
        resolveCustomerAuthErrorMessage(res.errorCode, res.error, t.account)
      );
      return;
    }

    setResendSuccess(true);
    setResendCooldown(RESEND_COOLDOWN_SECONDS);
  }

  const loginHref = rawRedirect
    ? `/account/login?redirect=${encodeURIComponent(redirectTarget)}`
    : '/account/login';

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

            <div className="space-y-1.5">
              {wasEmailNormalized && (
                <p className="text-xs text-slate-400">
                  {t.account.canonicalEmailUsedNote}
                </p>
              )}
              <div className="rounded-lg border border-slate-800 bg-[#090C15] px-4 py-3 font-mono text-xs text-slate-300 break-all">
                {confirmedEmail || email.trim()}
              </div>
            </div>

            {resendSuccess && (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/25 px-4 py-3 text-xs text-emerald-200">
                {t.account.resendConfirmSuccess}
              </div>
            )}

            {resendError && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
                {resendError}
              </div>
            )}

            <div className="space-y-3">
              <button
                type="button"
                onClick={handleResendConfirmation}
                disabled={resending || resendCooldown > 0}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#151C30] text-sm font-semibold text-white transition-colors hover:bg-[#1B243D] disabled:opacity-60"
              >
                <Mail className="h-4 w-4 text-indigo-400" aria-hidden="true" />
                <span>
                  {resending
                    ? t.account.resendingConfirm
                    : resendCooldown > 0
                    ? `${t.account.resendCooldownHint} ${resendCooldown}${t.account.secondsShort}`
                    : t.account.resendConfirmButton}
                </span>
              </button>

              <Link
                to={loginHref}
                className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-sm font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500"
              >
                {t.account.backToLogin}
              </Link>
            </div>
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
                  className="h-11 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-base sm:text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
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
                  className="h-11 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-base sm:text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                  <label
                    htmlFor="register-email"
                    className="block text-xs font-semibold text-slate-300"
                  >
                    {t.account.emailLabel}
                  </label>
                  <span className="text-[11px] text-slate-500">
                    {t.account.gmailOnlyHint}
                  </span>
                </div>
                <input
                  id="register-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="name@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-base sm:text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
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
                  className="h-11 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-base sm:text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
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
                  className="h-11 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-base sm:text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[44px] h-11 w-full items-center justify-center rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-sm font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60"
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
