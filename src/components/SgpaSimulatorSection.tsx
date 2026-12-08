import React, { useState } from 'react';
import {
  RotateCcw,
  BookOpen,
  CheckCircle2,
  AlertTriangle,
  Calculator,
} from 'lucide-react';

export interface SimulatorSubject {
  id: string;
  name: string;
  type: 'theory' | 'practical';
  credits: number;
  grade: string;
  gradePoint: number;
}

const CBCS_GRADES = [
  { grade: 'O', point: 10, label: 'O (10)' },
  { grade: 'E', point: 9, label: 'E (9)' },
  { grade: 'A', point: 8, label: 'A (8)' },
  { grade: 'B', point: 7, label: 'B (7)' },
  { grade: 'C', point: 6, label: 'C (6)' },
  { grade: 'D', point: 5, label: 'D (5)' },
  { grade: 'F', point: 0, label: 'F (0)' },
];

const CREDIT_OPTIONS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6];

const INITIAL_SUBJECTS: SimulatorSubject[] = [
  // 3 Theory Subjects with 3 credits each
  { id: 't1', name: 'Theory Subject 1', type: 'theory', credits: 3, grade: 'E', gradePoint: 9 },
  { id: 't2', name: 'Theory Subject 2', type: 'theory', credits: 3, grade: 'A', gradePoint: 8 },
  { id: 't3', name: 'Theory Subject 3', type: 'theory', credits: 3, grade: 'A', gradePoint: 8 },
  // 3 Theory Subjects with 2 credits each
  { id: 't4', name: 'Theory Subject 4', type: 'theory', credits: 2, grade: 'B', gradePoint: 7 },
  { id: 't5', name: 'Theory Subject 5', type: 'theory', credits: 2, grade: 'E', gradePoint: 9 },
  { id: 't6', name: 'Theory Subject 6', type: 'theory', credits: 2, grade: 'A', gradePoint: 8 },
  // 4 Lab / Practical Subjects with 1.5 credits each
  { id: 'p1', name: 'Practical Subject 1', type: 'practical', credits: 1.5, grade: 'O', gradePoint: 10 },
  { id: 'p2', name: 'Practical Subject 2', type: 'practical', credits: 1.5, grade: 'O', gradePoint: 10 },
  { id: 'p3', name: 'Practical Subject 3', type: 'practical', credits: 1.5, grade: 'E', gradePoint: 9 },
  { id: 'p4', name: 'Practical Subject 4', type: 'practical', credits: 1.5, grade: 'O', gradePoint: 10 },
];

const formatCredit = (val: number) => (Number.isInteger(val) ? String(val) : val.toFixed(1));

interface SgpaSimulatorSectionProps {
  onOpenGradingModal?: () => void;
  onFocusSearch?: () => void;
}

export const SgpaSimulatorSection: React.FC<SgpaSimulatorSectionProps> = ({
  onOpenGradingModal,
}) => {
  const [subjects, setSubjects] = useState<SimulatorSubject[]>(INITIAL_SUBJECTS);

  const handleGradeChange = (id: string, gradeStr: string) => {
    const selected = CBCS_GRADES.find((g) => g.grade === gradeStr) || CBCS_GRADES[0];
    setSubjects((prev) =>
      prev.map((sub) =>
        sub.id === id ? { ...sub, grade: selected.grade, gradePoint: selected.point } : sub
      )
    );
  };

  const handleCreditsChange = (id: string, newCredits: number) => {
    if (!Number.isFinite(newCredits) || newCredits <= 0) return;
    setSubjects((prev) =>
      prev.map((sub) => (sub.id === id ? { ...sub, credits: newCredits } : sub))
    );
  };

  const applyPreset = (gradeStr: string) => {
    const found = CBCS_GRADES.find((g) => g.grade === gradeStr);
    if (!found) return;
    setSubjects((prev) =>
      prev.map((sub) => ({ ...sub, grade: found.grade, gradePoint: found.point }))
    );
  };

  const handleReset = () => {
    setSubjects(INITIAL_SUBJECTS);
  };

  const theorySubjects = subjects.filter((s) => s.type === 'theory');
  const practicalSubjects = subjects.filter((s) => s.type === 'practical');

  const theoryCredits = theorySubjects.reduce((sum, s) => sum + s.credits, 0);
  const labCredits = practicalSubjects.reduce((sum, s) => sum + s.credits, 0);
  const totalCredits = theoryCredits + labCredits;
  const totalPoints = subjects.reduce((sum, s) => sum + s.credits * s.gradePoint, 0);
  const calculatedSgpa = totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : '0.00';
  const numericSgpa = parseFloat(calculatedSgpa);

  const backlogs = subjects.filter((s) => s.gradePoint === 0 || s.grade === 'F');
  const passedCount = subjects.length - backlogs.length;
  const equivalentPercentage = Math.max(0, (numericSgpa - 0.5) * 10).toFixed(1);

  const getDivision = (sgpa: number, hasBacklogs: boolean) => {
    if (hasBacklogs) return 'Backlog Pending';
    if (sgpa >= 8.5) return 'First Class Distinction';
    if (sgpa >= 7.0) return 'First Class Equivalent';
    if (sgpa >= 6.0) return 'Second Class Equivalent';
    if (sgpa >= 5.0) return 'Pass Class';
    return 'Under Evaluation';
  };

  const renderSubjectRow = (sub: SimulatorSubject) => {
    const isBacklog = sub.gradePoint === 0;

    return (
      <div
        key={sub.id}
        className="py-2.5 flex items-center justify-between gap-3"
      >
        <span className="text-xs sm:text-sm font-semibold text-slate-800 truncate">
          {sub.name}
        </span>

        <div className="flex items-center gap-2 shrink-0">
          <select
            aria-label={`${sub.name} credits`}
            value={sub.credits}
            onChange={(e) => handleCreditsChange(sub.id, parseFloat(e.target.value))}
            className="h-9 px-2.5 text-xs font-mono tabular-nums font-semibold text-slate-800 bg-[#FAFBFD] hover:bg-slate-100 border border-slate-200 rounded-xl outline-none focus:border-[#00B074] cursor-pointer transition-colors"
          >
            {CREDIT_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {formatCredit(c)} cr
              </option>
            ))}
          </select>

          <select
            aria-label={`${sub.name} grade`}
            value={sub.grade}
            onChange={(e) => handleGradeChange(sub.id, e.target.value)}
            className={`h-9 min-w-[92px] px-3 text-xs font-mono tabular-nums font-semibold rounded-xl border cursor-pointer outline-none transition-colors ${
              isBacklog
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : 'bg-white border-slate-200 text-slate-900 hover:border-[#00B074] focus:border-[#00B074]'
            }`}
          >
            {CBCS_GRADES.map((g) => (
              <option key={g.grade} value={g.grade}>
                {g.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    );
  };

  return (
    <section
      className="w-full bg-white rounded-3xl border border-slate-200/80 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.06)] p-6 sm:p-8 space-y-6 no-print select-none"
      aria-label="Interactive BPUT SGPA Grade Calculator"
      id="ready-to-check-grades"
    >
      {/* Header matching SearchForm / StudentCompareView / BulkResultChecker */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#EBF7F0] border border-[#00B074]/15 text-[#009A65] flex items-center justify-center shrink-0">
            <Calculator className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-lg sm:text-xl font-cabinet font-extrabold text-slate-900 leading-tight">
              Ready to check your grades?
            </h3>
            <p className="text-xs sm:text-sm font-medium text-slate-500 mt-0.5">
              Select expected grades for 6 theory subjects and 4 practical labs to calculate SGPA
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenGradingModal && (
            <button
              type="button"
              onClick={onOpenGradingModal}
              className="h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#009A65]" />
              <span>Grading Rules</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="h-9 inline-flex items-center gap-1.5 px-3.5 text-xs font-semibold text-slate-700 bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 border border-slate-200 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="bg-[#FAFBFD] border border-slate-200/80 rounded-2xl p-4 sm:p-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 items-start">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
              Expected SGPA
            </span>
            <div className="flex items-baseline gap-1.5 mt-1">
              <span
                className={`text-3xl sm:text-4xl font-mono font-bold tabular-nums tracking-tight ${
                  backlogs.length > 0 ? 'text-rose-600' : 'text-[#009A65]'
                }`}
              >
                {calculatedSgpa}
              </span>
              <span className="text-xs sm:text-sm font-mono font-medium text-slate-400">
                / 10.0
              </span>
            </div>
            <span className="text-xs font-mono tabular-nums font-medium text-slate-500 mt-1 block">
              ~{equivalentPercentage}% equivalent
            </span>
          </div>

          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
              Total Credits
            </span>
            <div className="text-2xl sm:text-3xl font-mono font-bold tabular-nums text-slate-900 mt-1">
              {formatCredit(totalCredits)}
            </div>
            <span className="text-xs font-mono tabular-nums font-medium text-slate-500 mt-1 block">
              {formatCredit(theoryCredits)} theory · {formatCredit(labCredits)} lab
            </span>
          </div>

          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
              Credit Points
            </span>
            <div className="text-2xl sm:text-3xl font-mono font-bold tabular-nums text-slate-900 mt-1">
              {formatCredit(totalPoints)}
            </div>
            <span className="text-xs font-mono tabular-nums font-medium text-slate-500 mt-1 block">
              Out of {formatCredit(totalCredits * 10)} max
            </span>
          </div>

          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
              Academic Status
            </span>
            <div className="text-sm sm:text-base font-cabinet font-extrabold text-slate-900 mt-1.5 leading-snug">
              {getDivision(numericSgpa, backlogs.length > 0)}
            </div>
            <div className="flex items-center gap-1.5 text-xs font-semibold mt-1">
              {backlogs.length === 0 ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#00B074] shrink-0" />
                  <span className="text-[#009A65]">
                    {passedCount} of {subjects.length} cleared
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  <span className="text-rose-700">
                    {backlogs.length} backlog paper{backlogs.length > 1 ? 's' : ''}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Quick Fill Bar */}
        <div className="mt-4 pt-4 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2.5">
          <span className="text-xs font-semibold text-slate-500">
            Quick fill grades:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {['O', 'E', 'A', 'B'].map((g) => {
              const point = CBCS_GRADES.find((item) => item.grade === g)?.point ?? 0;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => applyPreset(g)}
                  className="px-3 py-1.5 text-xs font-mono tabular-nums font-semibold text-slate-700 bg-white hover:bg-[#EBF7F0] hover:text-[#009A65] hover:border-[#00B074]/30 border border-slate-200 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  All {g} ({point}.0)
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Two Clean Columns: 6 Theory + 4 Practical */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10">
        {/* Left Column: 6 Theory Subjects */}
        <div>
          <div className="flex items-baseline justify-between pb-2.5 border-b border-slate-200/80">
            <h4 className="text-sm sm:text-base font-cabinet font-extrabold text-slate-900">
              Theory Subjects
            </h4>
            <span className="text-xs font-mono tabular-nums font-medium text-slate-500">
              6 papers · {formatCredit(theoryCredits)} credits
            </span>
          </div>

          <div className="divide-y divide-slate-100 mt-1">
            {theorySubjects.map(renderSubjectRow)}
          </div>
        </div>

        {/* Right Column: 4 Practical / Lab Subjects */}
        <div>
          <div className="flex items-baseline justify-between pb-2.5 border-b border-slate-200/80">
            <h4 className="text-sm sm:text-base font-cabinet font-extrabold text-slate-900">
              Practical / Lab Subjects
            </h4>
            <span className="text-xs font-mono tabular-nums font-medium text-slate-500">
              4 labs · {formatCredit(labCredits)} credits
            </span>
          </div>

          <div className="divide-y divide-slate-100 mt-1">
            {practicalSubjects.map(renderSubjectRow)}
          </div>
        </div>
      </div>

      {/* Quiet Formula Line */}
      <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500">
        <span>SGPA = Σ (Credits × Grade Point) ÷ Total Credits</span>
        <span className="font-mono tabular-nums font-semibold text-[#009A65] bg-[#EBF7F0] px-3 py-1 rounded-lg">
          {formatCredit(totalPoints)} ÷ {formatCredit(totalCredits)} = {calculatedSgpa}
        </span>
      </div>
    </section>
  );
};
