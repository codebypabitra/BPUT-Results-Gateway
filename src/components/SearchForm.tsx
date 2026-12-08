import React, { useState, useEffect } from 'react';
import { BPUT_SESSIONS } from '../types/bput';
import { Search, RotateCcw, Calendar, Hash, Loader2, X, History, BookOpen } from 'lucide-react';

interface SearchFormProps {
  session: string;
  setSession: (s: string) => void;
  rollNo: string;
  setRollNo: (r: string) => void;
  onSearch: (e?: React.FormEvent, customRoll?: string) => void;
  onReset: () => void;
  isLoading: boolean;
  disabled?: boolean;
  onOpenGradingModal?: () => void;
}

export const SearchForm: React.FC<SearchFormProps> = ({
  session,
  setSession,
  rollNo,
  setRollNo,
  onSearch,
  onReset,
  isLoading,
  disabled = false,
  onOpenGradingModal,
}) => {
  const [recentRolls, setRecentRolls] = useState<string[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('bput_recent_rolls');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setRecentRolls(parsed.slice(0, 5));
        }
      }
    } catch {}
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = rollNo.trim().replace(/\D/g, '');
    if (clean.length === 10) {
      saveRecentRoll(clean);
    }
    onSearch();
  };

  const saveRecentRoll = (cleanRoll: string) => {
    try {
      const updated = [cleanRoll, ...recentRolls.filter((r) => r !== cleanRoll)].slice(0, 5);
      setRecentRolls(updated);
      localStorage.setItem('bput_recent_rolls', JSON.stringify(updated));
    } catch {}
  };

  const handleRecentClick = (r: string) => {
    setRollNo(r);
    onSearch(undefined, r);
  };

  const handleClearHistory = () => {
    setRecentRolls([]);
    try {
      localStorage.removeItem('bput_recent_rolls');
    } catch {}
  };

  return (
    <section
      className="bg-[#FAFBFD] rounded-2xl border border-slate-200/80 p-4 sm:p-6 no-print relative select-none"
      data-purpose="result-search-box"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-200/70">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#EBF7F0] border border-emerald-200/80 text-[#009A65] flex items-center justify-center shrink-0">
            <Search className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-base sm:text-lg font-cabinet font-extrabold text-slate-900 leading-tight">
              Student Examination Search
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter your 10-digit registration number to scan all published sessions
            </p>
          </div>
        </div>

        {onOpenGradingModal && (
          <button
            type="button"
            onClick={onOpenGradingModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-[#FAFCFB] hover:border-emerald-300 text-slate-700 hover:text-[#009A65] text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shadow-2xs active:scale-[0.98]"
            title="Open BPUT CBCS Grading Scheme Reference"
          >
            <BookOpen className="w-4 h-4 text-[#00B074]" />
            <span>Grading Rules</span>
          </button>
        )}
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          {/* Session Field */}
          <div className="md:col-span-6 lg:col-span-5">
            <label
              className="text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5"
              htmlFor="session-select"
            >
              <Calendar className="w-3.5 h-3.5 text-[#00B074]" />
              <span>Academic Session</span>
              <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <select
                id="session-select"
                value={session}
                onChange={(e) => setSession(e.target.value)}
                disabled={disabled || isLoading}
                className="w-full h-12 bg-white border border-slate-200 focus:border-[#00B074] focus:ring-4 focus:ring-emerald-500/10 rounded-xl px-3.5 text-sm font-medium text-slate-900 transition-all outline-none cursor-pointer disabled:bg-slate-100 disabled:cursor-not-allowed"
              >
                <option value="default_option">-- Select Academic Session --</option>
                {BPUT_SESSIONS.map((sess) => (
                  <option key={sess} value={sess}>
                    {sess}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Registration Number Field */}
          <div className="md:col-span-6 lg:col-span-4">
            <label
              className="text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5"
              htmlFor="reg-number"
            >
              <Hash className="w-3.5 h-3.5 text-[#00B074]" />
              <span>Registration No.</span>
              <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                id="reg-number"
                placeholder="e.g. 2001289001"
                type="text"
                inputMode="numeric"
                maxLength={10}
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value.replace(/\D/g, '').slice(0, 10))}
                disabled={disabled || isLoading}
                className="w-full h-12 bg-white border border-slate-200 focus:border-[#00B074] focus:ring-4 focus:ring-emerald-500/10 rounded-xl px-3.5 pr-9 text-sm font-mono font-semibold tabular-nums tracking-wider text-slate-900 transition-all outline-none placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 disabled:bg-slate-100"
              />
              {rollNo && (
                <button
                  type="button"
                  onClick={() => setRollNo('')}
                  aria-label="Clear registration number"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-600 p-1 rounded-md transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="md:col-span-12 lg:col-span-3 flex items-center gap-2.5">
            <button
              type="submit"
              disabled={isLoading || rollNo.trim().length === 0}
              className="flex-1 h-12 min-h-[48px] bg-[#00B074] hover:bg-[#009A65] text-white font-semibold text-sm rounded-xl shadow-sm shadow-[#00B074]/25 hover:shadow-md hover:shadow-[#00B074]/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none whitespace-nowrap active:scale-[0.98]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 text-white animate-spin" />
                  <span>Checking...</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  <span>Check Result</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onReset}
              disabled={isLoading}
              title="Reset search and filters"
              aria-label="Reset search"
              className="h-12 w-12 min-h-[48px] bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-600 hover:text-rose-600 border border-slate-200 rounded-xl transition-all flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50 active:scale-[0.98]"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Recent Searches Row */}
        {recentRolls.length > 0 && (
          <div className="pt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 select-none">
              <History className="w-3.5 h-3.5 text-slate-400" />
              <span>Recent:</span>
            </span>
            {recentRolls.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => handleRecentClick(r)}
                className={`font-mono tabular-nums text-xs font-medium px-2.5 py-1 rounded-lg border transition-all cursor-pointer active:scale-[0.97] ${
                  rollNo === r
                    ? 'bg-[#EBF7F0] text-[#009A65] border-emerald-300 font-semibold'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
                title={`Click to search registration ${r}`}
              >
                {r}
              </button>
            ))}
            <button
              type="button"
              onClick={handleClearHistory}
              className="text-xs font-medium text-slate-400 hover:text-rose-600 hover:underline cursor-pointer ml-1"
              title="Clear recent searches"
            >
              Clear
            </button>
          </div>
        )}
      </form>
    </section>
  );
};
