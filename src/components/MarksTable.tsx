import React, { useState, useMemo } from 'react';
import { BputMarksData, BputStudentDetails, classifyBacklogGrade } from '../types/bput';
import { generateStudentMarksheetPdf } from '../services/pdfGenerator';
import {
  Check,
  Download,
  Printer,
  Loader2,
  Share2,
  Award,
  BookOpen,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  SlidersHorizontal,
  Image as ImageIcon,
} from 'lucide-react';
import { ShareResultCardModal } from './ShareResultCardModal';

interface MarksTableProps {
  marksData: BputMarksData;
  examTitle: string;
  student?: BputStudentDetails | null;
  examSession?: string;
  semesterName?: string;
  onPrint?: () => void;
  onShare?: () => void;
}

// BPUT CBCS standard grade point map
const CBCS_GRADE_POINTS: Record<string, number> = {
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

const SIMULATOR_GRADE_OPTIONS = [
  { value: 'O', label: 'O (10)', short: 'O' },
  { value: 'E', label: 'E (9)', short: 'E' },
  { value: 'A', label: 'A (8)', short: 'A' },
  { value: 'B', label: 'B (7)', short: 'B' },
  { value: 'C', label: 'C (6)', short: 'C' },
  { value: 'D', label: 'D (5)', short: 'D' },
  { value: 'P', label: 'P (4)', short: 'P' },
  { value: 'F', label: 'F (0)', short: 'F' },
  { value: 'F(EX)', label: 'F(EX) (0)', short: 'F(EX)' },
  { value: 'F(INT)', label: 'F(INT) (0)', short: 'F(INT)' },
  { value: 'F(INT+EX)', label: 'F(INT+EX) (0)', short: 'F(INT+EX)' },
  { value: 'S', label: 'ABS (0)', short: 'ABS' },
  { value: 'M', label: 'MP (0)', short: 'MP' },
];

function getNormalizedOriginalGrade(rawGrade: string, subjectTP?: string): string {
  const g = String(rawGrade || '').trim().toUpperCase();
  if (['O', 'E', 'A', 'B', 'C', 'D', 'F'].includes(g)) return g;
  const info = classifyBacklogGrade(g, subjectTP);
  if (info.backlogType === 'BOTH') return 'F(INT+EX)';
  if (info.backlogType === 'INTERNAL') return 'F(INT)';
  if (info.backlogType === 'EXTERNAL') {
    return info.displayGrade === 'ABS (EX)' ? 'S' : 'F(EX)';
  }
  if (info.displayGrade === 'MP') return 'M';
  if (info.displayGrade === 'Pending') return 'P';
  return g || 'F';
}

function getSimulatorOptions(activeValue: string) {
  if (SIMULATOR_GRADE_OPTIONS.some((opt) => opt.value === activeValue)) {
    return SIMULATOR_GRADE_OPTIONS;
  }
  return [
    ...SIMULATOR_GRADE_OPTIONS,
    { value: activeValue, label: `${activeValue} (0)`, short: activeValue },
  ];
}

export const MarksTable: React.FC<MarksTableProps> = ({
  marksData,
  examTitle,
  student,
  examSession,
  semesterName,
  onPrint,
  onShare,
}) => {
  const [downloadStatus, setDownloadStatus] = useState<'idle' | 'generating' | 'downloaded'>('idle');
  const [lastFilename, setLastFilename] = useState<string>('');

  // What-If SGPA Simulator State
  const [isSimulatorActive, setIsSimulatorActive] = useState<boolean>(false);
  const [simulatedGrades, setSimulatedGrades] = useState<Record<string, string>>({});
  const [isCardModalOpen, setIsCardModalOpen] = useState<boolean>(false);

  const grades = useMemo(() => marksData?.grades || [], [marksData]);
  const sgpadetails = marksData?.sgpadetails;
  const originalSgpa = parseFloat(String(sgpadetails?.sgpa || 0)) || 0;
  const totalCredits =
    parseFloat(String(sgpadetails?.cretits || sgpadetails?.credits || 0)) || 0;

  // Calculate simulated SGPA when in simulation mode
  const { currentSgpa, currentBacklogsCount, sgpaDelta } = useMemo(() => {
    if (!isSimulatorActive) {
      let bCount = 0;
      grades.forEach((g) => {
        if (classifyBacklogGrade(g.grade, g.subjectTP).isBacklog) {
          bCount++;
        }
      });
      return {
        currentSgpa: originalSgpa,
        currentBacklogsCount: bCount,
        sgpaDelta: 0,
      };
    }

    let totalPoints = 0;
    let countedCredits = 0;
    let bCount = 0;

    grades.forEach((g) => {
      const paperCode = g.subjectCODE;
      const effectiveGrade = (
        simulatedGrades[paperCode] !== undefined
          ? simulatedGrades[paperCode]
          : getNormalizedOriginalGrade(g.grade, g.subjectTP)
      )
        .toUpperCase()
        .trim();
      const credits =
        typeof g.subjectCredits === 'number'
          ? g.subjectCredits
          : parseFloat(String(g.subjectCredits || 0)) || 0;
      const point =
        CBCS_GRADE_POINTS[effectiveGrade] ??
        CBCS_GRADE_POINTS[effectiveGrade.slice(0, 1)] ??
        0;

      totalPoints += point * credits;
      countedCredits += credits;

      if (classifyBacklogGrade(effectiveGrade, g.subjectTP).isBacklog) {
        bCount++;
      }
    });

    const calculatedSgpa = countedCredits > 0 ? totalPoints / countedCredits : originalSgpa;
    const roundedSgpa = Math.round(calculatedSgpa * 100) / 100;
    const delta = Math.round((roundedSgpa - originalSgpa) * 100) / 100;

    return {
      currentSgpa: roundedSgpa,
      currentBacklogsCount: bCount,
      sgpaDelta: delta,
    };
  }, [isSimulatorActive, simulatedGrades, grades, originalSgpa]);

  if (!marksData || grades.length === 0) {
    return null;
  }

  const getDivision = (sgpa: number) => {
    if (sgpa >= 8.5) return 'First Class Distinction';
    if (sgpa >= 7.0) return 'First Class Equivalent';
    if (sgpa >= 6.0) return 'Second Class Equivalent';
    if (sgpa >= 5.0) return 'Pass Class Equivalent';
    return 'Under Evaluation';
  };

  const handleGradeChange = (paperCode: string, newGrade: string) => {
    setSimulatedGrades((prev) => ({
      ...prev,
      [paperCode]: newGrade,
    }));
  };

  const resetSimulation = () => {
    setSimulatedGrades({});
  };

  const handleGeneratePdfAndPrint = (triggerPrintDialog = true) => {
    try {
      setDownloadStatus('generating');

      const filename = generateStudentMarksheetPdf(
        student,
        marksData,
        examSession || '',
        semesterName
      );
      setLastFilename(filename);
      setDownloadStatus('downloaded');

      if (triggerPrintDialog) {
        if (onPrint) {
          onPrint();
        } else {
          try {
            window.print();
          } catch {}
        }
      }

      setTimeout(() => {
        setDownloadStatus('idle');
      }, 3500);
    } catch (err) {
      console.error('Error generating PDF:', err);
      setDownloadStatus('idle');
      if (onPrint) onPrint();
    }
  };

  const renderGradeBadge = (gradeStr: string, isRecheck: boolean, subjectTP?: string) => {
    const classification = classifyBacklogGrade(gradeStr, subjectTP);

    if (classification.isBacklog) {
      const isBoth = classification.backlogType === 'BOTH';
      const isInt = classification.isInternal;

      let badgeStyle = 'bg-rose-50 text-rose-700 border border-rose-200';
      if (isBoth) badgeStyle = 'bg-purple-50 text-purple-700 border border-purple-200';
      else if (isInt) badgeStyle = 'bg-amber-50 text-amber-800 border border-amber-200';

      return (
        <span
          className={`inline-flex items-center justify-center px-2.5 h-7 rounded-lg font-mono tabular-nums font-semibold text-xs ${badgeStyle}`}
          title={
            isBoth
              ? 'External & Internal Fail'
              : isInt
              ? 'Internal Assessment Fail'
              : 'External University Examination Fail'
          }
        >
          {classification.displayGrade}
          {isRecheck && (
            <span
              className="text-rose-600 font-bold text-sm ml-0.5 leading-none"
              title="Grade updated via official rechecking"
            >
              *
            </span>
          )}
        </span>
      );
    }

    const grade = (gradeStr || '').trim().toUpperCase();
    return (
      <span className="inline-flex items-center justify-center min-w-[34px] px-2.5 h-7 rounded-lg text-xs border border-[#00B074]/25 bg-[#EBF7F0] text-[#009A65] font-mono tabular-nums font-bold">
        {grade || '-'}
        {isRecheck && (
          <span
            className="text-rose-600 font-bold text-sm ml-0.5 leading-none"
            title="Grade updated via official rechecking"
          >
            *
          </span>
        )}
      </span>
    );
  };

  // Backlogs from official data
  const officialBacklogList = grades.filter(
    (g) => classifyBacklogGrade(g.grade, g.subjectTP).isBacklog
  );

  return (
    <div className="space-y-6">
      {/* Official Academic Logo Header for Print */}
      <div className="hidden print-only mb-6 text-center">
        <img
          src="/bput_logo.png"
          alt="Biju Patnaik University of Technology Official Logo"
          className="w-16 h-16 mx-auto mb-2 object-contain"
        />
        <h1 className="text-base font-bold text-black uppercase tracking-wide">
          Biju Patnaik University of Technology, Rourkela, Odisha
        </h1>
        <p className="text-xs font-semibold text-black mt-0.5">
          Provisional Statement of Grades
        </p>
      </div>

      {/* Transcript Summary Metrics Cards */}
      <div
        className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4"
        data-purpose="transcript-summary-metrics"
      >
        <div className="p-4 sm:p-5 bg-white rounded-2xl border border-slate-200/80 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.05)]">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 block mb-1.5">
            {isSimulatorActive ? 'Simulated SGPA' : 'Semester SGPA'}
          </span>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl sm:text-3xl font-mono tabular-nums font-bold text-[#009A65]">
              {currentSgpa.toFixed(2)}
            </p>
            {isSimulatorActive && sgpaDelta !== 0 && (
              <span
                className={`text-xs font-mono tabular-nums font-bold px-1.5 py-0.5 rounded-md ${
                  sgpaDelta > 0
                    ? 'bg-[#EBF7F0] text-[#009A65]'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {sgpaDelta > 0 ? `+${sgpaDelta.toFixed(2)}` : sgpaDelta.toFixed(2)}
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 font-medium mt-1">Scale of 10.00</p>
        </div>

        <div className="p-4 sm:p-5 bg-white rounded-2xl border border-slate-200/80 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.05)]">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 block mb-1.5">
            Total Credits
          </span>
          <p className="text-2xl sm:text-3xl font-mono tabular-nums font-bold text-slate-900">
            {totalCredits}
          </p>
          <p className="text-[11px] text-slate-500 font-medium mt-1">Total Semester Weight</p>
        </div>

        <div className="p-4 sm:p-5 bg-white rounded-2xl border border-slate-200/80 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.05)]">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 block mb-1.5">
            Result Status
          </span>
          <p
            className={`text-2xl sm:text-3xl font-cabinet font-extrabold tracking-tight ${
              currentBacklogsCount === 0 ? 'text-[#009A65]' : 'text-rose-600'
            }`}
          >
            {currentBacklogsCount === 0 ? 'PASS' : 'BACKLOG'}
          </p>
          <p className="text-[11px] text-slate-500 font-medium truncate mt-1">
            {currentBacklogsCount === 0
              ? getDivision(currentSgpa)
              : `${currentBacklogsCount} Backlog(s)`}
          </p>
        </div>

        <div className="p-4 sm:p-5 bg-white rounded-2xl border border-slate-200/80 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.05)]">
          <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 block mb-1.5">
            Pending Backlogs
          </span>
          <p
            className={`text-2xl sm:text-3xl font-mono tabular-nums font-bold ${
              currentBacklogsCount === 0 ? 'text-slate-900' : 'text-rose-600'
            }`}
          >
            {currentBacklogsCount}
          </p>
          <p className="text-[11px] text-slate-500 font-medium mt-1">
            {currentBacklogsCount === 0 ? 'All subjects cleared' : 'Requires reappearance'}
          </p>
        </div>
      </div>

      {/* Interactive Academic Benchmark Spectrum Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.05)] p-5 no-print">
        <div className="flex items-center gap-2 mb-3">
          <Award className="w-4 h-4 text-[#009A65]" />
          <h4 className="text-xs sm:text-sm font-cabinet font-extrabold text-slate-900 tracking-tight">
            BPUT Performance Benchmark Scale
          </h4>
        </div>

        {/* Progress Bar Spectrum */}
        <div className="relative pt-1.5 pb-2">
          <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
            <div className="h-full bg-rose-400" style={{ width: '50%' }} title="Below 5.0: Incomplete" />
            <div className="h-full bg-amber-400" style={{ width: '10%' }} title="5.0 - 6.0: Pass Class" />
            <div className="h-full bg-sky-400" style={{ width: '10%' }} title="6.0 - 7.0: Second Class" />
            <div className="h-full bg-teal-400" style={{ width: '15%' }} title="7.0 - 8.5: First Class" />
            <div className="h-full bg-[#00B074]" style={{ width: '15%' }} title="8.5 - 10.0: Distinction" />
          </div>

          {/* Marker pin */}
          <div
            className="absolute top-0 -translate-x-1/2 flex flex-col items-center transition-all duration-300"
            style={{ left: `${Math.min(100, Math.max(0, currentSgpa * 10))}%` }}
          >
            <div className="w-3.5 h-3.5 bg-slate-900 border-2 border-white rounded-full shadow-sm" />
            <span className="text-[10px] font-mono tabular-nums font-semibold text-slate-800 mt-1">
              {currentSgpa.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Spectrum Tier Labels */}
        <div className="grid grid-cols-5 text-[10px] text-slate-500 font-medium text-center pt-3 border-t border-slate-100">
          <span>&lt; 5.0 (Fail)</span>
          <span>5.0 (Pass)</span>
          <span>6.0 (2nd Class)</span>
          <span>7.0 (1st Class)</span>
          <span className="font-bold text-[#009A65]">8.5+ (Distinction)</span>
        </div>
      </div>

      {/* Detailed Subject Grades Table with What-If Simulator Header */}
      <section
        className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.06)] overflow-hidden"
        data-purpose="semester-grade-sheet"
      >
        <div className="bg-[#FAFBFD] border-b border-slate-100 px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EBF7F0] border border-[#00B074]/15 flex items-center justify-center text-[#009A65]">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-cabinet font-extrabold tracking-tight text-slate-900 leading-tight">
                {examTitle || 'Semester Examination Result Summary'}
              </h3>
            </div>
          </div>

          {/* Interactive Controls: What-If Simulator */}
          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              type="button"
              onClick={() => {
                setIsSimulatorActive(!isSimulatorActive);
                if (isSimulatorActive) {
                  resetSimulation();
                }
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                isSimulatorActive
                  ? 'bg-[#EBF7F0] border-[#00B074]/30 text-[#009A65]'
                  : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-800'
              }`}
              title="Toggle What-If grade simulation to estimate revised SGPA"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{isSimulatorActive ? 'Exit Simulator' : 'What-If Recheck & Backlog Cleared'}</span>
            </button>

            {isSimulatorActive && Object.keys(simulatedGrades).length > 0 && (
              <button
                type="button"
                onClick={resetSimulation}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-rose-600 text-xs font-semibold transition-colors cursor-pointer"
                title="Reset simulated grades to published values"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Simulator Active Notification Banner */}
        {isSimulatorActive && (
          <div className="bg-[#FAFCFB] border-b border-[#00B074]/15 px-5 sm:px-7 py-3 flex items-center justify-between gap-3 text-xs text-slate-700 no-print">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#009A65] shrink-0" />
              <span>
                <strong className="text-slate-900">What-If Mode Active:</strong> Change any paper&apos;s grade below to simulate your rechecking or backlog clearance SGPA in real-time.
              </span>
            </div>
            <span className="font-mono tabular-nums font-semibold text-xs bg-white text-[#009A65] px-2.5 py-1 rounded-lg border border-[#00B074]/25 shrink-0">
              Live SGPA: {currentSgpa.toFixed(2)}
            </span>
          </div>
        )}

        {/* Desktop Table View */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse" id="grades-table">
            <thead>
              <tr className="bg-[#FAFBFD] text-slate-500 text-[11px] uppercase font-bold tracking-wider border-b border-slate-200/80">
                <th className="py-3.5 px-4 w-14 text-center" scope="col">
                  S.No
                </th>
                <th className="py-3.5 px-4 w-36" scope="col">
                  Subject Code
                </th>
                <th className="py-3.5 px-4" scope="col">
                  Subject Name
                </th>
                <th className="py-3.5 px-4 w-28 text-center" scope="col">
                  Type
                </th>
                <th className="py-3.5 px-4 w-24 text-center" scope="col">
                  Credits
                </th>
                <th className="py-3.5 px-5 w-36 text-center" scope="col">
                  {isSimulatorActive ? 'Simulated Grade' : 'Final Grade'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {grades.map((item, idx) => {
                const isPractical =
                  String(item.subjectTP || '').trim().toUpperCase() === 'P' ||
                  String(item.subjectTP || '').trim().toUpperCase() === 'PR';
                const isSessional = String(item.subjectTP || '').trim().toUpperCase() === 'S';
                const isRecheck = item.recheck === 1;
                const activeGrade =
                  isSimulatorActive && simulatedGrades[item.subjectCODE] !== undefined
                    ? simulatedGrades[item.subjectCODE]
                    : getNormalizedOriginalGrade(item.grade, item.subjectTP);

                return (
                  <tr
                    key={`${item.subjectCODE}-${idx}`}
                    className={`transition-colors hover:bg-slate-50/70 ${
                      isPractical ? 'bg-[#FAFBFD]/60' : 'bg-white'
                    }`}
                  >
                    <td className="py-3.5 px-4 text-center font-mono tabular-nums text-xs font-semibold text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-xs font-semibold text-slate-700">
                      <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">
                        {item.subjectCODE}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      {item.subjectName}
                    </td>
                    <td className="py-3.5 px-4 text-center text-xs font-medium text-slate-500">
                      {isPractical ? 'Practical' : isSessional ? 'Sessional' : 'Theory'}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono tabular-nums font-semibold text-slate-800">
                      {item.subjectCredits}
                    </td>
                    <td className="py-3.5 px-5 text-center">
                      {isSimulatorActive ? (
                        <select
                          value={activeGrade}
                          onChange={(e) => handleGradeChange(item.subjectCODE, e.target.value)}
                          className="h-8 px-2.5 bg-white border border-slate-200 font-mono tabular-nums font-semibold text-xs rounded-lg text-slate-900 focus:outline-none focus:border-[#00B074] cursor-pointer"
                        >
                          {getSimulatorOptions(activeGrade).map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        renderGradeBadge(item.grade, isRecheck, item.subjectTP)
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-[#FAFBFD] border-t border-slate-200/80 text-sm">
                <td
                  className="py-4 px-5 text-right uppercase tracking-wider text-slate-500 text-xs font-bold"
                  colSpan={4}
                >
                  {isSimulatorActive
                    ? 'Simulated Semester Performance Total:'
                    : 'Official Cumulative Performance Total:'}
                </td>
                <td className="py-4 px-4 text-center font-mono tabular-nums font-bold text-slate-900">
                  {totalCredits} Cr
                </td>
                <td className="py-4 px-5 text-center">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#EBF7F0] text-[#009A65] font-mono tabular-nums font-bold text-sm">
                    {currentSgpa.toFixed(2)} SGPA
                  </span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Mobile Subject Cards List (< sm) */}
        <div className="sm:hidden p-4 space-y-3">
          {grades.map((item, idx) => {
            const isPractical =
              String(item.subjectTP || '').trim().toUpperCase() === 'P' ||
              String(item.subjectTP || '').trim().toUpperCase() === 'PR';
            const isSessional = String(item.subjectTP || '').trim().toUpperCase() === 'S';
            const isRecheck = item.recheck === 1;
            const activeGrade =
              isSimulatorActive && simulatedGrades[item.subjectCODE] !== undefined
                ? simulatedGrades[item.subjectCODE]
                : getNormalizedOriginalGrade(item.grade, item.subjectTP);

            return (
              <div
                key={`m-sub-${item.subjectCODE}-${idx}`}
                className="p-3.5 bg-[#FAFBFD] rounded-2xl border border-slate-200/80 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-slate-500">
                    <span>#{idx + 1}</span>
                    <span className="font-semibold text-slate-700 bg-white px-2 py-0.5 rounded-md border border-slate-200/80">
                      {item.subjectCODE}
                    </span>
                    <span className="font-sans font-medium">
                      {isPractical ? 'Practical' : isSessional ? 'Sessional' : 'Theory'}
                    </span>
                  </div>
                  <div className="shrink-0">
                    {isSimulatorActive ? (
                      <select
                        value={activeGrade}
                        onChange={(e) => handleGradeChange(item.subjectCODE, e.target.value)}
                        className="h-7 px-2 bg-white border border-slate-200 font-mono tabular-nums font-semibold text-xs rounded-lg text-slate-900 focus:outline-none focus:border-[#00B074]"
                      >
                        {getSimulatorOptions(activeGrade).map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.short}
                          </option>
                        ))}
                      </select>
                    ) : (
                      renderGradeBadge(item.grade, isRecheck, item.subjectTP)
                    )}
                  </div>
                </div>

                <h4 className="font-semibold text-slate-900 text-xs sm:text-sm leading-snug">
                  {item.subjectName}
                </h4>

                <div className="flex items-center justify-between pt-2 text-[11px] font-medium text-slate-500 border-t border-slate-200/60">
                  <span>
                    Earned Credits:{' '}
                    <strong className="font-mono tabular-nums text-slate-900 font-semibold">
                      {item.subjectCredits}
                    </strong>
                  </span>
                  {isRecheck && (
                    <span className="text-[10px] text-rose-600 font-semibold">
                      * Rechecked Grade
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          {/* Mobile Cumulative Summary Card */}
          <div className="p-4 bg-[#FAFCFB] border border-[#00B074]/25 rounded-2xl flex items-center justify-between mt-2">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block">
                Total Credits
              </span>
              <span className="font-mono tabular-nums font-bold text-slate-900 text-lg">
                {totalCredits}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 block">
                {isSimulatorActive ? 'Simulated SGPA' : 'Semester SGPA'}
              </span>
              <span className="font-mono tabular-nums font-bold text-[#009A65] text-2xl">
                {currentSgpa.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Backlog Subjects Details (if any exist) */}
      {officialBacklogList.length > 0 && (
        <div
          className="bg-rose-50/70 border border-rose-200 rounded-3xl p-5 sm:p-6 space-y-4 no-print"
          data-purpose="backlog-subject-status"
        >
          <div className="flex items-center justify-between flex-wrap gap-2 pb-3 border-b border-rose-200/70">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <h4 className="text-sm sm:text-base font-cabinet font-extrabold text-slate-900">
                Pending Backlog Subjects ({officialBacklogList.length})
              </h4>
            </div>
            <span className="text-xs font-semibold px-3 py-1 bg-white text-rose-700 rounded-lg border border-rose-200">
              Reappearance Required
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {officialBacklogList.map((b, idx) => {
              const gr = String(b.grade || '').toUpperCase().trim();
              const statusLabel =
                gr === 'M'
                  ? 'MP (Malpractice)'
                  : gr === 'S'
                  ? 'Absent'
                  : gr === 'P'
                  ? 'Pending'
                  : gr;
              return (
                <div
                  key={`${b.subjectCODE}-${idx}`}
                  className="bg-white p-3.5 rounded-2xl border border-rose-200/70 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono tabular-nums font-semibold text-xs text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md">
                        {b.subjectCODE}
                      </span>
                      <span
                        className="text-xs font-semibold text-slate-900 truncate max-w-xs"
                        title={b.subjectName}
                      >
                        {b.subjectName}
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-slate-500 mt-1">
                      {String(b.subjectTP || '').toUpperCase() === 'P' ? 'Practical' : 'Theory'} ·{' '}
                      <span className="font-mono tabular-nums">{b.subjectCredits}</span> Credits
                    </p>
                  </div>
                  <div className="shrink-0">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-mono tabular-nums font-bold bg-rose-600 text-white">
                      {statusLabel}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Action Bar (Print, PDF, Share) */}
      <div
        className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.06)] p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4 no-print"
        data-purpose="result-print-actions"
      >
        <div className="flex items-center gap-3 text-center sm:text-left">
          {downloadStatus === 'downloaded' ? (
            <div className="flex items-center gap-2 text-xs text-[#009A65] font-semibold bg-[#EBF7F0] px-3.5 py-2 rounded-xl">
              <Check className="w-4 h-4 shrink-0" />
              <span>PDF Marksheet saved: {lastFilename}</span>
            </div>
          ) : (
            <p className="text-xs font-medium text-slate-500">
              Export your provisional marksheet as PNG, PDF, or shareable link.
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center sm:justify-end gap-2.5 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setIsCardModalOpen(true)}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 bg-[#EBF7F0] hover:bg-[#00B074] text-[#009A65] hover:text-white border border-[#00B074]/25 font-bold text-xs sm:text-sm rounded-xl transition-all cursor-pointer active:scale-[0.98]"
            title="Create a clean shareable PNG result card for WhatsApp or parents"
          >
            <ImageIcon className="w-4 h-4 shrink-0" />
            <span className="truncate">Result Card</span>
          </button>

          {onShare && (
            <button
              type="button"
              onClick={onShare}
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs sm:text-sm rounded-xl border border-slate-200 transition-all cursor-pointer active:scale-[0.98]"
              title="Share unique URL for this student result"
            >
              <Share2 className="w-4 h-4 text-slate-600 shrink-0" />
              <span className="truncate">Share Link</span>
            </button>
          )}

          <button
            type="button"
            disabled={downloadStatus === 'generating'}
            onClick={() => handleGeneratePdfAndPrint(true)}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm rounded-xl transition-all cursor-pointer disabled:opacity-75 active:scale-[0.98]"
          >
            {downloadStatus === 'generating' ? (
              <Loader2 className="w-4 h-4 text-white animate-spin shrink-0" />
            ) : (
              <Printer className="w-4 h-4 text-white shrink-0" />
            )}
            <span className="truncate">
              {downloadStatus === 'generating'
                ? 'Generating...'
                : downloadStatus === 'downloaded'
                ? 'Printed'
                : 'Print'}
            </span>
          </button>

          <button
            type="button"
            disabled={downloadStatus === 'generating'}
            onClick={() => handleGeneratePdfAndPrint(false)}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2.5 bg-[#00B074] hover:bg-[#009A65] text-white font-bold text-xs sm:text-sm rounded-xl shadow-[0_4px_14px_0_rgba(0,176,116,0.28)] transition-all cursor-pointer disabled:opacity-75 active:scale-[0.98]"
          >
            {downloadStatus === 'generating' ? (
              <Loader2 className="w-4 h-4 text-white animate-spin shrink-0" />
            ) : (
              <Download className="w-4 h-4 text-white shrink-0" />
            )}
            <span className="truncate">Download PDF</span>
          </button>
        </div>
      </div>

      {/* Clean Shareable PNG Result Card Modal */}
      <ShareResultCardModal
        isOpen={isCardModalOpen}
        onClose={() => setIsCardModalOpen(false)}
        student={student}
        marksData={marksData}
        examSession={examSession}
        semesterName={semesterName}
        sgpaOverride={isSimulatorActive ? currentSgpa : undefined}
      />
    </div>
  );
};
