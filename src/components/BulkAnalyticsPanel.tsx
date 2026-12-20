import React, { useMemo, useState } from 'react';
import { BookOpen, ChevronDown } from 'lucide-react';
import { BulkStudentResult, classifyBacklogGrade } from '../types/bput';

interface BulkAnalyticsPanelProps {
  results: BulkStudentResult[];
}

interface SubjectStat {
  code: string;
  name: string;
  total: number;
  passed: number;
  failed: number;
  extFail: number;
  intFail: number;
  passRate: number;
}

export const BulkAnalyticsPanel: React.FC<BulkAnalyticsPanelProps> = ({ results }) => {
  const [isOpen, setIsOpen] = useState(true);

  const subjectStats = useMemo<SubjectStat[]>(() => {
    const subMap = new Map<string, SubjectStat>();

    results.forEach((st) => {
      if (st.status === 'NOT_FOUND') return;
      const gradesArr = Array.isArray(st.grades) ? st.grades : [];

      gradesArr.forEach((g: any) => {
        const rawGrade = String(g.grade || '').trim().toUpperCase();
        const code = String(g.subjectCODE || '').trim().toUpperCase();
        const name = String(g.subjectName || code || 'Subject').trim();
        const info = classifyBacklogGrade(rawGrade, g.subjectTP);

        if (!code) return;
        let stat = subMap.get(code);
        if (!stat) {
          stat = {
            code: g.subjectCODE || code,
            name,
            total: 0,
            passed: 0,
            failed: 0,
            extFail: 0,
            intFail: 0,
            passRate: 100,
          };
          subMap.set(code, stat);
        }

        stat.total += 1;
        if (info.isBacklog) {
          stat.failed += 1;
          if (info.isExternal) stat.extFail += 1;
          if (info.isInternal) stat.intFail += 1;
        } else {
          stat.passed += 1;
        }
      });
    });

    return Array.from(subMap.values())
      .map((s) => ({
        ...s,
        passRate: s.total > 0 ? Math.round((s.passed / s.total) * 100) : 0,
      }))
      .sort((a, b) => a.passRate - b.passRate);
  }, [results]);

  if (subjectStats.length === 0) {
    return null;
  }

  return (
    <section
      className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.06)] overflow-hidden no-print animate-fade-slide-up"
      aria-label="Subject-Wise Pass Rate"
    >
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="w-full px-5 sm:px-6 py-4 bg-[#FAFBFD] border-b border-slate-100 flex items-center justify-between gap-3 text-left cursor-pointer"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-[#EBF7F0] border border-[#00B074]/15 text-[#009A65] flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-cabinet font-extrabold text-slate-900 leading-tight truncate">
              Subject-Wise Pass Rate
            </h3>
            <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5 truncate">
              {subjectStats.length} subjects tracked
            </p>
          </div>
        </div>
        <span
          className={`w-8 h-8 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 transition-transform duration-300 shrink-0 ${
            isOpen ? 'rotate-180' : ''
          }`}
        >
          <ChevronDown className="w-4 h-4" />
        </span>
      </button>

      {isOpen && (
        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[360px] overflow-y-auto animate-fade-slide-up">
          {subjectStats.map((sub) => {
            const isRough = sub.passRate < 70;
            const isMid = sub.passRate >= 70 && sub.passRate < 90;
            const barColor = isRough
              ? 'bg-rose-500'
              : isMid
              ? 'bg-amber-400'
              : 'bg-[#00B074]';
            const pctColor = isRough
              ? 'text-rose-700'
              : isMid
              ? 'text-amber-700'
              : 'text-[#009A65]';

            return (
              <div
                key={sub.code}
                className="p-3 rounded-2xl bg-[#FAFBFD] border border-slate-200/70 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-mono font-bold text-slate-900 mr-1.5">
                      {sub.code}
                    </span>
                    <span className="text-slate-600 font-medium line-clamp-1">
                      {sub.name}
                    </span>
                  </div>
                  <span className={`font-mono tabular-nums font-bold shrink-0 ${pctColor}`}>
                    {sub.passRate}%
                  </span>
                </div>

                <div className="h-2 w-full bg-slate-200/70 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                    style={{ width: `${sub.passRate}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-500">
                  <span>
                    {sub.passed}/{sub.total} cleared
                  </span>
                  {sub.failed > 0 ? (
                    <span className="text-rose-600 font-semibold">
                      {sub.failed} fail ({sub.extFail} EX · {sub.intFail} INT)
                    </span>
                  ) : (
                    <span className="text-[#009A65] font-semibold">100% cleared</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
