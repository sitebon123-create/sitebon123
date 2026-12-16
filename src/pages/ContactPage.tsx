import { Clock, MessageSquare, Send } from 'lucide-react';
import { STORE_CONFIG } from '../config/store';
import { useLanguage } from '../context/LanguageContext';
import { FaqAccordion } from '../components/store/FaqAccordion';

export function ContactPage() {
  const { lang, t } = useLanguage();

  const telegramHandle = STORE_CONFIG.telegramHandle;
  const telegramHref = STORE_CONFIG.telegramUrl;
  const supportHours =
    lang === 'ar'
      ? 'يومياً من 09:00 صباحاً حتى 11:00 مساءً بتوقيت UTC'
      : 'Daily, 09:00 – 23:00 UTC';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12 sm:px-6 lg:px-8 space-y-10 sm:space-y-16">
      {/* Header */}
      <div className="border-b border-slate-800/80 pb-6 sm:pb-8 max-w-3xl">
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-4xl">
          {t.contact.pageTitle}
        </h1>
        <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-400">
          {t.contact.pageSubtitle}
        </p>
      </div>

      {/* Support Channel + Schedule */}
      <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-800/80 bg-[#101524] p-5 sm:p-7 lg:col-span-7 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-400">
              <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="font-mono">@{telegramHandle}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white">
              {t.contact.telegramCardTitle}
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-slate-400">
              {t.contact.telegramCardDescription}
            </p>
          </div>

          <div>
            <a
              href={telegramHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] h-12 w-full sm:w-auto items-center justify-center gap-2.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-6 text-sm font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500"
            >
              <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.contact.telegramButton}</span>
            </a>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-[#101524] p-5 sm:p-7 lg:col-span-5 space-y-5 sm:space-y-6">
          <div className="flex items-center gap-2.5 text-white">
            <Clock className="h-5 w-5 shrink-0 text-indigo-400" aria-hidden="true" />
            <h2 className="text-lg font-semibold">{t.contact.supportHoursTitle}</h2>
          </div>

          <div className="space-y-4 divide-y divide-slate-800/80 text-sm">
            <div className="pb-4">
              <p className="text-xs text-slate-500">{t.contact.supportHoursTitle}</p>
              <p className="mt-1 font-medium text-slate-200">{supportHours}</p>
            </div>
            <div className="pt-4">
              <p className="text-xs text-slate-500">{t.contact.responseTimeLabel}</p>
              <p className="mt-1 font-medium text-slate-200">
                {t.contact.responseTimeValue}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Ordering Workflow */}
      <section className="space-y-6 sm:space-y-8">
        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            {t.contact.orderProcessTitle}
          </h2>
          <p className="text-sm text-slate-400">{t.contact.orderProcessSubtitle}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-3">
          {t.contact.steps.map((step) => (
            <div
              key={step.title}
              className="rounded-xl border border-slate-800/80 bg-[#101524] p-5 sm:p-6 space-y-2.5"
            >
              <h3 className="text-base font-semibold text-white">{step.title}</h3>
              <p className="text-sm leading-relaxed text-slate-400">
                {step.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ Section */}
      <section className="space-y-6">
        <h2 className="text-2xl font-bold tracking-tight text-white">
          {t.contact.faqTitle}
        </h2>
        <FaqAccordion items={t.home.faqs} />
      </section>
    </div>
  );
}
