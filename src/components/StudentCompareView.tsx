import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  RotateCcw,
  Share2,
  Loader2,
  AlertCircle,
  Trophy,
  CheckCircle2,
  XCircle,
  Calendar,
  Hash,
  History,
  X,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import {
  BPUT_SESSIONS,
  BputStudentDetails,
  BputMarksData,
  BputResultListItem,
  BputGradeSubject,
  classifyBacklogGrade,
} from '../types/bput';
import {
  getStudentAllSessions,
  getStudentResultsList,
  getStudentDetails,
  getStudentMarksAndGrades,
} from '../services/bputApi';

const MIN_COMPARE_STUDENTS = 2;
const MAX_COMPARE_STUDENTS = 8;

const STUDENT_ACCENTS = [
  { badge: 'bg-[#00B074] text-white', tag: 'bg-emerald-50 text-emerald-800 border-emerald-200', text: 'text-[#00B074]' },
  { badge: 'bg-blue-600 text-white', tag: 'bg-blue-50 text-blue-800 border-blue-200', text: 'text-blue-600' },
  { badge: 'bg-teal-600 text-white', tag: 'bg-teal-50 text-teal-800 border-teal-200', text: 'text-teal-600' },
  { badge: 'bg-indigo-600 text-white', tag: 'bg-indigo-50 text-indigo-800 border-indigo-200', text: 'text-indigo-600' },
  { badge: 'bg-amber-600 text-white', tag: 'bg-amber-50 text-amber-800 border-amber-200', text: 'text-amber-600' },
  { badge: 'bg-cyan-600 text-white', tag: 'bg-cyan-50 text-cyan-800 border-cyan-200', text: 'text-cyan-600' },
  { badge: 'bg-purple-600 text-white', tag: 'bg-purple-50 text-purple-800 border-purple-200', text: 'text-purple-600' },
  { badge: 'bg-slate-700 text-white', tag: 'bg-slate-100 text-slate-800 border-slate-200', text: 'text-slate-700' },
];

interface PublishedSessionEntry {
  session: string;
  items: BputResultListItem[];
  marks?: BputMarksData;
}

interface ComparedStudentState {
  rollNo: string;
  details: BputStudentDetails | null;
  allSessions: PublishedSessionEntry[];
  selectedSession: string;
  selectedSemId: string;
  selectedSemName: string;
  marks: BputMarksData | null;
  error: string | null;
  isFetchingSem: boolean;
}

interface StudentCompareViewProps {
  defaultSession: string;
  prefillRollA?: string;
  initialRolls?: string[];
  initialSession?: string;
  autoStart?: boolean;
  onShareCompare?: (shareUrl: string, title: string) => void;
  onSyncUrl?: (rolls: string[], sessionName?: string) => void;
}

const GRADE_POINT_MAP: Record<string, number> = {
  O: 10,
  E: 9,
  A: 8,
  B: 7,
  C: 6,
  D: 5,
  P: 4,
  F: 0,
  'F(EX)': 0,
  'F(INT)': 0,
  'F(INT+EX)': 0,
  M: 0,
  MP: 0,
  S: 0,
  ABS: 0,
};

function getGradePoints(rawGrade?: string): number {
  const g = String(rawGrade || '').trim().toUpperCase();
  if (!g) return 0;
  if (g in GRADE_POINT_MAP) return GRADE_POINT_MAP[g];
  if (g.startsWith('F') || g.includes('ABS') || g.includes('MP')) return 0;
  const first = g.slice(0, 1);
  return GRADE_POINT_MAP[first] ?? 0;
}

function getGradeBadgeClasses(rawGrade: string, tp?: string): string {
  const info = classifyBacklogGrade(rawGrade, tp);
  if (info.isBacklog) {
    return 'bg-rose-50 text-rose-700 border-rose-200';
  }
  const g = rawGrade.trim().toUpperCase();
  if (g === 'O') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (g === 'E' || g === 'A') return 'bg-sky-50 text-sky-700 border-sky-200';
  if (g === 'B' || g === 'C') return 'bg-amber-50 text-amber-700 border-amber-200';
  return 'bg-slate-50 text-slate-700 border-slate-200';
}

function computeStudentMetrics(marks: BputMarksData | null) {
  if (!marks || !marks.grades || marks.grades.length === 0) {
    return {
      sgpa: 0,
      credits: 0,
      creditPoints: 0,
      totalSubjects: 0,
      passedSubjects: 0,
      backlogCount: 0,
      theoryAvgPoint: 0,
      practicalAvgPoint: 0,
      theoryCount: 0,
      practicalCount: 0,
    };
  }

  let calcCredits = 0;
  let calcCreditPoints = 0;
  let passedSubjects = 0;
  let backlogCount = 0;
  let theoryPointsSum = 0;
  let theoryCount = 0;
  let practicalPointsSum = 0;
  let practicalCount = 0;

  marks.grades.forEach((sub) => {
    const credits =
      typeof sub.subjectCredits === 'number'
        ? sub.subjectCredits
        : parseFloat(String(sub.subjectCredits || 0)) || 0;
    const pts = typeof sub.points === 'number' ? sub.points : getGradePoints(sub.grade);
    const backlog = classifyBacklogGrade(sub.grade, sub.subjectTP).isBacklog;

    calcCredits += credits;
    calcCreditPoints += credits * pts;
    if (backlog) {
      backlogCount += 1;
    } else {
      passedSubjects += 1;
    }

    const tp = String(sub.subjectTP || '').trim().toUpperCase();
    const isPractical =
      tp === 'P' ||
      tp === 'S' ||
      tp.includes('LAB') ||
      sub.subjectName.toLowerCase().includes('lab') ||
      sub.subjectName.toLowerCase().includes('practical');

    if (isPractical) {
      practicalPointsSum += pts;
      practicalCount += 1;
    } else {
      theoryPointsSum += pts;
      theoryCount += 1;
    }
  });

  const apiSgpa = parseFloat(String(marks.sgpadetails?.sgpa || 0)) || 0;
  const apiCredits =
    parseFloat(String(marks.sgpadetails?.cretits || marks.sgpadetails?.credits || 0)) || 0;

  const finalCredits = apiCredits > 0 ? apiCredits : calcCredits;
  const finalSgpa =
    apiSgpa > 0
      ? apiSgpa
      : finalCredits > 0
      ? Math.round((calcCreditPoints / finalCredits) * 100) / 100
      : 0;

  return {
    sgpa: finalSgpa,
    credits: finalCredits,
    creditPoints: Math.round(calcCreditPoints * 10) / 10,
    totalSubjects: marks.grades.length,
    passedSubjects,
    backlogCount,
    theoryAvgPoint: theoryCount > 0 ? Math.round((theoryPointsSum / theoryCount) * 100) / 100 : 0,
    practicalAvgPoint:
      practicalCount > 0 ? Math.round((practicalPointsSum / practicalCount) * 100) / 100 : 0,
    theoryCount,
    practicalCount,
  };
}

const createEmptyStudentState = (rollNo = ''): ComparedStudentState => ({
  rollNo,
  details: null,
  allSessions: [],
  selectedSession: '',
  selectedSemId: '',
  selectedSemName: '',
  marks: null,
  error: null,
  isFetchingSem: false,
});

function buildInitialRollInputs(initialRolls?: string[], prefillRollA?: string): string[] {
  const cleaned = (initialRolls || [])
    .map((r) => r.trim().replace(/\D/g, '').slice(0, 10))
    .filter(Boolean)
    .slice(0, MAX_COMPARE_STUDENTS);

  if (cleaned.length >= MIN_COMPARE_STUDENTS) return cleaned;
  if (cleaned.length === 1) return [cleaned[0], ''];
  return [prefillRollA || '', ''];
}

export const StudentCompareView: React.FC<StudentCompareViewProps> = ({
  defaultSession,
  prefillRollA = '',
  initialRolls = [],
  initialSession = '',
  autoStart = false,
  onShareCompare,
  onSyncUrl,
}) => {
  const [rollInputs, setRollInputs] = useState<string[]>(() =>
    buildInitialRollInputs(initialRolls, prefillRollA)
  );
  const [preferredSession, setPreferredSession] = useState<string>(
    initialSession || defaultSession || 'Even-(2025-26)'
  );
  const [isComparing, setIsComparing] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [recentRolls, setRecentRolls] = useState<string[]>([]);

  const [students, setStudents] = useState<ComparedStudentState[]>([]);
  const [rowFilter, setRowFilter] = useState<'all' | 'diff' | 'shared' | 'backlog'>('all');

  useEffect(() => {
    try {
      const stored = localStorage.getItem('bput_recent_rolls');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setRecentRolls(parsed.slice(0, 8));
        }
      }
    } catch {}
  }, []);

  // Auto-compare on mount when deep-linked (?mode=compare&rolls=... or ?r1=...&r2=...)
  useEffect(() => {
    const validInit = (initialRolls || [])
      .map((r) => r.trim().replace(/\D/g, ''))
      .filter((r) => r.length === 10)
      .slice(0, MAX_COMPARE_STUDENTS);

    if (autoStart && validInit.length >= MIN_COMPARE_STUDENTS) {
      runComparison(validInit, initialSession || preferredSession);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchSingleStudentFull = async (
    targetRoll: string,
    targetSession: string
  ): Promise<ComparedStudentState> => {
    const clean = targetRoll.trim().replace(/\D/g, '');
    const state = createEmptyStudentState(clean);

    try {
      const pref =
        targetSession && targetSession !== 'default_option' ? targetSession : undefined;
      let multiRes: Awaited<ReturnType<typeof getStudentAllSessions>> | null = null;
      try {
        multiRes = await getStudentAllSessions(clean, pref);
      } catch {
        multiRes = null;
      }

      if (multiRes?.studentDetails) {
        state.details = multiRes.studentDetails;
      }

      if (multiRes?.allPublished && multiRes.allPublished.length > 0) {
        state.allSessions = multiRes.allPublished;

        const exactMatch =
          pref && multiRes.allPublished.find((s) => s.session === pref && s.items.length > 0);
        const picked = exactMatch || multiRes.allPublished[0];
        const firstItem = picked.items[0];

        state.selectedSession = picked.session;
        state.selectedSemId = firstItem?.semId || '';
        state.selectedSemName =
          firstItem?.semester || (firstItem?.semId ? `Sem ${firstItem.semId}` : '');

        if (picked.marks) {
          state.marks = picked.marks;
        } else if (firstItem) {
          const [detailsRes, marksRes] = await Promise.allSettled([
            state.details ? Promise.resolve(null) : getStudentDetails(clean),
            getStudentMarksAndGrades(clean, firstItem.semId, picked.session),
          ]);
          if (
            detailsRes.status === 'fulfilled' &&
            detailsRes.value &&
            'data' in detailsRes.value &&
            detailsRes.value.data
          ) {
            state.details = detailsRes.value.data;
          }
          if (marksRes.status === 'fulfilled' && marksRes.value?.data) {
            state.marks = marksRes.value.data;
          }
        }
        return state;
      }

      const fallbackSess =
        targetSession && targetSession !== 'default_option' ? targetSession : 'Even-(2025-26)';
      const [listRes, detailsRes] = await Promise.allSettled([
        getStudentResultsList(clean, fallbackSess),
        getStudentDetails(clean),
      ]);

      if (detailsRes.status === 'fulfilled' && detailsRes.value?.data) {
        state.details = detailsRes.value.data;
      }

      if (listRes.status === 'fulfilled' && listRes.value?.data?.length > 0) {
        const items = listRes.value.data;
        const first = items[0];
        const sessName = first.examSession || fallbackSess;
        state.allSessions = [{ session: sessName, items }];
        state.selectedSession = sessName;
        state.selectedSemId = first.semId;
        state.selectedSemName = first.semester || `Sem ${first.semId}`;

        const marksRes = await getStudentMarksAndGrades(
          first.rollNo || clean,
          first.semId,
          sessName
        );
        if (marksRes?.data) {
          state.marks = marksRes.data;
        }
        return state;
      }

      state.error = `No published records found for Reg. No. ${clean}.`;
      return state;
    } catch (err: any) {
      state.error = err?.message || `Unable to fetch result for ${clean}.`;
      return state;
    }
  };

  const runComparison = async (rawRolls: string[], sess: string) => {
    const nonEmpty = rawRolls
      .map((r) => r.trim().replace(/\D/g, ''))
      .filter((r) => r.length > 0);

    if (nonEmpty.some((r) => r.length !== 10)) {
      setFormError('Every entered Registration Number must be exactly 10 digits.');
      return;
    }

    const uniqueRolls = Array.from(new Set(nonEmpty)).slice(0, MAX_COMPARE_STUDENTS);
    if (uniqueRolls.length < MIN_COMPARE_STUDENTS) {
      setFormError('Please enter at least 2 different 10-digit Registration Numbers to compare.');
      return;
    }
    if (uniqueRolls.length !== nonEmpty.length) {
      setFormError('Duplicate Registration Numbers detected. Please keep each student unique.');
      return;
    }

    setFormError(null);
    setIsComparing(true);

    try {
      const updated = [
        ...uniqueRolls,
        ...recentRolls.filter((r) => !uniqueRolls.includes(r)),
      ].slice(0, 8);
      setRecentRolls(updated);
      localStorage.setItem('bput_recent_rolls', JSON.stringify(updated));
    } catch {}

    onSyncUrl?.(uniqueRolls, sess);

    const results = await Promise.all(
      uniqueRolls.map((r) => fetchSingleStudentFull(r, sess))
    );

    setStudents(results);
    setIsComparing(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runComparison(rollInputs, preferredSession);
  };

  const handleUpdateRoll = (idx: number, val: string) => {
    const clean = val.replace(/\D/g, '').slice(0, 10);
    setRollInputs((prev) => prev.map((item, i) => (i === idx ? clean : item)));
  };

  const handleAddFriendSlot = () => {
    if (rollInputs.length >= MAX_COMPARE_STUDENTS) return;
    setRollInputs((prev) => [...prev, '']);
  };

  const handleRemoveFriendSlot = (idx: number) => {
    if (rollInputs.length <= MIN_COMPARE_STUDENTS) return;
    setRollInputs((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleReset = () => {
    setRollInputs(['', '']);
    setFormError(null);
    setStudents([]);
    setRowFilter('all');
    onSyncUrl?.([], preferredSession);
  };

  const handleSwitchStudentSession = async (studentIdx: number, sessionName: string) => {
    const target = students[studentIdx];
    if (!target) return;
    const entry = target.allSessions.find((s) => s.session === sessionName);
    if (!entry || entry.items.length === 0) return;

    const firstItem = entry.items[0];
    if (entry.marks) {
      setStudents((prev) =>
        prev.map((st, idx) =>
          idx === studentIdx
            ? {
                ...st,
                selectedSession: sessionName,
                selectedSemId: firstItem.semId,
                selectedSemName: firstItem.semester || `Sem ${firstItem.semId}`,
                marks: entry.marks || null,
                error: null,
              }
            : st
        )
      );
      return;
    }

    setStudents((prev) =>
      prev.map((st, idx) =>
        idx === studentIdx
          ? {
              ...st,
              selectedSession: sessionName,
              selectedSemId: firstItem.semId,
              selectedSemName: firstItem.semester || `Sem ${firstItem.semId}`,
              isFetchingSem: true,
              error: null,
            }
          : st
      )
    );

    try {
      const marksRes = await getStudentMarksAndGrades(
        target.rollNo,
        firstItem.semId,
        sessionName
      );
      setStudents((prev) =>
        prev.map((st, idx) =>
          idx === studentIdx
            ? {
                ...st,
                marks: marksRes?.data || null,
                isFetchingSem: false,
                allSessions: st.allSessions.map((s) =>
                  s.session === sessionName ? { ...s, marks: marksRes?.data } : s
                ),
              }
            : st
        )
      );
    } catch (err: any) {
      setStudents((prev) =>
        prev.map((st, idx) =>
          idx === studentIdx
            ? {
                ...st,
                isFetchingSem: false,
                error: err?.message || 'Failed to load session marks.',
              }
            : st
        )
      );
    }
  };

  const handleShareClick = () => {
    const validRolls = (
      students.length >= MIN_COMPARE_STUDENTS
        ? students.map((s) => s.rollNo)
        : rollInputs.map((r) => r.trim().replace(/\D/g, ''))
    ).filter((r) => r.length === 10);

    if (validRolls.length < MIN_COMPARE_STUDENTS) {
      setFormError('Enter at least 2 valid 10-digit Registration Numbers to share comparison.');
      return;
    }

    const p = new URLSearchParams();
    p.set('mode', 'compare');
    p.set('rolls', validRolls.join(','));
    if (preferredSession && preferredSession !== 'default_option') {
      p.set('session', preferredSession);
    }
    const shareUrl = `${window.location.origin}${window.location.pathname}?${p.toString()}`;
    onShareCompare?.(
      shareUrl,
      `BPUT Result Compare (${validRolls.length} Students)`
    );
  };

  const handleQuickFill = (r: string) => {
    if (rollInputs.includes(r)) return;
    const emptyIdx = rollInputs.findIndex((val) => val.length < 10);
    if (emptyIdx !== -1) {
      setRollInputs((prev) => prev.map((v, i) => (i === emptyIdx ? r : v)));
    } else if (rollInputs.length < MAX_COMPARE_STUDENTS) {
      setRollInputs((prev) => [...prev, r]);
    } else {
      setFormError(`Maximum ${MAX_COMPARE_STUDENTS} students can be compared at once.`);
    }
  };

  const readyCount = rollInputs.filter((r) => r.trim().replace(/\D/g, '').length === 10).length;
  const hasComparisonData = students.length >= MIN_COMPARE_STUDENTS;

  const studentMetricsList = useMemo(
    () => students.map((st) => computeStudentMetrics(st.marks)),
    [students]
  );

  const loadedIndices = useMemo(
    () => students.map((st, i) => (st.marks ? i : -1)).filter((i) => i !== -1),
    [students]
  );

  const leaderboard = useMemo(() => {
    return loadedIndices
      .map((idx) => ({
        idx,
        rollNo: students[idx].rollNo,
        name:
          students[idx].details?.studentName?.split(' ').slice(0, 2).join(' ') ||
          students[idx].rollNo,
        sgpa: studentMetricsList[idx].sgpa,
        backlogCount: studentMetricsList[idx].backlogCount,
      }))
      .sort((a, b) => b.sgpa - a.sgpa);
  }, [loadedIndices, students, studentMetricsList]);

  const groupAverageSgpa = useMemo(() => {
    if (leaderboard.length === 0) return 0;
    const sum = leaderboard.reduce((acc, item) => acc + item.sgpa, 0);
    return Math.round((sum / leaderboard.length) * 100) / 100;
  }, [leaderboard]);

  const alignedRows = useMemo(() => {
    if (students.length === 0) return [];

    const rowMap = new Map<
      string,
      {
        key: string;
        code: string;
        name: string;
        tp: string;
        credits: string;
        subjectsByStudent: Array<BputGradeSubject | undefined>;
        pointsByStudent: Array<number | null>;
      }
    >();

    students.forEach((st, studentIdx) => {
      const grades = st.marks?.grades || [];
      grades.forEach((sub, subIdx) => {
        const normCode = String(sub.subjectCODE || sub.subjectName || `SUB-${subIdx}`)
          .trim()
          .toUpperCase();

        let existing = rowMap.get(normCode);
        if (!existing) {
          existing = {
            key: normCode,
            code: sub.subjectCODE || '-',
            name: sub.subjectName || '-',
            tp: sub.subjectTP || '-',
            credits: String(sub.subjectCredits ?? '-'),
            subjectsByStudent: new Array(students.length).fill(undefined),
            pointsByStudent: new Array(students.length).fill(null),
          };
          rowMap.set(normCode, existing);
        }

        existing.subjectsByStudent[studentIdx] = sub;
        existing.pointsByStudent[studentIdx] = getGradePoints(sub.grade);
      });
    });

    return Array.from(rowMap.values()).map((row) => {
      const validPoints = row.pointsByStudent.filter((p): p is number => p !== null);
      const presentCount = validPoints.length;
      const maxPt = validPoints.length > 0 ? Math.max(...validPoints) : null;
      const minPt = validPoints.length > 0 ? Math.min(...validPoints) : null;
      const hasDiff = maxPt !== null && minPt !== null && maxPt !== minPt;
      const hasBacklog = row.subjectsByStudent.some(
        (sub) => sub && classifyBacklogGrade(sub.grade, sub.subjectTP).isBacklog
      );

      return {
        ...row,
        presentCount,
        maxPt,
        minPt,
        hasDiff,
        hasBacklog,
        isShared: presentCount >= 2,
      };
    });
  }, [students]);

  const filteredRows = useMemo(() => {
    if (rowFilter === 'diff') return alignedRows.filter((r) => r.hasDiff);
    if (rowFilter === 'shared') return alignedRows.filter((r) => r.isShared);
    if (rowFilter === 'backlog') return alignedRows.filter((r) => r.hasBacklog);
    return alignedRows;
  }, [alignedRows, rowFilter]);

  const getShortLabel = (idx: number) => {
    const st = students[idx];
    if (!st) return `Friend ${idx + 1}`;
    return st.details?.studentName?.split(' ').slice(0, 2).join(' ') || `S${idx + 1}`;
  };

  return (
    <div id="compare-mode-panel" className="space-y-6">
      {/* Search & Multi-Friend Input Card */}
      <section className="bg-[#FAFBFD] rounded-2xl border border-slate-200/80 p-4 sm:p-6 no-print select-none">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-slate-200/70">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#EBF7F0] border border-emerald-200/80 text-[#009A65] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-cabinet font-extrabold text-slate-900 leading-tight">
                Compare Friends&apos; Results (2 to 8 Students)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Compare SGPA rankings, credits, and subject-by-subject grades side by side
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="text-xs font-mono tabular-nums font-medium text-slate-600">
              {rollInputs.length} / {MAX_COMPARE_STUDENTS} slots
            </span>
            {loadedIndices.length >= MIN_COMPARE_STUDENTS && onShareCompare && (
              <button
                type="button"
                onClick={handleShareClick}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-[#FAFCFB] hover:border-emerald-300 text-slate-700 hover:text-[#009A65] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-2xs"
              >
                <Share2 className="w-3.5 h-3.5 text-[#00B074]" />
                <span>Share Link</span>
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Dynamic Grid of 2 to 8 Student Roll Number Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {rollInputs.map((val, idx) => {
              const accent = STUDENT_ACCENTS[idx % STUDENT_ACCENTS.length];
              return (
                <div key={idx}>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor={`compare-roll-${idx}`}
                      className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
                    >
                      <span
                        className={`w-5 h-5 rounded-md inline-flex items-center justify-center text-[11px] font-mono font-bold ${accent.badge}`}
                      >
                        {idx + 1}
                      </span>
                      <span>{idx === 0 ? 'Your Reg. No.' : `Friend ${idx + 1}`}</span>
                    </label>

                    {rollInputs.length > MIN_COMPARE_STUDENTS && (
                      <button
                        type="button"
                        onClick={() => handleRemoveFriendSlot(idx)}
                        disabled={isComparing}
                        title={`Remove slot ${idx + 1}`}
                        aria-label={`Remove Friend ${idx + 1}`}
                        className="text-slate-400 hover:text-rose-600 p-0.5 cursor-pointer transition-colors disabled:opacity-40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="relative">
                    <Hash className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${accent.text}`} />
                    <input
                      id={`compare-roll-${idx}`}
                      type="text"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder={`10-digit Roll #${idx + 1}`}
                      value={val}
                      onChange={(e) => handleUpdateRoll(idx, e.target.value)}
                      disabled={isComparing}
                      className="w-full h-11 bg-[#FAFBFD] focus:bg-white border border-slate-200 focus:border-[#00B074] focus:ring-4 focus:ring-emerald-500/10 rounded-xl pl-9 pr-8 text-sm font-mono font-semibold tracking-wider text-slate-900 outline-none placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 disabled:bg-slate-100 tabular-nums transition-all"
                    />
                    {val && (
                      <button
                        type="button"
                        onClick={() => handleUpdateRoll(idx, '')}
                        aria-label={`Clear Roll ${idx + 1}`}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Add Friend Slot Card Button (when < 8) */}
            {rollInputs.length < MAX_COMPARE_STUDENTS && (
              <div className="flex flex-col justify-end">
                <button
                  type="button"
                  onClick={handleAddFriendSlot}
                  disabled={isComparing}
                  className="h-11 w-full bg-[#FAFBFD] hover:bg-[#EBF7F0]/70 text-slate-700 hover:text-[#009A65] border border-dashed border-slate-300 hover:border-[#00B074] rounded-xl px-3 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Friend ({rollInputs.length}/{MAX_COMPARE_STUDENTS})</span>
                </button>
              </div>
            )}
          </div>

          {/* Bottom Controls Row: Session + Compare CTA + Reset */}
          <div className="pt-2 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-6 lg:col-span-5">
              <label
                htmlFor="compare-session-select"
                className="text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5 text-[#00B074]" />
                <span>Target Academic Session</span>
              </label>
              <select
                id="compare-session-select"
                value={preferredSession}
                onChange={(e) => setPreferredSession(e.target.value)}
                disabled={isComparing}
                className="w-full h-12 bg-[#FAFBFD] focus:bg-white border border-slate-200 focus:border-[#00B074] focus:ring-4 focus:ring-emerald-500/10 rounded-xl px-3.5 text-sm font-medium text-slate-900 outline-none cursor-pointer disabled:bg-slate-100 transition-all"
              >
                {BPUT_SESSIONS.map((sess) => (
                  <option key={sess} value={sess}>
                    {sess}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-6 lg:col-span-7 flex items-center gap-2.5">
              <button
                type="submit"
                disabled={isComparing || readyCount < MIN_COMPARE_STUDENTS}
                className="flex-1 h-12 min-h-[48px] bg-[#00B074] hover:bg-[#009A65] text-white font-semibold text-sm rounded-xl shadow-sm shadow-[#00B074]/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {isComparing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Fetching {readyCount} Students...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    <span>
                      Compare {readyCount >= 2 ? `${readyCount} Students` : 'Friends'}
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReset}
                disabled={isComparing}
                title="Reset all comparison inputs"
                aria-label="Reset comparison"
                className="h-12 w-12 min-h-[48px] bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-600 hover:text-rose-600 border border-slate-200 rounded-xl transition-colors flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick-fill from Recent Searches */}
          {recentRolls.length > 0 && (
            <div className="pt-1 flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <History className="w-3.5 h-3.5 text-slate-400" />
                <span>Quick Fill:</span>
              </span>
              {recentRolls.map((r) => {
                const slotIdx = rollInputs.indexOf(r);
                const accent =
                  slotIdx >= 0 ? STUDENT_ACCENTS[slotIdx % STUDENT_ACCENTS.length] : null;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleQuickFill(r)}
                    className={`font-mono tabular-nums text-xs font-medium px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                      accent
                        ? accent.tag
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                    }`}
                  >
                    {r}
                    {slotIdx >= 0 ? ` (#${slotIdx + 1})` : ''}
                  </button>
                );
              })}
            </div>
          )}

          {formError && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 flex items-center gap-2.5 text-xs font-medium text-rose-800">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
        </form>
      </section>

      {/* Loading Indicator */}
      {isComparing && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-8 text-center">
          <div className="inline-block w-8 h-8 border-2 border-slate-200 border-t-[#00B074] rounded-full animate-spin mb-3" />
          <p className="text-sm font-semibold text-slate-900">
            Fetching all {readyCount} students&apos; marksheets &amp; published sessions simultaneously...
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Building side-by-side comparison matrix
          </p>
        </div>
      )}

      {/* Comparison Workspace */}
      {!isComparing && hasComparisonData && (
        <div className="space-y-6 animate-fade-slide-up">
          {/* Group Ranking Leaderboard Banner */}
          {leaderboard.length >= MIN_COMPARE_STUDENTS && (
            <section className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.06)] p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/70">
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                    <Trophy className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      Group Leader · {leaderboard.length} Students Compared
                    </p>
                    <p className="text-base sm:text-lg font-cabinet font-extrabold text-slate-900 leading-tight">
                      #1 {leaderboard[0].name} —{' '}
                      <span className="text-[#00B074] font-mono tabular-nums">
                        {leaderboard[0].sgpa.toFixed(2)} SGPA
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600 tabular-nums">
                  <span>
                    Group Avg:{' '}
                    <strong className="font-mono text-slate-900">
                      {groupAverageSgpa.toFixed(2)} SGPA
                    </strong>
                  </span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span>
                    All Clear:{' '}
                    <strong className="font-mono text-[#009A65]">
                      {leaderboard.filter((l) => l.backlogCount === 0).length}/{leaderboard.length}
                    </strong>
                  </span>
                </div>
              </div>

              {/* Ranked SGPA Strip */}
              <div className="flex flex-wrap items-center gap-2">
                {leaderboard.map((item, rank) => {
                  const accent = STUDENT_ACCENTS[item.idx % STUDENT_ACCENTS.length];
                  return (
                    <div
                      key={item.rollNo}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200/80 bg-[#FAFBFD] text-xs font-medium"
                    >
                      <span
                        className={`px-1.5 py-0.5 rounded-md font-mono font-bold text-[10px] ${accent.badge}`}
                      >
                        #{rank + 1}
                      </span>
                      <span className="text-slate-800 font-semibold">{item.name}</span>
                      <span className="font-mono font-bold text-[#009A65] tabular-nums">
                        {item.sgpa.toFixed(2)}
                      </span>
                      {item.backlogCount > 0 && (
                        <span className="text-rose-600 font-mono text-[11px] tabular-nums">
                          ({item.backlogCount}F)
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Student Summary Cards Grid (2..8 Students) */}
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 ${
              students.length >= 3 ? 'xl:grid-cols-3' : ''
            } ${students.length >= 4 ? '2xl:grid-cols-4' : ''} gap-4`}
          >
            {students.map((st, idx) => {
              const metrics = studentMetricsList[idx];
              const accent = STUDENT_ACCENTS[idx % STUDENT_ACCENTS.length];
              return (
                <section
                  key={`${st.rollNo}-${idx}`}
                  className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between gap-3.5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold ${accent.badge}`}
                          >
                            S{idx + 1}
                          </span>
                          <span className="text-xs font-mono text-slate-500 tabular-nums truncate">
                            {st.rollNo}
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-cabinet font-extrabold text-slate-900 truncate">
                          {st.details?.studentName || `Reg No: ${st.rollNo}`}
                        </h3>
                        <p className="text-xs text-slate-500 truncate mt-0.5">
                          {st.details?.branchName || 'BPUT Student'}
                        </p>
                      </div>

                      {st.marks && (
                        <div className="text-right shrink-0">
                          <div className="text-[11px] font-medium text-slate-500">SGPA</div>
                          <div className="text-xl sm:text-2xl font-cabinet font-black text-slate-900 tabular-nums">
                            {metrics.sgpa.toFixed(2)}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Independent Session Switcher per Student */}
                    {st.allSessions.length > 0 && (
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <label
                          htmlFor={`session-switch-${idx}`}
                          className="text-xs font-medium text-slate-500 shrink-0"
                        >
                          Session:
                        </label>
                        <select
                          id={`session-switch-${idx}`}
                          value={st.selectedSession}
                          disabled={st.isFetchingSem}
                          onChange={(e) => handleSwitchStudentSession(idx, e.target.value)}
                          className="flex-1 min-w-0 h-9 bg-[#FAFBFD] border border-slate-200 focus:border-[#00B074] rounded-lg px-2 text-xs font-medium text-slate-800 cursor-pointer outline-none"
                        >
                          {st.allSessions.map((s) => {
                            const semLabel =
                              s.items[0]?.semester || `Sem ${s.items[0]?.semId || ''}`;
                            return (
                              <option key={s.session} value={s.session}>
                                {s.session} ({semLabel})
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    )}

                    {st.isFetchingSem && (
                      <div className="mt-3 flex items-center gap-2 text-xs font-medium text-slate-600">
                        <Loader2 className="w-4 h-4 animate-spin text-[#00B074]" />
                        <span>Loading semester grades...</span>
                      </div>
                    )}

                    {st.error && !st.isFetchingSem && (
                      <div className="mt-3 bg-rose-50 border border-rose-200 rounded-xl p-2.5 text-xs font-medium text-rose-800 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                        <span>{st.error}</span>
                      </div>
                    )}
                  </div>

                  {st.marks && !st.isFetchingSem && (
                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-xs tabular-nums">
                      <div>
                        <span className="text-[11px] text-slate-500 block">Credits</span>
                        <span className="font-mono font-semibold text-slate-900">
                          {metrics.credits} cr
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-500 block">Cleared</span>
                        <span className="font-mono font-semibold text-emerald-700">
                          {metrics.passedSubjects}/{metrics.totalSubjects}
                        </span>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-500 block">Status</span>
                        {metrics.backlogCount > 0 ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
                            <XCircle className="w-3.5 h-3.5" />
                            {metrics.backlogCount}F
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-[#009A65]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Clear
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          {/* Multi-Student Subject-by-Subject Matrix */}
          {alignedRows.length > 0 && (
            <section className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.06)] overflow-hidden">
              <div className="p-4 sm:p-6 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FAFCFB]">
                <div>
                  <h3 className="text-base sm:text-lg font-cabinet font-extrabold text-slate-900">
                    Subject-by-Subject Grade Matrix ({students.length} Students)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Scroll horizontally if needed · Highest score per subject is highlighted with ★
                  </p>
                </div>

                {/* Filter Tabs */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
                  {(
                    [
                      { id: 'all', label: `All (${alignedRows.length})` },
                      {
                        id: 'diff',
                        label: `Differences (${alignedRows.filter((r) => r.hasDiff).length})`,
                      },
                      {
                        id: 'shared',
                        label: `Shared (${alignedRows.filter((r) => r.isShared).length})`,
                      },
                      {
                        id: 'backlog',
                        label: `Backlogs (${alignedRows.filter((r) => r.hasBacklog).length})`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setRowFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                        rowFilter === tab.id
                          ? 'bg-[#00B074] text-white border-[#00B074]'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200/80 bg-slate-50/80 text-slate-600 text-xs font-semibold">
                      <th className="py-3.5 px-4 sticky left-0 z-10 bg-slate-50 border-r border-slate-200/80 min-w-[210px]">
                        Subject
                      </th>
                      <th className="py-3.5 px-3 text-center whitespace-nowrap">Cr</th>
                      {students.map((st, idx) => {
                        const accent = STUDENT_ACCENTS[idx % STUDENT_ACCENTS.length];
                        return (
                          <th
                            key={`col-head-${st.rollNo}-${idx}`}
                            className="py-3.5 px-3 text-center whitespace-nowrap min-w-[120px]"
                          >
                            <div className="inline-flex items-center gap-1.5">
                              <span
                                className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold ${accent.badge}`}
                              >
                                S{idx + 1}
                              </span>
                              <span className="truncate max-w-[95px] text-slate-800">
                                {getShortLabel(idx)}
                              </span>
                            </div>
                          </th>
                        );
                      })}
                      <th className="py-3.5 px-4 text-right whitespace-nowrap">Spread</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={students.length + 3}
                          className="py-8 text-center text-xs font-medium text-slate-500"
                        >
                          No subjects match this filter. Try switching to &quot;All&quot;.
                        </td>
                      </tr>
                    ) : (
                      filteredRows.map((row) => (
                        <tr
                          key={row.key}
                          className={`hover:bg-slate-50/70 transition-colors ${
                            row.hasBacklog ? 'bg-rose-50/30' : ''
                          }`}
                        >
                          <td className="py-3 px-4 sticky left-0 z-10 bg-white border-r border-slate-200/70">
                            <div className="font-semibold text-slate-900 leading-snug max-w-[240px]">
                              {row.name}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500 mt-0.5 tabular-nums">
                              {row.code} · {row.tp}
                            </div>
                          </td>

                          <td className="py-3 px-3 text-center font-mono font-medium text-slate-700 tabular-nums whitespace-nowrap">
                            {row.credits}
                          </td>

                          {students.map((_, idx) => {
                            const sub = row.subjectsByStudent[idx];
                            const pts = row.pointsByStudent[idx];
                            const isTopScore =
                              row.hasDiff &&
                              pts !== null &&
                              row.maxPt !== null &&
                              pts === row.maxPt &&
                              pts > 0;

                            return (
                              <td
                                key={`cell-${row.key}-${idx}`}
                                className="py-3 px-3 text-center whitespace-nowrap"
                              >
                                {sub ? (
                                  <span
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-mono font-semibold tabular-nums ${getGradeBadgeClasses(
                                      sub.grade,
                                      sub.subjectTP
                                    )} ${isTopScore ? 'ring-2 ring-emerald-400/60' : ''}`}
                                  >
                                    {isTopScore && (
                                      <span className="text-amber-500" title="Highest in group">
                                        ★
                                      </span>
                                    )}
                                    <span>{sub.grade}</span>
                                    <span className="opacity-70 text-[10px]">({pts})</span>
                                  </span>
                                ) : (
                                  <span className="text-xs text-slate-300 font-mono">N/A</span>
                                )}
                              </td>
                            );
                          })}

                          <td className="py-3 px-4 text-right whitespace-nowrap text-xs font-mono tabular-nums">
                            {row.presentCount < 2 ? (
                              <span className="text-slate-400">Single</span>
                            ) : !row.hasDiff ? (
                              <span className="text-slate-500">All Equal</span>
                            ) : (
                              <span className="text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md font-semibold">
                                {row.minPt} → {row.maxPt} pts
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
