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
import { SgpaSimulatorSection } from './SgpaSimulatorSection';

interface AcademicFeaturesGridProps {
  onOpenGradingModal?: () => void;
  onOpenShare?: () => void;
  onFocusSearch?: () => void;
}

export const AcademicFeaturesGrid: React.FC<AcademicFeaturesGridProps> = ({
  onOpenGradingModal,
  onOpenShare,
  onFocusSearch,
}) => {
  const FEATURES = [
    {
      title: 'Multi-Session Auto Scan',
      icon: Layers,
      iconStyle: 'bg-[#EBF7F0] text-[#009A65] border-[#00B074]/15',
      desc: 'No need to repeatedly pick semester dropdowns. The portal automatically scans all published Odd/Even sessions for your registration number in one query.',
    },
    {
      title: 'Vector PDF Marksheet',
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
    <section className="space-y-8 no-print my-12 select-none" aria-label="Portal Capabilities">
      {/* Section Header */}
      <div className="text-center max-w-2xl mx-auto">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#009A65] mb-2">
          Academic Tools &amp; Features
        </p>
        <h2 className="text-2xl sm:text-4xl font-cabinet font-extrabold tracking-tight text-slate-900">
          Everything You Need For BPUT Results
        </h2>
        <p className="text-slate-500 mt-2.5 text-sm sm:text-base font-medium leading-relaxed">
          Engineered for BPUT engineering students across Odisha to check semester marks fast, reliably, and cleanly.
        </p>
      </div>

      {/* Grid of 6 Clean Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {FEATURES.map((feat, idx) => {
          const Icon = feat.icon;
          return (
            <div
              key={idx}
              className="relative bg-white border border-slate-200/80 shadow-[0_12px_36px_-15px_rgba(0,0,0,0.06)] rounded-2xl p-6 hover:-translate-y-0.5 hover:border-slate-300/90 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-4">
                  <span
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${feat.iconStyle}`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-mono tabular-nums font-semibold text-slate-400">
                    0{idx + 1}
                  </span>
                </div>

                <h3 className="font-cabinet font-extrabold text-base sm:text-lg text-slate-900 mb-2 leading-snug">
                  {feat.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 font-normal leading-relaxed">
                  {feat.desc}
                </p>
              </div>

              {feat.action && (
                <div className="mt-5 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={feat.action.fn}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#009A65] hover:text-[#00B074] transition-colors cursor-pointer"
                  >
                    <span>{feat.action.label}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Interactive SGPA Simulator: Ready to check your grades? */}
      <SgpaSimulatorSection
        onOpenGradingModal={onOpenGradingModal}
        onFocusSearch={onFocusSearch}
      />
    </section>
  );
};
