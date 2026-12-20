import React from 'react';
import { AlertTriangle, GraduationCap, ExternalLink, Heart } from 'lucide-react';

export const OfficialDisclaimer: React.FC = () => {
  return (
    <footer
      className="relative w-full mt-12 pt-10 pb-8 space-y-6 no-print select-none bg-[#FAFBFD] rounded-3xl border border-slate-200/80 shadow-[0_12px_40px_-15px_rgba(0,0,0,0.05)] px-5 sm:px-8 overflow-hidden"
      data-purpose="disclaimer-statement"
    >
      {/* Background decorative grid & aurora strictly behind content */}
      <div className="absolute inset-0 footer-bg-grid-light pointer-events-none" aria-hidden="true" />
      <div className="absolute inset-0 footer-aurora-light pointer-events-none" aria-hidden="true" />

      {/* Header block */}
      <div className="relative z-10 text-center max-w-2xl mx-auto">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#009A65] mb-1.5">
          Transparency &amp; Academic Notice
        </p>
        <h2 className="font-cabinet font-extrabold text-2xl sm:text-3xl text-slate-900">
          Disclaimer Statement
        </h2>
        <p className="text-slate-500 mt-1.5 text-xs sm:text-sm font-medium leading-relaxed">
          Information regarding BPUT provisional results, grade cards, and institutional evaluation
        </p>
      </div>

      <div className="relative z-10 w-full space-y-4">
        {/* Core Disclaimer */}
        <div className="bg-white border border-slate-200/80 shadow-xs p-5 sm:p-6 rounded-2xl transition-all duration-300 hover:border-slate-300/90">
          <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start text-center sm:text-left">
            <div className="p-3 bg-amber-50 text-amber-700 border border-amber-200/80 rounded-xl shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-cabinet font-extrabold text-slate-900 mb-1">
                Notice of Independence
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 font-normal leading-relaxed">
                This portal is an independent academic utility designed for BPUT (Biju Patnaik University of Technology, Odisha) engineering candidates and is <strong className="font-semibold text-slate-900">not affiliated with, endorsed by, or officially connected</strong> to Biju Patnaik University of Technology (BPUT) or any of its constituent or affiliated colleges. All examination data is retrieved via public educational gateway endpoints for personal reference.
              </p>
            </div>
          </div>
        </div>

        {/* Detail Card */}
        <div className="bg-white border border-slate-200/80 shadow-xs p-5 sm:p-6 rounded-2xl transition-all duration-300 hover:-translate-y-0.5 hover:border-slate-300/90">
          <div className="flex flex-row items-center gap-3 mb-2.5 w-full">
            <span className="p-2 bg-slate-900 text-white rounded-xl shrink-0">
              <GraduationCap className="w-5 h-5" />
            </span>
            <h3 className="font-cabinet font-extrabold text-base text-slate-900 min-w-0 flex-1 leading-snug">
              Academic Evaluation Utility Only
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 font-normal leading-relaxed">
            This system does not modify database records or grant degrees. Only the physically embossed, controller-signed mark sheets delivered by affiliated institutes carry full statutory legal and educational validity.
          </p>
        </div>

        {/* Official links bar */}
        <div className="text-center bg-white border border-slate-200/80 p-3.5 rounded-2xl text-xs font-semibold flex flex-wrap items-center justify-center gap-3 text-slate-500">
          <span className="uppercase tracking-wider text-slate-500">
            Official University Gateways:
          </span>
          <a
            href="https://results.bput.ac.in"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[#009A65] hover:text-[#00B074] font-bold hover:underline"
          >
            <span>results.bput.ac.in</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <span aria-hidden="true">·</span>
          <a
            href="https://bput.ac.in"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[#009A65] hover:text-[#00B074] font-bold hover:underline"
          >
            <span>bput.ac.in</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Footer Credits */}
        <div className="pt-4 border-t border-slate-200/80 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-xs sm:text-sm font-semibold text-slate-700">
          <span className="inline-flex items-center gap-1.5">
            <span>Made with</span>
            <Heart
              className="w-4 h-4 text-rose-500 fill-rose-500 inline-block shrink-0 transition-transform duration-300 hover:scale-125"
              aria-label="love"
            />
            <span>by</span>
            <a
              href="https://getpyq.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="font-cabinet font-extrabold text-[#00B074] hover:text-[#009A65] underline decoration-[#00B074]/40 hover:decoration-[#009A65] underline-offset-4 transition-colors"
            >
              GetPYQ
            </a>
          </span>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5">
            <span>Developed by</span>
            <a
              href="https://pabitra.runs-on.dev"
              target="_blank"
              rel="noopener noreferrer"
              className="font-cabinet font-extrabold text-[#00B074] hover:text-[#009A65] underline decoration-[#00B074]/40 hover:decoration-[#009A65] underline-offset-4 transition-colors"
            >
              Pabitra Khandual
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
};
