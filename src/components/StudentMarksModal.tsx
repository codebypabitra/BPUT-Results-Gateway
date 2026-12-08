import React, { useEffect, useState } from 'react';
import { X, Printer, Loader2, Check, User } from 'lucide-react';
import { StudentDetailsCard } from './StudentDetailsCard';
import { MarksTable } from './MarksTable';
import { getStudentDetails, getStudentMarksAndGrades } from '../services/bputApi';
import { BputStudentDetails, BputMarksData } from '../types/bput';
import { generateStudentMarksheetPdf } from '../services/pdfGenerator';

interface StudentMarksModalProps {
  rollNo: string | null;
  semId: string | null;
  session: string;
  onClose: () => void;
}

export const StudentMarksModal: React.FC<StudentMarksModalProps> = ({
  rollNo,
  semId,
  session,
  onClose,
}) => {
  const [studentDetails, setStudentDetails] = useState<BputStudentDetails | null>(null);
  const [marksData, setMarksData] = useState<BputMarksData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState<boolean>(false);
  const [pdfDownloaded, setPdfDownloaded] = useState<boolean>(false);

  useEffect(() => {
    if (!rollNo) return;
    loadData(rollNo, semId || '8', session);
  }, [rollNo, semId, session]);

  const loadData = async (roll: string, sem: string, sess: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const [detRes, mrkRes] = await Promise.all([
        getStudentDetails(roll),
        getStudentMarksAndGrades(roll, sem, sess),
      ]);

      if (detRes.data) {
        setStudentDetails(detRes.data);
      }
      if (mrkRes.data) {
        setMarksData(mrkRes.data);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load student examination marks');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrint = () => {
    if (!marksData) return;
    try {
      setIsGeneratingPdf(true);
      generateStudentMarksheetPdf(studentDetails, marksData, session, semId || 'Semester');
      setPdfDownloaded(true);

      try {
        window.print();
      } catch {}

      setTimeout(() => {
        setIsGeneratingPdf(false);
      }, 600);

      setTimeout(() => {
        setPdfDownloaded(false);
      }, 3500);
    } catch (err) {
      console.error('Failed to generate PDF:', err);
      setIsGeneratingPdf(false);
      try {
        window.print();
      } catch {}
    }
  };

  if (!rollNo) return null;

  return (
    <div
      id="student-marks-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/50 backdrop-blur-sm select-none animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        id="student-marks-modal-container"
        className="bg-[#FAFBFD] border border-slate-200/80 shadow-[0_24px_70px_-15px_rgba(0,0,0,0.2)] rounded-2xl sm:rounded-3xl w-full max-w-4xl h-full sm:h-auto sm:max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Bar */}
        <div className="bg-white border-b border-slate-100 px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#EBF7F0] border border-[#00B074]/15 flex items-center justify-center text-[#009A65] shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-cabinet font-extrabold text-slate-900">
                  Student Marksheet
                </h3>
                <span className="px-2.5 py-0.5 rounded-lg text-[11px] sm:text-xs font-mono tabular-nums font-semibold bg-[#EBF7F0] text-[#009A65]">
                  {rollNo}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 font-medium truncate mt-0.5">
                Provisional Examination Statement
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {marksData && (
              <button
                type="button"
                onClick={handlePrint}
                disabled={isGeneratingPdf}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3.5 sm:px-4 py-2 min-h-[40px] bg-[#00B074] hover:bg-[#009A65] text-white font-bold text-xs sm:text-sm rounded-xl shadow-[0_2px_10px_rgba(0,176,116,0.22)] transition-all cursor-pointer disabled:opacity-75"
              >
                {isGeneratingPdf ? (
                  <Loader2 className="w-4 h-4 text-white animate-spin" />
                ) : pdfDownloaded ? (
                  <Check className="w-4 h-4 text-white" />
                ) : (
                  <Printer className="w-4 h-4 text-white" />
                )}
                <span className="hidden xs:inline sm:inline">
                  {isGeneratingPdf
                    ? 'Generating...'
                    : pdfDownloaded
                    ? 'Downloaded'
                    : 'Print Result'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="w-10 h-10 flex items-center justify-center text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Official Printable Header for Modal Printout */}
        <div className="hidden print-only text-center border-b border-black pb-4 mb-4 p-4">
          <div className="flex items-center justify-center gap-2 mb-1">
            <img
              src="/bput_logo.png"
              alt="BPUT Logo"
              className="w-8 h-8 object-contain"
            />
            <span className="text-xs font-bold uppercase tracking-widest text-black">
              Educational Grade Statement
            </span>
          </div>
          <h1 className="text-lg font-black uppercase tracking-wider text-black">
            BIJU PATNAIK UNIVERSITY OF TECHNOLOGY, ROURKELA, ODISHA
          </h1>
          <h2 className="text-xs font-bold uppercase text-black tracking-wide mt-0.5">
            PROVISIONAL STATEMENT OF GRADES • {session}
          </h2>
          <div className="flex justify-between items-center text-[10px] text-black font-mono font-bold mt-2 border-t border-black pt-1">
            <span>Registration No: {rollNo}</span>
            <span>Portal: results.bput.ac.in</span>
            <span>
              Printed on:{' '}
              {new Date().toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </span>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-[#FAFBFD]">
          {isLoading && (
            <div className="p-12 text-center no-print">
              <div className="inline-block w-8 h-8 border-2 border-slate-200 border-t-[#00B074] rounded-full animate-spin mb-3" />
              <p className="text-sm font-bold text-slate-900">
                Loading student marks from BPUT server...
              </p>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Connecting to results.bput.ac.in
              </p>
            </div>
          )}

          {error && (
            <div className="p-4 bg-rose-50 text-rose-900 rounded-2xl text-xs border border-rose-200">
              <h4 className="font-bold text-sm mb-0.5">Notice</h4>
              <p className="font-medium text-rose-700">{error}</p>
            </div>
          )}

          {!isLoading && studentDetails && (
            <StudentDetailsCard
              student={studentDetails}
              semesterName={semId || 'Semester'}
              examSession={session}
            />
          )}

          {!isLoading && marksData && (
            <MarksTable
              marksData={marksData}
              examTitle={`Semester ${semId || ''}, ${session} Examination Result Summary`}
              student={studentDetails}
              examSession={session}
              semesterName={semId || undefined}
              onPrint={handlePrint}
            />
          )}
        </div>
      </div>
    </div>
  );
};
