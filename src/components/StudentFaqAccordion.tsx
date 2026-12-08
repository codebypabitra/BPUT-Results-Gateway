import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export const StudentFaqAccordion: React.FC = () => {
  const [openFaqs, setOpenFaqs] = useState<Record<number, boolean>>({ 0: true });

  const toggleFaq = (index: number) => {
    setOpenFaqs((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const FAQ_ITEMS = [
    {
      q: 'How does the automatic multi-session scan work?',
      a: 'Instead of requiring you to manually switch semester and session dropdowns, the portal queries all published academic sessions (including Odd 2026-27, Even 2025-26, and prior years) simultaneously and compiles your published semester records in seconds.',
    },
    {
      q: "Why are some subjects displayed in red with an 'F' grade?",
      a: "Under BPUT Choice Based Credit System (CBCS) regulations, an 'F' grade indicates that you have not secured the minimum passing criteria for that subject. Failed or backlog papers are highlighted in red while cleared papers appear in green.",
    },
    {
      q: 'What does the asterisk (*) attached to a grade mean?',
      a: 'The asterisk symbol (*) indicates that the grade was updated or confirmed through official BPUT rechecking or re-evaluation proceedings.',
    },
    {
      q: 'How do I export a clean PDF marksheet or shareable PNG result card?',
      a: 'When your semester result is displayed, click "Result Card (PNG)" to export a formatted image for parents or WhatsApp (with privacy toggles for roll number and subject grades), or click "Download Vector PDF" for a print-ready marksheet.',
    },
    {
      q: 'How does Compare Friends mode work?',
      a: 'Switch to the "Compare Friends" tab, enter 2 to 8 registration numbers, and click "Compare Grades" to see an instant SGPA leaderboard and side-by-side subject grade comparison table.',
    },
    {
      q: 'Is this an official BPUT university website?',
      a: 'No. This is an independent, student-focused academic utility. Official statutory transcripts and degree certificates are issued exclusively by Biju Patnaik University of Technology through affiliated college examination offices and results.bput.ac.in.',
    },
  ];

  return (
    <section className="w-full space-y-6 no-print my-12 select-none" aria-label="Frequently Asked Questions">
      {/* FAQ Header */}
      <div className="text-center max-w-2xl mx-auto">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#009A65] mb-2">
          Help &amp; Clarity
        </p>
        <h2 className="text-2xl sm:text-4xl font-cabinet font-extrabold tracking-tight text-slate-900">
          Frequently Asked Questions
        </h2>
        <p className="text-slate-500 mt-2 text-sm sm:text-base font-medium leading-relaxed">
          Quick answers on BPUT semester grading, backlog identification, and export features.
        </p>
      </div>

      {/* Clean Accordion Card */}
      <div className="bg-white border border-slate-200/80 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.06)] rounded-3xl p-5 sm:p-7 divide-y divide-slate-100">
        {FAQ_ITEMS.map((item, index) => {
          const isOpen = Boolean(openFaqs[index]);
          return (
            <div key={index} className="py-4 first:pt-0 last:pb-0">
              <button
                type="button"
                onClick={() => toggleFaq(index)}
                className="w-full text-left flex items-center justify-between gap-4 font-cabinet font-extrabold text-sm sm:text-base text-slate-900 cursor-pointer group"
                aria-expanded={isOpen}
              >
                <span className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-lg bg-[#EBF7F0] text-[#009A65] flex items-center justify-center text-xs font-mono tabular-nums font-bold shrink-0">
                    {index + 1}
                  </span>
                  <span className="group-hover:text-[#009A65] transition-colors">
                    {item.q}
                  </span>
                </span>
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all duration-300 ${
                    isOpen
                      ? 'bg-[#00B074] text-white rotate-180'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <ChevronDown className="w-4 h-4" />
                </span>
              </button>

              {isOpen && (
                <div className="mt-3 sm:ml-10 text-xs sm:text-sm text-slate-600 font-normal leading-relaxed bg-[#FAFBFD] border border-slate-200/70 rounded-2xl p-4 animate-fade-slide-up">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
