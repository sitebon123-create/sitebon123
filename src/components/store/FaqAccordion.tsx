import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { FaqItem } from '../../i18n/translations';

interface FaqAccordionProps {
  items: FaqItem[];
}

export function FaqAccordion({ items }: FaqAccordionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-y divide-slate-800/80 border-y border-slate-800/80">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.question} className="py-1">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="flex min-h-[44px] w-full items-center justify-between gap-4 py-3.5 text-start text-sm font-semibold text-white transition-colors hover:text-indigo-300 focus-visible:outline-2 focus-visible:outline-indigo-400 sm:text-base"
            >
              <span className="min-w-0 break-words">{item.question}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                  isOpen ? 'rotate-180 text-indigo-400' : ''
                }`}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <div className="pb-5 pe-4 sm:pe-8 text-sm leading-relaxed text-slate-400 break-words">
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
