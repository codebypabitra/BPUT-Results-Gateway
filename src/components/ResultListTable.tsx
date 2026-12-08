import React from 'react';
import { BputResultListItem } from '../types/bput';
import { FileSpreadsheet, Eye, CheckCircle2 } from 'lucide-react';

interface ResultListTableProps {
  resultsList: BputResultListItem[];
  onSelectSem: (rollNo: string, semId: string, session: string) => void;
  selectedSemId?: string;
  isFetchingDetails?: boolean;
}

export const ResultListTable: React.FC<ResultListTableProps> = ({
  resultsList,
  onSelectSem,
  selectedSemId,
  isFetchingDetails = false,
}) => {
  if (!resultsList || resultsList.length === 0) return null;

  return (
    <section
      className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.06)] overflow-hidden no-print"
      data-purpose="published-results-table"
    >
      <div className="bg-[#FAFBFD] border-b border-slate-100 px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#EBF7F0] border border-[#00B074]/15 flex items-center justify-center text-[#009A65]">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
          <h3 className="text-sm sm:text-base font-cabinet font-extrabold text-slate-900 tracking-tight">
            Published Semester Results
          </h3>
        </div>
        <span className="text-xs font-mono tabular-nums font-semibold text-[#009A65] bg-[#EBF7F0] px-3 py-1 rounded-lg">
          {resultsList.length} Result{resultsList.length > 1 ? 's' : ''} Found
        </span>
      </div>

      {/* Desktop Table View */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse">
          <thead>
            <tr className="bg-[#FAFBFD] text-slate-500 text-[11px] uppercase font-bold tracking-wider border-b border-slate-200/80">
              <th className="py-3.5 px-5 w-16 text-center" scope="col">
                S.No
              </th>
              <th className="py-3.5 px-4" scope="col">
                Course / Branch Name
              </th>
              <th className="py-3.5 px-4" scope="col">
                Academic Session
              </th>
              <th className="py-3.5 px-4 text-center" scope="col">
                Status
              </th>
              <th className="py-3.5 px-5 text-right" scope="col">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {resultsList.map((item, idx) => {
              const isSelected = selectedSemId === item.semId;
              return (
                <tr
                  key={`${item.rollNo}-${item.semId}-${idx}`}
                  className={`transition-colors ${
                    isSelected ? 'bg-[#FAFCFB]' : 'hover:bg-slate-50/70 bg-white'
                  }`}
                >
                  <td className="py-3.5 px-5 text-center font-mono tabular-nums text-xs font-semibold text-slate-400">
                    {idx + 1}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-900">
                    {item.semester ? `${item.semester} Semester` : `Semester ${item.semId}`} –{' '}
                    <span className="text-slate-600 font-medium">
                      {item.branchName || item.course || 'Degree Course'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums text-xs font-medium text-slate-700">
                    {item.examSession}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-[#EBF7F0] text-[#009A65]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Published
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => onSelectSem(item.rollNo, item.semId, item.examSession)}
                      disabled={isFetchingDetails}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#EBF7F0] text-[#009A65] border border-[#00B074]/30'
                          : 'bg-[#00B074] hover:bg-[#009A65] text-white shadow-[0_2px_10px_rgba(0,176,116,0.2)]'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{isSelected ? 'Viewing' : 'View Details'}</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Card List View (< sm) */}
      <div className="sm:hidden p-4 space-y-3">
        {resultsList.map((item, idx) => {
          const isSelected = selectedSemId === item.semId;
          return (
            <div
              key={`m-${item.rollNo}-${item.semId}-${idx}`}
              className={`p-4 rounded-2xl border transition-all ${
                isSelected
                  ? 'bg-[#FAFCFB] border-[#00B074]/40'
                  : 'bg-[#FAFBFD] border-slate-200/80'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-mono tabular-nums font-semibold text-slate-500">
                  #{idx + 1} · {item.examSession}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-[#EBF7F0] text-[#009A65]">
                  <CheckCircle2 className="w-3 h-3" />
                  Published
                </span>
              </div>

              <h4 className="font-cabinet font-extrabold text-slate-900 text-sm leading-snug">
                {item.semester ? `${item.semester} Semester` : `Semester ${item.semId}`}
              </h4>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                {item.branchName || item.course || 'Degree Course'}
              </p>

              <button
                type="button"
                onClick={() => onSelectSem(item.rollNo, item.semId, item.examSession)}
                disabled={isFetchingDetails}
                className={`mt-3.5 w-full h-11 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  isSelected
                    ? 'bg-[#EBF7F0] text-[#009A65] border border-[#00B074]/30'
                    : 'bg-[#00B074] hover:bg-[#009A65] text-white'
                }`}
              >
                <Eye className="w-4 h-4" />
                <span>{isSelected ? 'Viewing Marksheet' : 'View Semester Details'}</span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};
