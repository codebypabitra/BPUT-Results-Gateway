import React, { useState } from 'react';
import { BputStudentDetails } from '../types/bput';
import { Check, Copy, UserCheck, Building2, GraduationCap, Hash } from 'lucide-react';

interface StudentDetailsCardProps {
  student: BputStudentDetails;
  semesterName?: string;
  examSession?: string;
}

export const StudentDetailsCard: React.FC<StudentDetailsCardProps> = ({
  student,
  semesterName,
  examSession,
}) => {
  const [copied, setCopied] = useState(false);

  const copyRegNo = () => {
    navigator.clipboard.writeText(student.rollNo);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section
      className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_12px_36px_-15px_rgba(0,0,0,0.06)] overflow-hidden select-none"
      data-purpose="student-bio-card"
      id="grade-details"
    >
      {/* Compact Header Strip */}
      <div className="bg-[#FAFBFD] border-b border-slate-100 px-4 sm:px-5 py-3 flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-[#EBF7F0] border border-[#00B074]/15 flex items-center justify-center text-[#009A65] shrink-0">
          <UserCheck className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-cabinet font-extrabold text-slate-900 tracking-tight leading-tight truncate">
            {student.studentName || 'Student Academic Profile'}
          </h3>
          <p className="text-[11px] font-medium text-slate-500 leading-tight mt-0.5 truncate">
            Student Academic Profile · Provisional Record
          </p>
        </div>
      </div>

      {/* Hairline-Divided Compact Metadata Row */}
      <div className="px-4 sm:px-5 py-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-y-2.5 gap-x-4 lg:gap-0 lg:divide-x lg:divide-slate-100 items-start lg:items-center">
        {/* Registration Number */}
        <div className="lg:col-span-3 lg:pr-4 min-w-0">
          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <Hash className="w-3 h-3 shrink-0" />
            <span>Registration No.</span>
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="font-mono tabular-nums font-semibold text-sm text-slate-900 truncate">
              {student.rollNo}
            </span>
            <button
              type="button"
              onClick={copyRegNo}
              className="p-1 rounded-md text-slate-400 hover:text-[#009A65] hover:bg-[#EBF7F0] transition-colors cursor-pointer shrink-0"
              title={copied ? 'Copied!' : 'Copy Registration Number'}
              aria-label="Copy Registration Number"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#00B074]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Branch & Course */}
        <div className="lg:col-span-4 lg:px-4 min-w-0">
          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <GraduationCap className="w-3 h-3 shrink-0" />
            <span>Branch &amp; Course</span>
          </div>
          <p
            className="font-semibold text-xs sm:text-[13px] text-slate-800 truncate mt-0.5"
            title={student.branchName || student.courseName || 'N/A'}
          >
            {student.branchName || student.courseName || 'N/A'}
          </p>
        </div>

        {/* College / Institute */}
        <div className="sm:col-span-2 lg:col-span-5 lg:pl-4 min-w-0">
          <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <Building2 className="w-3 h-3 shrink-0" />
            <span>College / Institute</span>
          </div>
          <p
            className="font-semibold text-xs sm:text-[13px] text-slate-800 mt-0.5 leading-snug lg:truncate"
            title={student.collegeName || 'N/A'}
          >
            {student.collegeName || 'N/A'}
          </p>
        </div>
      </div>
    </section>
  );
};
