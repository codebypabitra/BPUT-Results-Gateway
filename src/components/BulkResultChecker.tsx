import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  FileSpreadsheet,
  Users,
  Search,
  Download,
  Printer,
  CheckCircle2,
  AlertTriangle,
  Award,
  Eye,
  FileText,
  StopCircle,
  Play,
  Pause,
  ArrowUpDown,
  Activity,
  RotateCcw,
  Share2,
  Check,
  ChevronDown,
  HelpCircle,
  X,
} from 'lucide-react';
import { BPUT_SESSIONS, BulkStudentResult, classifyBacklogGrade } from '../types/bput';
import { getStudentSummary } from '../services/bputApi';
import { generateBulkClassReportPdf } from '../services/pdfGenerator';

interface BulkResultCheckerProps {
  session: string;
  setSession: (s: string) => void;
  onViewStudentMarks: (rollNo: string, semId: string, sessionName: string) => void;
  initialStart?: string;
  initialEnd?: string;
  initialRolls?: string;
  initialSession?: string;
  autoStart?: boolean;
  onShareBulk?: (shareUrl: string, title: string) => void;
}

interface AccessLog {
  id: string;
  timestamp: string;
  rollNo: string;
  status: 'PENDING' | 'SUCCESS' | 'BACKLOG' | 'NOT_FOUND' | 'ERROR';
  name?: string;
  sgpa?: number;
  message?: string;
}

export interface StudentPaper {
  code: string;
  name: string;
  grade: string;
  type: string;
  isBacklog: boolean;
  isExternal: boolean;
  isInternal: boolean;
  credits?: number | string;
  recheck?: number;
}

export const BulkResultChecker: React.FC<BulkResultCheckerProps> = ({
  session,
  setSession,
  onViewStudentMarks,
  initialStart = '',
  initialEnd = '',
  initialRolls = '',
  initialSession = '',
  autoStart = false,
  onShareBulk,
}) => {
  const [inputTab, setInputTab] = useState<'range' | 'csv' | 'paste'>('range');
  const [csvFileName, setCsvFileName] = useState<string>('');
  const [extractedRolls, setExtractedRolls] = useState<string[]>([]);

  const [rangeStart, setRangeStart] = useState<string>('');
  const [rangeEnd, setRangeEnd] = useState<string>('');
  const [pastedText, setPastedText] = useState<string>('');

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [activeRoll, setActiveRoll] = useState<string | null>(null);
  const [progressCount, setProgressCount] = useState<number>(0);
  const [totalToProcess, setTotalToProcess] = useState<number>(0);

  const [results, setResults] = useState<BulkStudentResult[]>([]);
  const [logs, setLogs] = useState<AccessLog[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [showLiveConsole, setShowLiveConsole] = useState<boolean>(true);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'PASSED' | 'BACKLOG' | 'NOT_FOUND'>('ALL');
  const [sortBy, setSortBy] = useState<'SGPA_DESC' | 'SGPA_ASC' | 'ROLL_ASC' | 'NAME_ASC'>('SGPA_DESC');
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [bulkPdfDownloaded, setBulkPdfDownloaded] = useState<boolean>(false);
  const [showAllSubjectNames, setShowAllSubjectNames] = useState<boolean>(false);
  const [expandedCardRolls, setExpandedCardRolls] = useState<Record<string, boolean>>({});

  const toggleCardRoll = (roll: string) => {
    setExpandedCardRolls((prev) => ({
      ...prev,
      [roll]: !prev[roll],
    }));
  };

  const isStoppedRef = useRef<boolean>(false);
  const isPausedRef = useRef<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [copiedShareLink, setCopiedShareLink] = useState<boolean>(false);

  useEffect(() => {
    if (initialSession && initialSession !== 'default_option') {
      setSession(initialSession);
    }
    if (initialStart && initialEnd) {
      setRangeStart(initialStart);
      setRangeEnd(initialEnd);
      setInputTab('range');
      if (autoStart) {
        const startNum = parseInt(initialStart.trim(), 10);
        const endNum = parseInt(initialEnd.trim(), 10);
        if (!isNaN(startNum) && !isNaN(endNum) && endNum >= startNum && endNum - startNum + 1 <= 150) {
          const autoRolls: string[] = [];
          for (let i = startNum; i <= endNum; i++) {
            autoRolls.push(String(i));
          }
          setTimeout(() => {
            handleStartBulkCheck(autoRolls);
          }, 250);
        }
      }
    } else if (initialRolls) {
      const rollsArr = initialRolls
        .split(',')
        .map((r) => r.trim())
        .filter((r) => r.length === 10);
      if (rollsArr.length > 0) {
        setInputTab('paste');
        setPastedText(rollsArr.join('\n'));
        if (autoStart) {
          setTimeout(() => {
            handleStartBulkCheck(rollsArr);
          }, 250);
        }
      }
    }
  }, []);

  const handleShareBulkLink = async () => {
    const params = new URLSearchParams();
    params.set('mode', 'bulk');
    let shareLabel = 'BPUT Class Results';

    if (inputTab === 'range' && rangeStart && rangeEnd) {
      params.set('start', rangeStart.trim());
      params.set('end', rangeEnd.trim());
      shareLabel = `BPUT Class Results (${rangeStart} - ${rangeEnd})`;
    } else if (extractedRolls.length > 0) {
      params.set('rolls', extractedRolls.slice(0, 30).join(','));
      shareLabel = `BPUT Class Results (${extractedRolls.length} students)`;
    } else if (pastedText.trim()) {
      const matches = pastedText.match(/\b\d{10}\b/g) || [];
      if (matches.length > 0) {
        params.set('rolls', matches.slice(0, 30).join(','));
        shareLabel = `BPUT Class Results (${matches.length} students)`;
      }
    }

    if (session && session !== 'default_option') {
      params.set('session', session);
    }

    const shareUrl = `${window.location.origin}${window.location.pathname}?${params.toString()}`;

    if (onShareBulk) {
      onShareBulk(shareUrl, shareLabel);
    } else {
      if (navigator.share && window.isSecureContext) {
        try {
          await navigator.share({
            title: shareLabel,
            text: `Check provisional BPUT class results: ${shareUrl}`,
            url: shareUrl,
          });
          return;
        } catch (err: any) {
          if (err.name === 'AbortError') return;
        }
      }
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedShareLink(true);
        setTimeout(() => setCopiedShareLink(false), 2500);
      } catch {}
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCsvFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      parseRollNumbersFromText(text);
    };
    reader.readAsText(file);
  };

  const parseRollNumbersFromText = (text: string) => {
    const matches = text.match(/\b\d{10}\b/g) || [];
    const uniqueRolls = Array.from(new Set(matches));
    setExtractedRolls(uniqueRolls);
    if (uniqueRolls.length === 0) {
      setStatusMessage('No valid 10-digit registration numbers found in the file.');
    } else {
      setStatusMessage(`Found ${uniqueRolls.length} registration numbers ready for checking.`);
    }
  };

  const generateRangeRolls = () => {
    const startNum = parseInt(rangeStart.trim(), 10);
    const endNum = parseInt(rangeEnd.trim(), 10);

    if (isNaN(startNum) || isNaN(endNum) || rangeStart.length !== 10 || rangeEnd.length !== 10) {
      setStatusMessage('Please enter valid 10-digit starting and ending registration numbers.');
      return [];
    }

    if (endNum < startNum) {
      setStatusMessage('End registration number must be greater than or equal to start number.');
      return [];
    }

    const count = endNum - startNum + 1;
    if (count > 150) {
      setStatusMessage(`Range of ${count} students is too large. Please limit to at most 150 students per run.`);
      return [];
    }

    const rolls: string[] = [];
    for (let i = startNum; i <= endNum; i++) {
      rolls.push(String(i));
    }
    return rolls;
  };

  const handleStartBulkCheck = async (overrideRolls?: string[]) => {
    let targetRolls: string[] = [];

    if (overrideRolls && overrideRolls.length > 0) {
      targetRolls = overrideRolls;
    } else if (inputTab === 'csv') {
      targetRolls = extractedRolls;
    } else if (inputTab === 'range') {
      targetRolls = generateRangeRolls();
    } else if (inputTab === 'paste') {
      const matches = pastedText.match(/\b\d{10}\b/g) || [];
      targetRolls = Array.from(new Set(matches));
    }

    if (targetRolls.length === 0) {
      setStatusMessage('Please provide at least one valid 10-digit registration number.');
      return;
    }

    if (session === 'default_option' || !session) {
      setStatusMessage('Please select an examination session.');
      return;
    }

    const urlParams = new URLSearchParams();
    urlParams.set('mode', 'bulk');
    if (inputTab === 'range' && rangeStart && rangeEnd) {
      urlParams.set('start', rangeStart.trim());
      urlParams.set('end', rangeEnd.trim());
    } else if (targetRolls.length > 0) {
      urlParams.set('rolls', targetRolls.slice(0, 30).join(','));
    }
    if (session && session !== 'default_option') {
      urlParams.set('session', session);
    }
    window.history.replaceState(null, '', `?${urlParams.toString()}`);

    setIsProcessing(true);
    setIsPaused(false);
    isStoppedRef.current = false;
    isPausedRef.current = false;

    setProgressCount(0);
    setTotalToProcess(targetRolls.length);
    setResults([]);
    setLogs([]);
    setStatusMessage(null);

    const CONCURRENCY = 8;
    let nextIndex = 0;
    let processedTotal = 0;

    const worker = async () => {
      while (nextIndex < targetRolls.length && !isStoppedRef.current) {
        while (isPausedRef.current && !isStoppedRef.current) {
          await new Promise((resolve) => setTimeout(resolve, 150));
        }
        if (isStoppedRef.current) break;

        const idx = nextIndex++;
        if (idx >= targetRolls.length) break;

        const roll = targetRolls[idx];
        setActiveRoll(roll);

        const timeStr = new Date().toLocaleTimeString('en-GB');
        const pendingLogId = `log-${roll}-${Date.now()}`;
        setLogs((prev) => [
          {
            id: pendingLogId,
            timestamp: timeStr,
            rollNo: roll,
            status: 'PENDING',
            message: 'Accessing BPUT server...',
          },
          ...prev.slice(0, 35),
        ]);

        let data: BulkStudentResult | null = null;
        let lastError: any = null;

        for (let attempt = 0; attempt < 3; attempt++) {
          if (isStoppedRef.current) break;
          try {
            const res = await getStudentSummary(roll, session);
            if (res?.data) {
              const studentRec = res.data;
              data = studentRec;
              if (studentRec.status !== 'NOT_FOUND') {
                break;
              }
              if (attempt === 0) {
                await new Promise((r) => setTimeout(r, 300));
              } else {
                break;
              }
            }
          } catch (err: any) {
            lastError = err;
            if (attempt < 2) {
              await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
            }
          }
        }

        if (data) {
          setResults((prev) => [...prev, data!]);
          processedTotal++;
          setProgressCount(processedTotal);

          const extCount = data.externalBacklogsCount || 0;
          const intCount = data.internalBacklogsCount || 0;
          const backlogTypeDetails =
            extCount > 0 && intCount > 0
              ? ` [${extCount} F(EX), ${intCount} F(INT)]`
              : extCount > 0
              ? ` [${extCount} F(EX)]`
              : intCount > 0
              ? ` [${intCount} F(INT)]`
              : '';

          setLogs((prev) =>
            prev.map((l) =>
              l.id === pendingLogId
                ? {
                    ...l,
                    status:
                      data!.status === 'PASSED'
                        ? 'SUCCESS'
                        : data!.status === 'BACKLOG'
                        ? 'BACKLOG'
                        : 'NOT_FOUND',
                    name: data!.studentName !== 'Record Not Found' ? data!.studentName : undefined,
                    sgpa: data!.sgpa,
                    message:
                      data!.status === 'PASSED'
                        ? `Passed · SGPA: ${data!.sgpa.toFixed(2)}`
                        : data!.status === 'BACKLOG'
                        ? `${data!.backlogsCount} Backlog${data!.backlogsCount > 1 ? 's' : ''}${backlogTypeDetails} · SGPA: ${data!.sgpa.toFixed(2)}`
                        : 'Result record not published for this session',
                  }
                : l
            )
          );
        } else {
          const failedRecord: BulkStudentResult = {
            rollNo: roll,
            studentName: 'Gateway Error',
            collegeName: 'N/A',
            branchName: 'N/A',
            semester: 'N/A',
            semId: '',
            sgpa: 0,
            credits: 0,
            totalSubjects: 0,
            passedSubjects: 0,
            backlogsCount: 0,
            externalBacklogsCount: 0,
            internalBacklogsCount: 0,
            otherBacklogsCount: 0,
            backlogSubjects: [],
            status: 'NOT_FOUND',
            grades: [],
          };
          setResults((prev) => [...prev, failedRecord]);
          processedTotal++;
          setProgressCount(processedTotal);

          setLogs((prev) =>
            prev.map((l) =>
              l.id === pendingLogId
                ? {
                    ...l,
                    status: 'ERROR',
                    message: lastError?.message || 'Server connection error',
                  }
                : l
            )
          );
        }
      }
    };

    const workerThreads = Array.from(
      { length: Math.min(CONCURRENCY, targetRolls.length) },
      () => worker()
    );

    await Promise.all(workerThreads);

    setActiveRoll(null);
    setIsProcessing(false);
    setIsPaused(false);
    if (!isStoppedRef.current) {
      setStatusMessage(
        `Complete! Successfully processed all ${targetRolls.length} students with high-speed parallel tracking.`
      );
    }
  };

  const handleStop = () => {
    isStoppedRef.current = true;
    setIsProcessing(false);
    setIsPaused(false);
    setActiveRoll(null);
  };

  const handleTogglePause = () => {
    const nextPaused = !isPaused;
    setIsPaused(nextPaused);
    isPausedRef.current = nextPaused;
  };

  const handleRetryUnresolved = async () => {
    const unresolvedRolls = results
      .filter((r) => r.status === 'NOT_FOUND')
      .map((r) => r.rollNo);

    if (unresolvedRolls.length === 0) return;

    setStatusMessage(`Re-checking ${unresolvedRolls.length} unresolved students directly...`);
    setIsProcessing(true);

    for (const roll of unresolvedRolls) {
      try {
        const res = await getStudentSummary(roll, session);
        if (res.data) {
          setResults((prev) =>
            prev.map((item) => (item.rollNo === roll ? res.data : item))
          );
        }
      } catch {}
    }

    setIsProcessing(false);
    setStatusMessage(`Completed re-check for unresolved students.`);
  };

  const getAllStudentPapers = (st: BulkStudentResult): StudentPaper[] => {
    if (st.grades && Array.isArray(st.grades) && st.grades.length > 0) {
      return st.grades.map((g: any) => {
        const tp = String(g.subjectTP || '').trim().toUpperCase();
        const classification = classifyBacklogGrade(g.grade, tp);
        return {
          code: String(g.subjectCODE || '').trim(),
          name: String(g.subjectName || '').trim(),
          grade: classification.displayGrade || String(g.grade || '').trim(),
          type: tp,
          isBacklog: classification.isBacklog,
          isExternal: classification.isExternal,
          isInternal: classification.isInternal,
          credits: g.subjectCredits,
          recheck: g.recheck === 1 ? 1 : 0,
        };
      });
    }

    if (st.backlogDetails && st.backlogDetails.length > 0) {
      return st.backlogDetails.map((b) => {
        const classification = classifyBacklogGrade(b.grade, b.subjectTP);
        return {
          code: b.subjectCode,
          name: b.subjectName,
          grade: b.grade || classification.displayGrade,
          type: b.subjectTP || '',
          isBacklog: true,
          isExternal: classification.isExternal,
          isInternal: classification.isInternal,
          credits: b.credits,
          recheck: b.recheck === 1 ? 1 : 0,
        };
      });
    }

    if (st.backlogSubjects && st.backlogSubjects.length > 0) {
      return st.backlogSubjects.map((str) => {
        const matchWithDash = str.match(/^([A-Za-z0-9]+)\s*-\s*(.*?)\s*\((.*?)\)$/);
        if (matchWithDash) {
          const rawStatus = matchWithDash[3].trim();
          const classification = classifyBacklogGrade(rawStatus);
          return {
            code: matchWithDash[1].trim(),
            name: matchWithDash[2].trim(),
            grade: classification.displayGrade,
            type: classification.backlogType,
            isBacklog: classification.isBacklog,
            isExternal: classification.isExternal,
            isInternal: classification.isInternal,
            recheck: 0,
          };
        }
        return {
          code: str,
          name: '',
          grade: 'BACKLOG',
          type: '',
          isBacklog: true,
          isExternal: true,
          isInternal: false,
          recheck: 0,
        };
      });
    }

    return [];
  };

  const handleGenerateBulkPdf = () => {
    if (sortedFilteredResults.length === 0) return;
    try {
      setIsExportingPdf(true);
      generateBulkClassReportPdf(
        sortedFilteredResults,
        session,
        averageSgpa,
        passedRecords.length,
        backlogRecords.length,
        totalClassExtBacklogs,
        totalClassIntBacklogs
      );
      setBulkPdfDownloaded(true);
      setTimeout(() => setIsExportingPdf(false), 700);
      setTimeout(() => setBulkPdfDownloaded(false), 3500);
    } catch (err) {
      console.error('Failed to generate bulk PDF:', err);
      setIsExportingPdf(false);
    }
  };

  const handlePrintBulk = () => {
    handleGenerateBulkPdf();
    try {
      window.print();
    } catch {}
  };

  const handleDownloadSampleCsv = () => {
    const sampleContent =
      'registration_number\n2001289001\n2001289002\n2001289003\n2001289004\n2001289005\n';
    const blob = new Blob([sampleContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'bput_sample_students.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportResultsCsv = () => {
    if (results.length === 0) return;

    let csv =
      'Rank,Registration_No,Student_Name,College,Branch,Semester,SGPA,Total_Credits,Status,Total_Subjects,Passed_Subjects,Total_Backlogs,External_Backlogs_F_EX,Internal_Backlogs_F_INT,All_Papers_With_Grades,Backlog_Details\n';

    sortedFilteredResults.forEach((st, idx) => {
      const cleanName = `"${(st.studentName || '').replace(/"/g, '""')}"`;
      const cleanCollege = `"${(st.collegeName || '').replace(/"/g, '""')}"`;
      const cleanBranch = `"${(st.branchName || '').replace(/"/g, '""')}"`;
      const papers = getAllStudentPapers(st);
      const allPapersStr = `"${papers.map((p) => `${p.code}: ${p.grade}`).join('; ')}"`;
      const backlogs = papers.filter((p) => p.isBacklog);
      const backlogNotes = `"${backlogs
        .map((b) => `${b.code}: ${b.name || 'Subject'} [${b.grade}]`)
        .join('; ')}"`;

      csv += `${idx + 1},${st.rollNo},${cleanName},${cleanCollege},${cleanBranch},${st.semester},${
        st.sgpa
      },${st.credits},${st.status},${st.totalSubjects},${st.passedSubjects},${st.backlogsCount},${
        st.externalBacklogsCount || 0
      },${st.internalBacklogsCount || 0},${allPapersStr},${backlogNotes}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `BPUT_Class_Results_${session.replace(/[^a-zA-Z0-9]/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const validRecords = results.filter((r) => r.status !== 'NOT_FOUND');
  const passedRecords = results.filter((r) => r.status === 'PASSED');
  const backlogRecords = results.filter((r) => r.status === 'BACKLOG');

  const totalClassExtBacklogs = results.reduce(
    (acc, r) => acc + (r.externalBacklogsCount || 0),
    0
  );
  const totalClassIntBacklogs = results.reduce(
    (acc, r) => acc + (r.internalBacklogsCount || 0),
    0
  );

  const averageSgpa =
    validRecords.length > 0
      ? (validRecords.reduce((acc, curr) => acc + (curr.sgpa || 0), 0) / validRecords.length).toFixed(2)
      : '0.00';

  const topperStudent = [...validRecords].sort((a, b) => (b.sgpa || 0) - (a.sgpa || 0))[0];

  const sortedFilteredResults = results
    .filter((st) => {
      if (filterStatus === 'PASSED' && st.status !== 'PASSED') return false;
      if (filterStatus === 'BACKLOG' && st.status !== 'BACKLOG') return false;
      if (filterStatus === 'NOT_FOUND' && st.status !== 'NOT_FOUND') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesRoll = st.rollNo.toLowerCase().includes(q);
        const matchesName = st.studentName.toLowerCase().includes(q);
        const matchesBranch = st.branchName.toLowerCase().includes(q);
        return matchesRoll || matchesName || matchesBranch;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'SGPA_DESC') return (b.sgpa || 0) - (a.sgpa || 0);
      if (sortBy === 'SGPA_ASC') return (a.sgpa || 0) - (b.sgpa || 0);
      if (sortBy === 'ROLL_ASC') return a.rollNo.localeCompare(b.rollNo);
      if (sortBy === 'NAME_ASC') return a.studentName.localeCompare(b.studentName);
      return 0;
    });

  return (
    <div id="bulk-mode-panel" className="space-y-6">
      {/* Configuration & Input Card */}
      <section className="bg-[#FAFBFD] rounded-2xl border border-slate-200/80 p-4 sm:p-6 no-print">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-5 border-b border-slate-200/70 gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#EBF7F0] border border-emerald-200/80 text-[#009A65] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-cabinet font-extrabold text-slate-900 leading-tight">
                Bulk Class &amp; Batch Result Checker
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Evaluate an entire batch with automated recheck indicators, pass rates &amp; PDF export
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadSampleCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-[#009A65] bg-white hover:bg-[#FAFCFB] rounded-xl border border-slate-200 hover:border-emerald-300 transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap shadow-2xs"
            title="Download CSV Template"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#00B074]" />
            <span>Sample CSV File</span>
          </button>
        </div>

        {/* Session Selector */}
        <div className="mb-5">
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Examination Session <span className="text-rose-500">*</span>
          </label>
          <select
            value={session}
            onChange={(e) => setSession(e.target.value)}
            disabled={isProcessing}
            className="w-full sm:w-80 h-11 px-3.5 text-sm font-medium bg-[#FAFBFD] focus:bg-white border border-slate-200 focus:border-[#00B074] focus:ring-4 focus:ring-emerald-500/10 rounded-xl outline-none transition-all text-slate-900 cursor-pointer"
          >
            <option value="default_option">-- Select Examination Session --</option>
            {BPUT_SESSIONS.map((sess) => (
              <option key={sess} value={sess}>
                {sess}
              </option>
            ))}
          </select>
        </div>

        {/* Input Mode Tabs - Segmented Control */}
        <div className="bg-slate-100/90 p-1 rounded-xl inline-flex items-center gap-1 mb-4 text-xs font-semibold overflow-x-auto max-w-full border border-slate-200/80">
          <button
            type="button"
            onClick={() => setInputTab('range')}
            className={`px-3.5 py-2 min-h-[38px] shrink-0 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              inputTab === 'range'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-[#00B074]" />
            <span>Registration Range</span>
          </button>

          <button
            type="button"
            onClick={() => setInputTab('csv')}
            className={`px-3.5 py-2 min-h-[38px] shrink-0 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              inputTab === 'csv'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Upload className="w-3.5 h-3.5 text-[#00B074]" />
            <span>Upload CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setInputTab('paste')}
            className={`px-3.5 py-2 min-h-[38px] shrink-0 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
              inputTab === 'paste'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5 text-[#00B074]" />
            <span>Paste Roll Numbers</span>
          </button>
        </div>

        {/* Tab 1: Range Generator */}
        {inputTab === 'range' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Start Registration No.
                </label>
                <input
                  type="text"
                  maxLength={10}
                  value={rangeStart}
                  onChange={(e) => setRangeStart(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="Enter 10-digit start reg no."
                  className="w-full h-11 px-3.5 text-sm font-mono font-semibold tabular-nums bg-[#FAFBFD] focus:bg-white border border-slate-200 focus:border-[#00B074] focus:ring-4 focus:ring-emerald-500/10 rounded-xl outline-none placeholder:font-sans placeholder:font-normal placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  End Registration No.
                </label>
                <input
                  type="text"
                  maxLength={10}
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="Enter 10-digit end reg no."
                  className="w-full h-11 px-3.5 text-sm font-mono font-semibold tabular-nums bg-[#FAFBFD] focus:bg-white border border-slate-200 focus:border-[#00B074] focus:ring-4 focus:ring-emerald-500/10 rounded-xl outline-none placeholder:font-sans placeholder:font-normal placeholder:text-slate-400"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <p className="text-xs text-slate-500">
                Each registration number from start to end will be queried in real-time (up to 150 per run).
              </p>
              <div className="flex items-center gap-2">
                <span className="text-slate-400 font-medium text-xs select-none">Quick Batch:</span>
                <button
                  type="button"
                  onClick={() => {
                    setRangeStart('2101289121');
                    setRangeEnd('2101289125');
                    if (session === 'default_option') {
                      setSession('Even-(2024-25)');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono font-medium bg-[#EBF7F0] hover:bg-emerald-100 text-[#009A65] border border-emerald-200 transition-colors cursor-pointer"
                  title="Load sample roll range 2101289121 to 2101289125"
                >
                  <span>2101289121 – 2101289125</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: CSV Upload */}
        {inputTab === 'csv' && (
          <div className="space-y-3">
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border border-dashed border-slate-300 hover:border-[#00B074] rounded-2xl p-6 text-center cursor-pointer transition-all bg-[#FAFBFD] hover:bg-[#EBF7F0]/40"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />
              <Upload className="w-8 h-8 text-[#00B074] mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-900">
                Click to browse or drop CSV/TXT file with student registration numbers
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Supports column headers, comma-separated, or one registration number per line
              </p>
            </div>

            {csvFileName && (
              <div className="flex items-center justify-between p-3 bg-[#EBF7F0] rounded-xl border border-emerald-200 text-xs">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-[#009A65]" />
                  <span className="font-semibold text-slate-900">{csvFileName}</span>
                </div>
                <span className="font-mono font-semibold text-[#009A65]">
                  {extractedRolls.length} Registration Numbers Detected
                </span>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Paste */}
        {inputTab === 'paste' && (
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Paste registration numbers (separated by commas, spaces, or lines):
            </label>
            <textarea
              rows={4}
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder="e.g. 2001289001, 2001289002, 2001289003..."
              className="w-full p-3.5 text-xs sm:text-sm font-mono bg-[#FAFBFD] focus:bg-white border border-slate-200 focus:border-[#00B074] focus:ring-4 focus:ring-emerald-500/10 rounded-xl outline-none"
            />
          </div>
        )}

        {/* Status Message */}
        {statusMessage && (
          <div className="mt-4 p-3.5 bg-[#EBF7F0] text-emerald-950 border border-emerald-200/80 rounded-xl text-xs font-medium flex items-center justify-between gap-2">
            <span>{statusMessage}</span>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              aria-label="Dismiss status message"
              className="text-emerald-700 hover:text-emerald-950 p-1 rounded cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Actions & Live Progress Controls */}
        <div className="mt-5 pt-4 border-t border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
            {!isProcessing ? (
              <button
                type="button"
                onClick={() => handleStartBulkCheck()}
                className="w-full sm:w-auto h-11 min-h-[44px] px-6 py-2.5 bg-[#00B074] hover:bg-[#009A65] text-white font-semibold text-sm rounded-xl shadow-sm shadow-[#00B074]/25 transition-all flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-white text-white" />
                <span>Start Checking Results</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleTogglePause}
                  className="flex-1 sm:flex-none h-11 min-h-[44px] px-4 py-2 bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold text-xs rounded-xl border border-amber-300 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isPaused ? (
                    <Play className="w-3.5 h-3.5 fill-amber-900 text-amber-900" />
                  ) : (
                    <Pause className="w-3.5 h-3.5" />
                  )}
                  <span>{isPaused ? 'Resume' : 'Pause'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleStop}
                  className="flex-1 sm:flex-none h-11 min-h-[44px] px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <StopCircle className="w-3.5 h-3.5" />
                  <span>Stop</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleShareBulkLink}
              className="w-full sm:w-auto h-11 min-h-[44px] px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
              title="Share unique link to this class query"
            >
              {copiedShareLink ? (
                <>
                  <Check className="w-4 h-4 text-[#009A65]" />
                  <span className="text-[#009A65]">Link Copied!</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 text-[#00B074]" />
                  <span>Share Batch Link</span>
                </>
              )}
            </button>

            {results.length > 0 && !isProcessing && (
              <button
                type="button"
                onClick={() => {
                  setResults([]);
                  setLogs([]);
                  setProgressCount(0);
                }}
                className="w-full sm:w-auto h-11 min-h-[44px] px-4 py-2 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-600 hover:text-rose-600 text-xs font-semibold rounded-xl border border-slate-200 transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear Table</span>
              </button>
            )}
          </div>

          {isProcessing && activeRoll && (
            <div className="flex items-center gap-2 px-3.5 py-2 bg-[#EBF7F0] border border-emerald-200 rounded-xl text-xs font-medium text-emerald-900">
              <Activity className="w-4 h-4 text-[#009A65] animate-spin" />
              <span>
                Accessing Reg No: <strong className="font-mono">{activeRoll}</strong> ({progressCount + 1}/
                {totalToProcess})
              </span>
            </div>
          )}
        </div>

        {/* Progress Bar */}
        {isProcessing && totalToProcess > 0 && (
          <div className="mt-4 pt-2">
            <div className="flex justify-between text-xs font-medium text-slate-600 mb-1.5 tabular-nums">
              <span>Overall Progress</span>
              <span>
                {progressCount} of {totalToProcess} processed (
                {Math.round((progressCount / totalToProcess) * 100)}%)
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#00B074] rounded-full transition-all duration-300"
                style={{ width: `${Math.round((progressCount / totalToProcess) * 100)}%` }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Live Student Data Access Stream Drawer */}
      {logs.length > 0 && (
        <div className="bg-white border border-slate-200/80 shadow-xs rounded-2xl overflow-hidden no-print">
          <div className="px-4 sm:px-5 py-3 bg-[#FAFCFB] border-b border-slate-200/80 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#EBF7F0] border border-emerald-200/80 flex items-center justify-center text-[#009A65] shrink-0">
                <Activity className="w-4 h-4" />
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-cabinet font-bold text-slate-900 text-xs sm:text-sm truncate">
                  Live Student Data Stream
                </span>
                <span className="text-xs font-mono text-slate-400 hidden sm:inline tabular-nums">
                  · {logs.length} entries
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowLiveConsole(!showLiveConsole)}
              className="text-xs font-semibold text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              {showLiveConsole ? 'Hide Stream' : 'Show Stream'}
            </button>
          </div>

          {showLiveConsole && (
            <div className="max-h-52 sm:max-h-56 overflow-y-auto divide-y divide-slate-100 bg-white">
              {logs.map((log) => {
                const isPending = log.status === 'PENDING';
                const isSuccess = log.status === 'SUCCESS';
                const isBacklog = log.status === 'BACKLOG';
                const isNotFound = log.status === 'NOT_FOUND';

                return (
                  <div
                    key={log.id}
                    className="px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 flex-wrap min-w-0">
                      <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                        {log.timestamp}
                      </span>
                      <span className="font-mono font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                        {log.rollNo}
                      </span>
                      {log.name && (
                        <span className="font-semibold text-slate-800 truncate max-w-[160px] sm:max-w-xs">
                          {log.name}
                        </span>
                      )}
                    </div>

                    <div className="shrink-0">
                      {isPending ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                          <Activity className="w-3 h-3 animate-spin" />
                          <span>Querying...</span>
                        </span>
                      ) : isSuccess ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#009A65]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span className="font-mono tabular-nums">
                            All Clear · SGPA {log.sgpa?.toFixed(2)}
                          </span>
                        </span>
                      ) : isBacklog ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-600">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>{log.message}</span>
                        </span>
                      ) : isNotFound ? (
                        <span className="text-xs font-medium text-slate-400">Not Published</span>
                      ) : (
                        <span className="text-xs font-medium text-rose-600">{log.message}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Real-time Results Dashboard & Table */}
      {results.length > 0 && (
        <div className="space-y-4">
          {/* Top Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 print:grid-cols-5 print:gap-2 print:mb-3">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
              <span className="text-xs text-slate-500 font-medium block">Total Loaded</span>
              <span className="text-2xl font-cabinet font-black text-slate-900 font-mono tabular-nums mt-1 block">
                {results.length}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">Students accessed</span>
            </div>

            <div className="bg-[#EBF7F0] p-4 rounded-2xl border border-emerald-200/80 shadow-2xs">
              <span className="text-xs text-emerald-800 font-medium block">All Clear (Passed)</span>
              <span className="text-2xl font-cabinet font-black text-[#009A65] font-mono tabular-nums mt-1 block">
                {passedRecords.length}
              </span>
              <span className="text-[11px] text-emerald-700 font-medium block mt-0.5 tabular-nums">
                {validRecords.length > 0
                  ? `${Math.round((passedRecords.length / validRecords.length) * 100)}% Pass Rate`
                  : '0%'}
              </span>
            </div>

            <div className="bg-rose-50/80 p-4 rounded-2xl border border-rose-200/80 shadow-2xs">
              <span className="text-xs text-rose-800 font-medium block">With Backlogs</span>
              <span className="text-2xl font-cabinet font-black text-rose-700 font-mono tabular-nums mt-1 block">
                {backlogRecords.length}
              </span>
              <div className="flex items-center gap-2 mt-1 text-[11px] font-mono text-rose-700 flex-wrap tabular-nums">
                <span>{totalClassExtBacklogs} F(EX)</span>
                <span aria-hidden="true">·</span>
                <span>{totalClassIntBacklogs} F(INT)</span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
              <span className="text-xs text-slate-500 font-medium block">Class Mean SGPA</span>
              <span className="text-2xl font-cabinet font-black text-slate-900 font-mono tabular-nums mt-1 block">
                {averageSgpa}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">Average score</span>
            </div>

            <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200/80 shadow-2xs col-span-2 sm:col-span-1">
              <span className="text-xs text-amber-800 font-medium flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-amber-600" />
                <span>Class Topper</span>
              </span>
              <span className="text-2xl font-cabinet font-black text-slate-900 font-mono tabular-nums mt-1 block">
                {topperStudent ? topperStudent.sgpa.toFixed(2) : '0.00'}
              </span>
              <span
                className="text-[11px] text-amber-900 font-medium truncate block mt-0.5"
                title={topperStudent?.studentName}
              >
                {topperStudent ? topperStudent.studentName : 'No records'}
              </span>
            </div>
          </div>

          {/* Table Container */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.06)] overflow-hidden">
            {/* Table Control Bar */}
            <div className="p-4 sm:p-5 border-b border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#FAFCFB] no-print">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative w-full sm:w-64">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name, roll no, branch..."
                    className="w-full h-10 pl-9 pr-3 text-xs bg-white border border-slate-200 focus:border-[#00B074] rounded-xl font-medium outline-none transition-all"
                  />
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
                </div>

                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setFilterStatus('ALL')}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                      filterStatus === 'ALL'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    All ({results.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterStatus('PASSED')}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                      filterStatus === 'PASSED'
                        ? 'bg-[#00B074] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Pass ({passedRecords.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterStatus('BACKLOG')}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                      filterStatus === 'BACKLOG'
                        ? 'bg-rose-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Backlog ({backlogRecords.length})
                  </button>
                </div>
              </div>

              {/* Sorting and Exports */}
              <div className="flex items-center flex-wrap gap-2">
                <select
                  value={sortBy}
                  onChange={(e: any) => setSortBy(e.target.value)}
                  className="h-10 px-3 text-xs font-semibold bg-white border border-slate-200 focus:border-[#00B074] rounded-xl text-slate-800 cursor-pointer outline-none"
                >
                  <option value="SGPA_DESC">Sort: SGPA (Highest First)</option>
                  <option value="SGPA_ASC">Sort: SGPA (Lowest First)</option>
                  <option value="ROLL_ASC">Sort: Registration No.</option>
                  <option value="NAME_ASC">Sort: Student Name</option>
                </select>

                {results.some((r) => r.status === 'NOT_FOUND') && !isProcessing && (
                  <button
                    type="button"
                    onClick={handleRetryUnresolved}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                    title="Retry only unresolved student records"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Retry ({results.filter((r) => r.status === 'NOT_FOUND').length})</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleShareBulkLink}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  {copiedShareLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#009A65]" />
                      <span className="text-[#009A65]">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5 text-[#00B074]" />
                      <span>Share Link</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleExportResultsCsv}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-slate-600" />
                  <span>Export CSV</span>
                </button>

                <button
                  type="button"
                  onClick={handleGenerateBulkPdf}
                  disabled={isExportingPdf}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-[#00B074] hover:bg-[#009A65] text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-75"
                >
                  <FileText className="w-3.5 h-3.5 text-white" />
                  <span>
                    {isExportingPdf ? 'Generating...' : bulkPdfDownloaded ? 'PDF Saved' : 'Download PDF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintBulk}
                  className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-white" />
                  <span>Print</span>
                </button>
              </div>
            </div>

            {/* Quick Grade Scale Legend */}
            <div className="hidden md:flex items-center justify-between px-5 py-2.5 bg-slate-50/70 border-b border-slate-200/70 text-xs text-slate-600 no-print">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-[#00B074]" />
                  <span>Scale:</span>
                </span>
                <span className="text-emerald-700 font-medium">
                  Cleared: O (10), E (9), A (8), B (7), C (6), D (5)
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="text-rose-600 font-medium">
                  Backlog: F (Exam), M (Malpractice), S (Absent)
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span className="text-slate-500">* = Rechecked</span>
              </div>
              <span className="text-xs font-mono font-semibold text-slate-700 tabular-nums">
                {sortedFilteredResults.length} / {results.length} Students
              </span>
            </div>

            {/* Desktop/Tablet Table */}
            <div className="hidden md:block overflow-x-auto w-full print:block">
              <table className="w-full text-left text-xs text-slate-900 border-collapse min-w-[1150px] print:min-w-full">
                <thead className="bg-slate-50 text-slate-600 text-xs font-semibold border-b border-slate-200/80">
                  <tr>
                    <th className="py-3.5 px-3 w-14 text-center">Rank</th>
                    <th className="py-3.5 px-3 w-28">Reg No.</th>
                    <th className="py-3.5 px-4 w-44">Student Name</th>
                    <th className="py-3.5 px-4 w-48">Branch &amp; College</th>
                    <th className="py-3.5 px-3 w-20 text-center">SGPA</th>
                    <th className="py-3.5 px-3 w-16 text-center">Credits</th>
                    <th className="py-3.5 px-4 min-w-[500px] lg:min-w-[620px]">
                      Subjects &amp; Obtained Grades
                    </th>
                    <th className="py-3.5 px-3 w-24 text-center no-print">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedFilteredResults.map((st, idx) => {
                    const isTopper = idx === 0 && st.sgpa > 0 && sortBy === 'SGPA_DESC';
                    const hasBacklog = st.status === 'BACKLOG';
                    const allPapers = getAllStudentPapers(st);

                    return (
                      <tr
                        key={`${st.rollNo}-${idx}`}
                        className={`transition-colors ${
                          isTopper
                            ? 'bg-amber-50/40'
                            : hasBacklog
                            ? 'bg-rose-50/25'
                            : 'bg-white'
                        } hover:bg-slate-50/70`}
                      >
                        <td className="py-3.5 px-3 text-center font-mono font-semibold text-slate-600 align-top tabular-nums">
                          {isTopper ? '🏆 1' : idx + 1}
                        </td>
                        <td className="py-3.5 px-3 font-mono font-semibold text-slate-900 align-top tabular-nums">
                          {st.rollNo}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900 align-top">
                          {st.studentName}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 align-top break-words whitespace-normal">
                          <span className="block font-semibold text-slate-800">{st.branchName}</span>
                          <span className="block text-[11px] text-slate-500 mt-1 leading-snug">
                            {st.collegeName}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-center font-mono font-bold text-sm align-top tabular-nums">
                          {st.sgpa > 0 ? (
                            <span
                              className={`px-2 py-0.5 rounded-lg border ${
                                hasBacklog
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-[#EBF7F0] text-[#009A65] border-emerald-200'
                              }`}
                            >
                              {st.sgpa.toFixed(2)}
                            </span>
                          ) : (
                            <span className="text-slate-400">0.00</span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-center font-mono font-semibold text-slate-700 align-top tabular-nums">
                          {st.credits}
                        </td>

                        <td className="py-3.5 px-4 min-w-[500px] lg:min-w-[620px] align-top break-words">
                          {st.status !== 'NOT_FOUND' ? (
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                                {st.status === 'PASSED' ? (
                                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#009A65]">
                                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                    <span>All Clear ({allPapers.length} Papers Cleared)</span>
                                  </span>
                                ) : (
                                  <div className="flex items-center gap-2 flex-wrap text-rose-700 font-semibold">
                                    <span className="inline-flex items-center gap-1">
                                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                      {st.backlogsCount} Backlog{st.backlogsCount > 1 ? 's' : ''}
                                    </span>
                                    {(st.externalBacklogsCount || 0) > 0 && (
                                      <span className="text-[11px] font-mono bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded">
                                        {st.externalBacklogsCount} F(EX)
                                      </span>
                                    )}
                                    {(st.internalBacklogsCount || 0) > 0 && (
                                      <span className="text-[11px] font-mono bg-amber-50 border border-amber-200 text-amber-800 px-1.5 py-0.5 rounded">
                                        {st.internalBacklogsCount} F(INT)
                                      </span>
                                    )}
                                  </div>
                                )}
                                <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                                  Passed: {st.passedSubjects}/{st.totalSubjects} · Credits: {st.credits}
                                </span>
                              </div>

                              <div className="grid grid-cols-1 xl:grid-cols-2 gap-1.5 pt-0.5">
                                {allPapers.map((paper, pIdx) => {
                                  const isFail = paper.isBacklog;
                                  return (
                                    <div
                                      key={pIdx}
                                      className={`p-2 rounded-lg border text-xs leading-snug flex items-center justify-between gap-2 transition-colors ${
                                        isFail
                                          ? 'bg-rose-50/70 border-rose-200/80'
                                          : 'bg-[#FAFBFD] border-slate-200/70'
                                      }`}
                                    >
                                      <div className="min-w-0 flex items-center gap-2 flex-wrap">
                                        <span className="font-mono font-semibold text-slate-600 text-[11px] shrink-0">
                                          {paper.code}
                                        </span>
                                        <span className="font-medium text-slate-800 text-xs break-words">
                                          {paper.name || 'Subject'}
                                        </span>
                                      </div>
                                      <span
                                        className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded-md font-mono text-xs font-bold border ${
                                          isFail
                                            ? 'bg-rose-600 text-white border-rose-600'
                                            : 'bg-[#EBF7F0] text-[#009A65] border-emerald-200'
                                        }`}
                                      >
                                        {paper.grade}
                                        {paper.recheck === 1 && (
                                          <span
                                            className="text-rose-500 font-bold ml-0.5"
                                            title="Grade updated via official rechecking"
                                          >
                                            *
                                          </span>
                                        )}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-400 font-medium text-xs">
                              Record Not Published
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-3 text-center no-print align-top">
                          {st.status !== 'NOT_FOUND' && (
                            <button
                              type="button"
                              onClick={() => onViewStudentMarks(st.rollNo, st.semId, session)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#00B074] hover:bg-[#009A65] text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                              title="View detailed marksheet"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Marks</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Student Results Card View */}
            <div className="md:hidden p-3.5 space-y-3 no-print bg-[#FAFBFD]">
              <div className="bg-white border border-slate-200/80 rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-[#00B074]" />
                  <span>{sortedFilteredResults.length} Students</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const next = !showAllSubjectNames;
                    setShowAllSubjectNames(next);
                    const bulkRolls: Record<string, boolean> = {};
                    sortedFilteredResults.forEach((r) => {
                      bulkRolls[r.rollNo] = next;
                    });
                    setExpandedCardRolls(bulkRolls);
                  }}
                  className="text-xs font-semibold text-[#009A65] bg-[#EBF7F0] border border-emerald-200 px-2.5 py-1 rounded-lg cursor-pointer"
                >
                  {showAllSubjectNames ? 'Compact View' : 'Show Subject Names'}
                </button>
              </div>

              {sortedFilteredResults.map((st, idx) => {
                const isTopper = idx === 0 && st.sgpa > 0 && sortBy === 'SGPA_DESC';
                const hasBacklog = st.status === 'BACKLOG';
                const allPapers = getAllStudentPapers(st);
                const isCardExpanded =
                  expandedCardRolls[st.rollNo] !== undefined
                    ? expandedCardRolls[st.rollNo]
                    : showAllSubjectNames;

                return (
                  <div
                    key={`m-bulk-${st.rollNo}-${idx}`}
                    className={`p-4 rounded-2xl border transition-colors ${
                      isTopper
                        ? 'bg-amber-50/40 border-amber-200'
                        : hasBacklog
                        ? 'bg-rose-50/30 border-rose-200'
                        : 'bg-white border-slate-200/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 text-xs font-mono">
                        <span className="font-bold text-slate-600">
                          #{isTopper ? '1 TOPPER' : idx + 1}
                        </span>
                        <span className="text-slate-400" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-semibold text-slate-900">{st.rollNo}</span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-lg text-xs font-mono font-bold border ${
                          hasBacklog
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-[#EBF7F0] text-[#009A65] border-emerald-200'
                        }`}
                      >
                        SGPA: {st.sgpa > 0 ? st.sgpa.toFixed(2) : '0.00'}
                      </span>
                    </div>

                    <h4 className="font-cabinet font-bold text-slate-900 text-sm leading-snug">
                      {st.studentName}
                    </h4>
                    <p className="text-xs text-slate-500 mt-0.5">{st.branchName}</p>

                    <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                      {st.status === 'PASSED' ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#009A65]">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>All Clear ({allPapers.length} Cleared)</span>
                        </span>
                      ) : st.status === 'BACKLOG' ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {st.backlogsCount} Backlog{st.backlogsCount > 1 ? 's' : ''}
                          </span>
                        </span>
                      ) : (
                        <span className="text-slate-400">Record Not Published</span>
                      )}

                      <span className="font-mono text-slate-500 tabular-nums">
                        {st.credits} cr
                      </span>
                    </div>

                    {allPapers.length > 0 && (
                      <div className="mt-2.5 pt-2.5 border-t border-slate-100">
                        <div className="flex items-center justify-between gap-1.5 mb-2">
                          <span className="text-xs font-medium text-slate-500">
                            Subjects ({allPapers.length})
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleCardRoll(st.rollNo)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            <span>{isCardExpanded ? 'Compact' : 'Show Names'}</span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform ${
                                isCardExpanded ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        </div>

                        {isCardExpanded ? (
                          <div className="space-y-1.5">
                            {allPapers.map((paper, pIdx) => (
                              <div
                                key={`m-p-exp-${pIdx}`}
                                className={`p-2 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                                  paper.isBacklog
                                    ? 'bg-rose-50/70 border-rose-200'
                                    : 'bg-[#FAFBFD] border-slate-200/70'
                                }`}
                              >
                                <div className="min-w-0 flex items-center gap-1.5">
                                  <span className="font-mono text-[11px] text-slate-500 shrink-0">
                                    {paper.code}
                                  </span>
                                  <span className="font-medium text-slate-800 truncate">
                                    {paper.name || 'Subject'}
                                  </span>
                                </div>
                                <span
                                  className={`shrink-0 px-2 py-0.5 rounded font-mono text-xs font-bold ${
                                    paper.isBacklog
                                      ? 'bg-rose-600 text-white'
                                      : 'bg-[#EBF7F0] text-[#009A65]'
                                  }`}
                                >
                                  {paper.grade}
                                  {paper.recheck === 1 ? '*' : ''}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {allPapers.map((paper, pIdx) => (
                              <div
                                key={`m-p-badge-${pIdx}`}
                                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] font-mono ${
                                  paper.isBacklog
                                    ? 'bg-rose-50 border-rose-200 text-rose-800 font-semibold'
                                    : 'bg-[#FAFBFD] border-slate-200/80 text-slate-700'
                                }`}
                              >
                                <span>{paper.code}</span>
                                <span
                                  className={`font-bold ${
                                    paper.isBacklog ? 'text-rose-600' : 'text-[#009A65]'
                                  }`}
                                >
                                  {paper.grade}
                                  {paper.recheck === 1 ? '*' : ''}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {st.status !== 'NOT_FOUND' && (
                      <button
                        type="button"
                        onClick={() => onViewStudentMarks(st.rollNo, st.semId, session)}
                        className="mt-3 w-full h-11 min-h-[44px] bg-[#00B074] hover:bg-[#009A65] text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                        <span>View Marksheet</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Official Printable Report Footer */}
            <div className="hidden print-only p-4 border-t-2 border-slate-800 text-xs text-slate-800 print-page-break">
              <div className="flex justify-between items-end">
                <div>
                  <p className="font-bold uppercase tracking-wider text-black">
                    Class / College Academic Evaluation Summary
                  </p>
                  <p className="text-[10px] text-slate-600 mt-0.5">
                    Total Evaluated: {results.length} | Cleared: {passedRecords.length} | Backlogs:{' '}
                    {backlogRecords.length} | Mean SGPA: {averageSgpa}
                  </p>
                  <p className="text-[9px] text-slate-500 mt-1">
                    Computer Generated Record • University Results Gateway
                  </p>
                </div>
                <div className="text-right">
                  <div className="h-10" />
                  <p className="font-bold uppercase tracking-wider text-slate-900 border-t border-slate-800 pt-1">
                    Head of Department / Examination Cell
                  </p>
                  <p className="text-[10px] text-slate-600">Verification &amp; Record Signature</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
