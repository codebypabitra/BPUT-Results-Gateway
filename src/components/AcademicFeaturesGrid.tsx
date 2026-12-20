import React from 'react';
import {
  Layers,
  Download,
  AlertCircle,
  Share2,
  Zap,
  Users,
  ArrowRight,
} from 'lucide-react';

interface AcademicFeaturesGridProps {
  onOpenShare?: () => void;
}

export const AcademicFeaturesGrid: React.FC<AcademicFeaturesGridProps> = ({
  onOpenShare,
}) => {
  const FEATURES = [
    {
      title: 'Multi-Semester Result Auto Check',
      icon: Layers,
      iconStyle: 'bg-[#EBF7F0] text-[#009A65] border-[#00B074]/15',
      desc: 'No need to repeatedly pick semester dropdowns. The portal automatically scans all published Odd/Even sessions for your registration number in one query.',
    },
    {
      title: 'PDF Marksheet',
      icon: Download,
      iconStyle: 'bg-[#00B074] text-white border-[#00B074]',
      desc: 'Export clean, professional provisional marks cards with complete subject names, credit breakdowns, SGPA, and print-ready vector typography.',
    },
    {
      title: 'Backlog & Asterisk Alert',
      icon: AlertCircle,
      iconStyle: 'bg-rose-50 text-rose-600 border-rose-200/80',
      desc: 'Failed/backlog subjects with grade F are immediately highlighted in red, and officially rechecked subjects carry clear asterisk (*) notations.',
    },
    {
      title: '1-Click Result Sharing',
      icon: Share2,
      iconStyle: 'bg-[#EBF7F0] text-[#009A65] border-[#00B074]/15',
      desc: 'Send direct result links or formatted PNG result cards to parents and friends without exposing personal details if you prefer privacy.',
      action: onOpenShare ? { label: 'Share Link', fn: onOpenShare } : undefined,
    },
    {
      title: 'Real-Time Gateway Proxy',
      icon: Zap,
      iconStyle: 'bg-slate-100 text-slate-800 border-slate-200/80',
      desc: 'Direct multi-threaded connection to results.bput.ac.in proxy engines with built-in retry mechanisms and failover to minimize downtime.',
    },
    {
      title: 'Bulk & Friend Comparison',
      icon: Users,
      iconStyle: 'bg-slate-900 text-white border-slate-900',
      desc: 'Evaluate whole batches by range or compare up to 8 friends side-by-side in a synchronized subject matrix and SGPA leaderboard.',
    },
  ];

  return (
    <section className="space-y-6 sm:space-y-8 no-print my-10 sm:my-12 select-none" aria-label="Portal Capabilities">
      {/* Section Header */}
      <div className="text-center max-w-2xl mx-auto px-1">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#009A65] mb-2">
          Academic Tools &amp; Features
        </p>
        <h2 className="text-2xl sm:text-4xl font-cabinet font-extrabold tracking-tight text-slate-900">
          Everything You Need For BPUT Results
        </h2>
        <p className="text-slate-500 mt-2 text-sm sm:text-base font-medium leading-relaxed">
          Engineered for BPUT engineering students across Odisha to check semester marks fast, reliably, and cleanly.
        </p>
      </div>

      {/* Grid of 6 Clean Cards (2 cols on mobile, 3 cols on desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
        {FEATURES.map((feat, idx) => {
          const Icon = feat.icon;
          return (
            <div
              key={idx}
              className="relative bg-white border border-slate-200/80 shadow-[0_12px_36px_-15px_rgba(0,0,0,0.06)] rounded-2xl p-3.5 sm:p-6 hover:-translate-y-0.5 hover:border-slate-300/90 transition-all flex flex-col justify-between min-w-0"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5 sm:mb-4">
                  <span
                    className={`w-9 h-9 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl border flex items-center justify-center shrink-0 ${feat.iconStyle}`}
                  >
                    <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                  </span>
                  <span className="text-[10px] sm:text-xs font-mono tabular-nums font-semibold text-slate-400">
                    0{idx + 1}
                  </span>
                </div>

                <h3 className="font-cabinet font-extrabold text-sm sm:text-lg text-slate-900 mb-1 sm:mb-2 leading-snug">
                  {feat.title}
                </h3>
                <p className="text-[11px] sm:text-sm text-slate-600 font-normal leading-snug sm:leading-relaxed">
                  {feat.desc}
                </p>
              </div>

              {feat.action && (
                <div className="mt-3 sm:mt-5 pt-2.5 sm:pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={feat.action.fn}
                    className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#009A65] hover:text-[#00B074] transition-colors cursor-pointer"
                  >
                    <span>{feat.action.label}</span>
                    <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
