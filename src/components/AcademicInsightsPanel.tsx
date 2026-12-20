import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import {
  BputMarksData,
  BputResultListItem,
  classifyBacklogGrade,
} from '../types/bput';

interface PublishedSessionEntry {
  session: string;
  items: BputResultListItem[];
  marks?: BputMarksData;
}

interface AcademicInsightsPanelProps {
  allSessionsList: PublishedSessionEntry[];
  activeSession?: string;
  onSelectSession?: (session: string) => void;
}

interface TrendPoint {
  session: string;
  shortLabel: string;
  semLabel: string;
  sgpa: number;
  credits: number;
  backlogCount: number;
  orderKey: number;
}

interface BacklogHistoryRow {
  code: string;
  name: string;
  subjectTP: string;
  credits: string;
  attempts: Array<{
    session: string;
    grade: string;
    isBacklog: boolean;
    orderKey: number;
  }>;
  latestGrade: string;
  status: 'PENDING' | 'CLEARED';
  clearedInSession?: string;
  firstFailedSession: string;
}

function parseSessionOrderKey(sessionStr: string, semId?: string): number {
  const yearMatch = sessionStr.match(/(\d{4})/);
  const baseYear = yearMatch ? parseInt(yearMatch[1], 10) : 0;
  const lower = sessionStr.toLowerCase();

  let phase = 0;
  if (lower.includes('odd')) phase = 1;
  else if (lower.includes('even')) phase = 2;
  else if (lower.includes('supp') || lower.includes('special') || lower.includes('re-exam')) phase = 3;

  const semNum = parseInt(String(semId || '').replace(/\D/g, ''), 10) || 0;
  return baseYear * 100 + phase * 10 + Math.min(semNum, 9);
}

function shortenSessionLabel(session: string): string {
  const yearMatch = session.match(/(\d{4})[-/](\d{2,4})/);
  const yr = yearMatch ? yearMatch[1].slice(2) : '';
  const lower = session.toLowerCase();
  if (lower.includes('odd')) return `Odd '${yr}`;
  if (lower.includes('even')) return `Even '${yr}`;
  if (lower.includes('supp')) return `Sup '${yr}`;
  if (lower.includes('special')) return `Sp '${yr}`;
  return session.slice(0, 8);
}

export const AcademicInsightsPanel: React.FC<AcademicInsightsPanelProps> = ({
  allSessionsList,
  activeSession,
  onSelectSession,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [backlogFilter, setBacklogFilter] = useState<'all' | 'pending' | 'cleared'>('all');

  // Chronological trend points (oldest -> newest)
  const trendPoints = useMemo<TrendPoint[]>(() => {
    const raw: TrendPoint[] = [];

    allSessionsList.forEach((entry) => {
      const sgpaRaw = entry.marks?.sgpadetails?.sgpa;
      const sgpa = parseFloat(String(sgpaRaw ?? ''));
      if (!Number.isFinite(sgpa) || sgpa <= 0) return;

      const creditsRaw = entry.marks?.sgpadetails?.cretits ?? entry.marks?.sgpadetails?.credits ?? 0;
      const credits = parseFloat(String(creditsRaw)) || 0;
      const grades = entry.marks?.grades || [];
      const backlogCount = grades.filter((g) => classifyBacklogGrade(g.grade, g.subjectTP).isBacklog).length;
      const semId = entry.items[0]?.semId;
      const semName = entry.items[0]?.semester || (semId ? `Sem ${semId}` : 'Semester');

      raw.push({
        session: entry.session,
        shortLabel: shortenSessionLabel(entry.session),
        semLabel: semName,
        sgpa,
        credits,
        backlogCount,
        orderKey: parseSessionOrderKey(entry.session, semId),
      });
    });

    return raw.sort((a, b) => a.orderKey - b.orderKey);
  }, [allSessionsList]);

  // Consolidated backlog history across all loaded sessions
  const backlogHistory = useMemo<BacklogHistoryRow[]>(() => {
    const sortedSessions = [...allSessionsList]
      .filter((entry) => entry.marks?.grades && entry.marks.grades.length > 0)
      .sort(
        (a, b) =>
          parseSessionOrderKey(a.session, a.items[0]?.semId) -
          parseSessionOrderKey(b.session, b.items[0]?.semId)
      );

    const subjectAttempts = new Map<
      string,
      {
        code: string;
        name: string;
        subjectTP: string;
        credits: string;
        attempts: BacklogHistoryRow['attempts'];
      }
    >();

    sortedSessions.forEach((entry) => {
      const orderKey = parseSessionOrderKey(entry.session, entry.items[0]?.semId);
      (entry.marks?.grades || []).forEach((g) => {
        const code = String(g.subjectCODE || '').trim().toUpperCase();
        if (!code) return;
        const info = classifyBacklogGrade(g.grade, g.subjectTP);
        let rec = subjectAttempts.get(code);
        if (!rec) {
          rec = {
            code: g.subjectCODE,
            name: g.subjectName || g.subjectCODE,
            subjectTP: g.subjectTP || '',
            credits: String(g.subjectCredits ?? '-'),
            attempts: [],
          };
          subjectAttempts.set(code, rec);
        }
        rec.attempts.push({
          session: entry.session,
          grade: info.isBacklog ? info.displayGrade : g.grade,
          isBacklog: info.isBacklog,
          orderKey,
        });
      });
    });

    const rows: BacklogHistoryRow[] = [];
    subjectAttempts.forEach((rec) => {
      const failedAttempts = rec.attempts.filter((a) => a.isBacklog);
      if (failedAttempts.length === 0) return;

      const lastAttempt = rec.attempts[rec.attempts.length - 1];
      const firstFail = failedAttempts[0];
      const isCleared = !lastAttempt.isBacklog;

      rows.push({
        code: rec.code,
        name: rec.name,
        subjectTP: rec.subjectTP,
        credits: rec.credits,
        attempts: rec.attempts,
        latestGrade: lastAttempt.grade,
        status: isCleared ? 'CLEARED' : 'PENDING',
        clearedInSession: isCleared ? lastAttempt.session : undefined,
        firstFailedSession: firstFail.session,
      });
    });

    // Pending backlogs first, then cleared
    return rows.sort((a, b) => {
      if (a.status !== b.status) return a.status === 'PENDING' ? -1 : 1;
      return a.code.localeCompare(b.code);
    });
  }, [allSessionsList]);

  const pendingBacklogs = backlogHistory.filter((b) => b.status === 'PENDING');
  const clearedBacklogs = backlogHistory.filter((b) => b.status === 'CLEARED');
  const filteredBacklogs =
    backlogFilter === 'pending'
      ? pendingBacklogs
      : backlogFilter === 'cleared'
      ? clearedBacklogs
      : backlogHistory;

  if (trendPoints.length === 0 && backlogHistory.length === 0) {
    return null;
  }

  // SVG chart geometry
  const svgW = 640;
  const svgH = 210;
  const padL = 36;
  const padR = 24;
  const padT = 22;
  const padB = 38;
  const chartW = svgW - padL - padR;
  const chartH = svgH - padT - padB;

  const minSgpa = Math.max(
    0,
    Math.floor(Math.min(...trendPoints.map((p) => p.sgpa), 5) - 0.5)
  );
  const maxSgpa = 10;
  const span = Math.max(1, maxSgpa - minSgpa);

  const getX = (idx: number) => {
    if (trendPoints.length <= 1) return padL + chartW / 2;
    return padL + (idx / (trendPoints.length - 1)) * chartW;
  };

  const getY = (val: number) => {
    const clamped = Math.max(minSgpa, Math.min(maxSgpa, val));
    return padT + chartH - ((clamped - minSgpa) / span) * chartH;
  };

  const linePath = trendPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(p.sgpa).toFixed(1)}`)
    .join(' ');

  const areaPath =
    trendPoints.length >= 2
      ? `${linePath} L ${getX(trendPoints.length - 1).toFixed(1)} ${(padT + chartH).toFixed(1)} L ${getX(0).toFixed(1)} ${(padT + chartH).toFixed(1)} Z`
      : '';

  const yTicks = [minSgpa, (minSgpa + maxSgpa) / 2, maxSgpa].map((v) =>
    Math.round(v * 2) / 2
  );

  const deltaFromPrev =
    trendPoints.length >= 2
      ? Math.round((trendPoints[trendPoints.length - 1].sgpa - trendPoints[trendPoints.length - 2].sgpa) * 100) / 100
      : 0;

  return (
    <section
      className="grid grid-cols-1 lg:grid-cols-12 gap-5 no-print animate-fade-slide-up"
      aria-label="Multi-Semester SGPA Trend and Backlog History"
    >
      {/* Left: Semester-by-Semester SGPA Trend Chart */}
      <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.06)] p-5 sm:p-6 flex flex-col">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#EBF7F0] border border-[#00B074]/15 text-[#009A65] flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base sm:text-lg font-cabinet font-extrabold text-slate-900 leading-tight">
                SGPA Trend Across Semesters
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tap or hover any point to inspect or open that session
              </p>
            </div>
          </div>

          {trendPoints.length >= 2 && (
            <span
              className={`font-mono tabular-nums text-xs font-semibold px-2.5 py-1 rounded-lg ${
                deltaFromPrev > 0
                  ? 'bg-[#EBF7F0] text-[#009A65]'
                  : deltaFromPrev < 0
                  ? 'bg-rose-50 text-rose-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {deltaFromPrev > 0 ? `+${deltaFromPrev.toFixed(2)}` : deltaFromPrev.toFixed(2)} latest
            </span>
          )}
        </div>

        {/* Responsive SVG Line Chart */}
        <div className="mt-4 w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-auto min-w-[300px] select-none"
            role="img"
            aria-label="Semester-by-semester SGPA progression chart"
          >
            <defs>
              <linearGradient id="sgpaAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00B074" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#00B074" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines */}
            {yTicks.map((tick) => {
              const y = getY(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padL}
                    x2={svgW - padR}
                    y1={y}
                    y2={y}
                    stroke="#E2E8F0"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-400 text-[11px]"
                    style={{ fontFamily: 'JetBrains Mono, monospace' }}
                  >
                    {tick.toFixed(1)}
                  </text>
                </g>
              );
            })}

            {/* Area fill */}
            {areaPath && <path d={areaPath} fill="url(#sgpaAreaGrad)" />}

            {/* Main connecting line */}
            {trendPoints.length >= 2 && (
              <path
                d={linePath}
                fill="none"
                stroke="#00B074"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Data points */}
            {trendPoints.map((pt, idx) => {
              const cx = getX(idx);
              const cy = getY(pt.sgpa);
              const isSelected = pt.session === activeSession;
              const isHovered = hoveredIdx === idx;
              const hasBacklog = pt.backlogCount > 0;

              return (
                <g
                  key={pt.session}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={() => onSelectSession?.(pt.session)}
                >
                  {/* Generous invisible hit area for mobile touch */}
                  <circle cx={cx} cy={cy} r="20" fill="transparent" />

                  {(isSelected || isHovered) && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r="11"
                      fill={hasBacklog ? '#FFE4E6' : '#EBF7F0'}
                    />
                  )}

                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected || isHovered ? 6 : 5}
                    fill={hasBacklog ? '#E11D48' : '#00B074'}
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />

                  <text
                    x={cx}
                    y={cy - 12}
                    textAnchor="middle"
                    className="fill-slate-800 text-[11px] font-bold"
                    style={{ fontFamily: 'JetBrains Mono, monospace' }}
                  >
                    {pt.sgpa.toFixed(2)}
                  </text>

                  <text
                    x={cx}
                    y={svgH - 12}
                    textAnchor="middle"
                    className={`text-[11px] ${
                      isSelected ? 'fill-[#009A65] font-bold' : 'fill-slate-500'
                    }`}
                    style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
                  >
                    {pt.shortLabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Right: Consolidated Backlog History Across Semesters */}
      <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.06)] p-5 sm:p-6 flex flex-col">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                pendingBacklogs.length > 0
                  ? 'bg-rose-50 border-rose-200 text-rose-600'
                  : 'bg-[#EBF7F0] border-[#00B074]/15 text-[#009A65]'
              }`}
            >
              {pendingBacklogs.length > 0 ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <ShieldCheck className="w-5 h-5" />
              )}
            </span>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-cabinet font-extrabold text-slate-900 leading-tight">
                Backlog History
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {backlogHistory.length === 0
                  ? 'Clean record across all scanned sessions'
                  : `${pendingBacklogs.length} pending · ${clearedBacklogs.length} cleared`}
              </p>
            </div>
          </div>
        </div>

        {backlogHistory.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4">
            <div className="w-12 h-12 rounded-2xl bg-[#EBF7F0] text-[#009A65] flex items-center justify-center mb-3">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <p className="font-cabinet font-extrabold text-base text-slate-900">
              Zero Backlogs Recorded
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed">
              All subjects across {allSessionsList.length} published session
              {allSessionsList.length > 1 ? 's' : ''} are cleared.
            </p>
          </div>
        ) : (
          <div className="mt-4 flex flex-col flex-1 min-h-0">
            {/* Compact filter pills */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80 text-xs font-semibold mb-3">
              {(
                [
                  { id: 'all', label: `All (${backlogHistory.length})` },
                  { id: 'pending', label: `Pending (${pendingBacklogs.length})` },
                  { id: 'cleared', label: `Cleared (${clearedBacklogs.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBacklogFilter(tab.id)}
                  className={`flex-1 py-1.5 px-2 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                    backlogFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Backlog list */}
            <div className="space-y-2.5 max-h-[250px] overflow-y-auto pr-0.5">
              {filteredBacklogs.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">
                  No subjects match this filter.
                </p>
              ) : (
                filteredBacklogs.map((row) => (
                  <div
                    key={row.code}
                    className={`p-3 rounded-2xl border text-xs ${
                      row.status === 'PENDING'
                        ? 'bg-rose-50/50 border-rose-200/80'
                        : 'bg-[#FAFCFB] border-emerald-200/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono tabular-nums font-bold text-slate-900">
                            {row.code}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="text-slate-500 font-mono tabular-nums">
                            {row.credits} Cr
                          </span>
                        </div>
                        <p className="font-semibold text-slate-800 mt-0.5 leading-snug line-clamp-2">
                          {row.name}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-lg text-[11px] font-bold font-mono tabular-nums ${
                          row.status === 'PENDING'
                            ? 'bg-rose-600 text-white'
                            : 'bg-[#EBF7F0] text-[#009A65]'
                        }`}
                      >
                        {row.status === 'PENDING' ? row.latestGrade : `Cleared (${row.latestGrade})`}
                      </span>
                    </div>

                    <div className="mt-2 pt-2 border-t border-slate-200/60 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                      <span>Failed: {row.firstFailedSession}</span>
                      {row.clearedInSession && (
                        <>
                          <span aria-hidden="true">→</span>
                          <span className="text-[#009A65] font-semibold">
                            Cleared: {row.clearedInSession}
                          </span>
                        </>
                      )}
                      {row.attempts.length > 1 && (
                        <span className="ml-auto font-mono tabular-nums text-slate-400">
                          {row.attempts.length} attempts
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
