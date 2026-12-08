import React, { useState } from 'react';
import { BputStudentDetails } from '../types/bput';
import { Share2, Check, Copy, UserCheck } from 'lucide-react';

interface StudentDetailsCardProps {
  student: BputStudentDetails;
  semesterName?: string;
  examSession?: string;
  onShare?: () => void;
}

export const StudentDetailsCard: React.FC<StudentDetailsCardProps> = ({
  student,
  semesterName,
  examSession,
  onShare,
}) => {
  const [copied, setCopied] = useState(false);

  const copyRegNo = () => {
    navigator.clipboard.writeText(student.rollNo);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section
      className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.06)] overflow-hidden select-none"
      data-purpose="student-bio-card"
      id="grade-details"
    >
      <div className="border-b border-slate-100 bg-[#FAFBFD] px-5 sm:px-7 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EBF7F0] border border-[#00B074]/15 flex items-center justify-center text-[#009A65]">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-cabinet font-extrabold text-slate-900 tracking-tight leading-tight">
              Student Academic Profile
            </h3>
            <p className="text-xs font-medium text-slate-500">
              Official BPUT University Provisional Record
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {onShare && (
            <button
              type="button"
              onClick={onShare}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#00B074] hover:bg-[#009A65] text-white rounded-xl text-xs font-bold shadow-[0_4px_14px_0_rgba(0,176,116,0.25)] transition-all cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share Result</span>
            </button>
          )}
        </div>
      </div>

      <div className="p-5 sm:p-7 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Registration Number */}
        <div className="bg-[#FAFBFD] border border-slate-200/70 rounded-2xl p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
              Registration Number
            </span>
            <span className="font-mono tabular-nums font-semibold text-base sm:text-lg text-slate-900 block mt-0.5 truncate">
              {student.rollNo}
            </span>
          </div>
          <button
            type="button"
            onClick={copyRegNo}
            className="p-2 bg-white hover:bg-[#EBF7F0] text-slate-600 hover:text-[#009A65] border border-slate-200 rounded-xl transition-colors cursor-pointer shrink-0"
            title="Copy Registration Number"
          >
            {copied ? (
              <Check className="w-4 h-4 text-[#00B074]" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Student Name */}
        <div className="bg-[#FAFBFD] border border-slate-200/70 rounded-2xl p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
            Candidate Name
          </span>
          <span className="font-cabinet font-extrabold text-sm sm:text-base text-slate-900 truncate block mt-0.5">
            {student.studentName || 'N/A'}
          </span>
        </div>

        {/* Course / Branch */}
        <div className="bg-[#FAFBFD] border border-slate-200/70 rounded-2xl p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
            Branch &amp; Course
          </span>
          <span className="font-semibold text-xs sm:text-sm text-slate-800 truncate block mt-1">
            {student.branchName || student.courseName || 'N/A'}
          </span>
        </div>

        {/* College / Institute */}
        <div className="bg-[#FAFBFD] border border-slate-200/70 rounded-2xl p-4 md:col-span-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
            College / Institute
          </span>
          <span className="font-semibold text-xs sm:text-sm text-slate-800 block mt-1 leading-snug">
            {student.collegeName || 'N/A'}
          </span>
        </div>

        {/* Examination Session */}
        <div className="bg-[#FAFCFB] border border-[#00B074]/20 rounded-2xl p-4">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
            Semester &amp; Session
          </span>
          <span className="font-mono tabular-nums font-semibold text-xs sm:text-sm text-[#009A65] block mt-1">
            {semesterName || 'Semester'} · {examSession || 'Current Session'}
          </span>
        </div>
      </div>
    </section>
  );
};
