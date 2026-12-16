import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Database, KeyRound } from 'lucide-react';
import {
  resolveCustomerAuthErrorMessage,
  useAuth,
} from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { normalizeGmailAddress } from '../lib/gmail';
import { isSupabaseConfigured } from '../lib/supabase';

export function CustomerResetPasswordPage() {
  const { user, isRecoveryMode, requestPasswordReset, updatePassword } = useAuth();
  const { t } = useLanguage();

  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState(false);
  const [passwordUpdated, setPasswordUpdated] = useState(false);

  const canSetNewPassword = isRecoveryMode || Boolean(user);

  async function handleRequestReset(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setError(null);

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
    const res = await requestPasswordReset(normalized.normalizedEmail);
    setSubmitting(false);

    if (res.error) {
      setError(resolveCustomerAuthErrorMessage(res.errorCode, res.error, t.account));
      return;
    }

    setEmailSent(true);
  }

  async function handleUpdatePassword(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 6) {
      setError(t.account.passwordLengthError);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t.account.passwordMismatchError);
      return;
    }

    setSubmitting(true);
    const res = await updatePassword(newPassword);
    setSubmitting(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    setPasswordUpdated(true);
  }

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
        ) : passwordUpdated ? (
          <div className="space-y-5">
            <div className="space-y-2">
              <CheckCircle2 className="h-7 w-7 text-emerald-400" aria-hidden="true" />
              <h1 className="text-xl font-bold text-white">
                {t.account.newPasswordTitle}
              </h1>
              <p className="text-sm leading-relaxed text-slate-300">
                {t.account.passwordUpdatedNotice}
              </p>
            </div>
            <Link
              to="/account"
              className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-sm font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500"
            >
              {t.nav.account}
            </Link>
          </div>
        ) : canSetNewPassword ? (
          <>
            <div className="space-y-2">
              <KeyRound className="h-6 w-6 text-indigo-400" aria-hidden="true" />
              <h1 className="text-2xl font-bold tracking-tight text-white">
                {t.account.newPasswordTitle}
              </h1>
              <p className="text-sm leading-relaxed text-slate-400">
                {t.account.newPasswordSubtitle}
              </p>
            </div>

            {error && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
                {error}
              </div>
            )}

            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="new-password"
                  className="block text-xs font-semibold text-slate-300"
                >
                  {t.account.passwordLabel}
                </label>
                <input
                  id="new-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="confirm-new-password"
                  className="block text-xs font-semibold text-slate-300"
                >
                  {t.account.confirmPasswordLabel}
                </label>
                <input
                  id="confirm-new-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[44px] h-11 w-full items-center justify-center rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-sm font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60"
              >
                {submitting
                  ? t.account.updatingPassword
                  : t.account.updatePasswordButton}
              </button>
            </form>
          </>
        ) : emailSent ? (
          <div className="space-y-5">
            <div className="space-y-2">
              <CheckCircle2 className="h-7 w-7 text-emerald-400" aria-hidden="true" />
              <h1 className="text-xl font-bold text-white">
                {t.account.resetEmailSentTitle}
              </h1>
              <p className="text-sm leading-relaxed text-slate-300">
                {t.account.resetEmailSentBody}
              </p>
            </div>
            <Link
              to="/account/login"
              className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-slate-700 bg-[#151C30] text-sm font-semibold text-white hover:bg-[#1B243D]"
            >
              {t.account.backToLogin}
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <KeyRound className="h-6 w-6 text-indigo-400" aria-hidden="true" />
              <h1 className="text-2xl font-bold tracking-tight text-white">
                {t.account.resetTitle}
              </h1>
              <p className="text-sm leading-relaxed text-slate-400">
                {t.account.resetSubtitle}
              </p>
            </div>

            {error && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
                {error}
              </div>
            )}

            <form onSubmit={handleRequestReset} className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                  <label
                    htmlFor="reset-email"
                    className="block text-xs font-semibold text-slate-300"
                  >
                    {t.account.emailLabel}
                  </label>
                  <span className="text-[11px] text-slate-500">
                    {t.account.gmailOnlyHint}
                  </span>
                </div>
                <input
                  id="reset-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="name@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3.5 text-base sm:text-sm text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[44px] h-11 w-full items-center justify-center rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-sm font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60"
              >
                {submitting ? t.account.sendingReset : t.account.sendResetButton}
              </button>
            </form>

            <p className="border-t border-slate-800/80 pt-4 text-center text-xs text-slate-400">
              <Link
                to="/account/login"
                className="font-semibold text-indigo-400 transition-colors hover:text-indigo-300"
              >
                {t.account.backToLogin}
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
