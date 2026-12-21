import React, { useState, useEffect } from 'react';
import { SearchForm } from './components/SearchForm';
import { ResultListTable } from './components/ResultListTable';
import { StudentDetailsCard } from './components/StudentDetailsCard';
import { MarksTable } from './components/MarksTable';
import { BulkResultChecker } from './components/BulkResultChecker';
import { StudentMarksModal } from './components/StudentMarksModal';
import { OfficialDisclaimer } from './components/OfficialDisclaimer';
import { MarqueeBanner } from './components/MarqueeBanner';
import {
  getStudentResultsList,
  getStudentDetails,
  getStudentMarksAndGrades,
  getStudentAllSessions,
} from './services/bputApi';
import {
  BputResultListItem,
  BputStudentDetails,
  BputMarksData,
  classifyBacklogGrade,
} from './types/bput';
import { generateStudentMarksheetPdf } from './services/pdfGenerator';
import { Check, AlertCircle, X, RefreshCw } from 'lucide-react';
import { ResultModeTabs, ResultViewMode } from './components/ResultModeTabs';
import { StudentCompareView } from './components/StudentCompareView';
import { AcademicFeaturesGrid } from './components/AcademicFeaturesGrid';
import { AcademicInsightsPanel } from './components/AcademicInsightsPanel';
import {
  getCachedStudentSessions,
  saveCachedStudentSessions,
  formatCacheAge,
} from './services/resultCache';

export default function App() {
  const [activeMode, setActiveMode] = useState<ResultViewMode>('single');
  const [session, setSession] = useState<string>('Odd-(2026-27)');
  const [rollNo, setRollNo] = useState<string>('');

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isFetchingSem, setIsFetchingSem] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [resultsList, setResultsList] = useState<BputResultListItem[]>([]);
  const [selectedSemId, setSelectedSemId] = useState<string>('');
  const [selectedSessionName, setSelectedSessionName] = useState<string>('');
  const [selectedSemName, setSelectedSemName] = useState<string>('');

  const [allSessionsList, setAllSessionsList] = useState<Array<{
    session: string;
    items: BputResultListItem[];
    marks?: BputMarksData;
  }>>([]);

  const [studentDetails, setStudentDetails] = useState<BputStudentDetails | null>(null);
  const [marksData, setMarksData] = useState<BputMarksData | null>(null);
  const [cacheInfo, setCacheInfo] = useState<{ cachedAt: number; fromCache: boolean } | null>(null);

  // Bulk parameters received from URL query
  const [bulkParams, setBulkParams] = useState<{
    start: string;
    end: string;
    rolls: string;
    session: string;
    autoStart: boolean;
  }>({
    start: '',
    end: '',
    rolls: '',
    session: '',
    autoStart: false,
  });

  // Compare parameters received from URL query (supports 2 to 8 students)
  const [compareParams, setCompareParams] = useState<{
    rolls: string[];
    session: string;
    autoStart: boolean;
  }>({
    rolls: [],
    session: '',
    autoStart: false,
  });

  // Global floating toast notification
  const [toast, setToast] = useState<{ title: string; description?: string } | null>(null);

  const showToast = (title: string, description?: string) => {
    setToast({ title, description });
    setTimeout(() => {
      setToast(null);
    }, 3800);
  };

  // Modal for viewing student marks from bulk list
  const [modalStudent, setModalStudent] = useState<{
    rollNo: string;
    semId: string;
    session: string;
  } | null>(null);

  // Synchronize browser address bar with current student & session without reload
  const updateSingleUrl = (targetRoll: string, targetSession?: string) => {
    if (!targetRoll || targetRoll.length !== 10) return;
    const p = new URLSearchParams();
    p.set('regd', targetRoll);
    if (targetSession && targetSession !== 'default_option') {
      p.set('session', targetSession);
    }
    const newPath = `${window.location.pathname}?${p.toString()}`;
    window.history.replaceState(null, '', newPath);
  };

  const handleShareSingleResult = async () => {
    const clean = rollNo.trim().replace(/\D/g, '');
    if (!clean) {
      showToast('Enter Registration Number', 'Please enter a valid 10-digit registration number first.');
      return;
    }
    const p = new URLSearchParams();
    p.set('regd', clean);
    const sess = selectedSessionName || session;
    if (sess && sess !== 'default_option') {
      p.set('session', sess);
    }
    const shareUrl = `${window.location.origin}${window.location.pathname}?${p.toString()}`;
    const studentTitle = studentDetails?.studentName
      ? `BPUT Result: ${studentDetails.studentName} (${clean})`
      : `BPUT Result: ${clean}`;

    if (navigator.share && window.isSecureContext) {
      try {
        await navigator.share({
          title: studentTitle,
          text: `Check provisional BPUT examination result for ${clean}: ${shareUrl}`,
          url: shareUrl,
        });
        return;
      } catch (err: any) {
        if (err.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Unique Result Link Copied!', 'Anyone opening this link will directly view this student result.');
    } catch {
      showToast('Result URL Ready', shareUrl);
    }
  };

  const handleCustomShare = async (shareUrl: string, title: string) => {
    if (navigator.share && window.isSecureContext) {
      try {
        await navigator.share({
          title,
          text: `Check BPUT examination results: ${shareUrl}`,
          url: shareUrl,
        });
        return;
      } catch (err: any) {
        if (err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Unique Batch Link Copied!', 'Anyone opening this link will directly evaluate this batch.');
    } catch {
      showToast('Batch URL Ready', shareUrl);
    }
  };

  const handleTopShareClick = () => {
    if (activeMode === 'single' && rollNo && rollNo.length === 10) {
      handleShareSingleResult();
    } else {
      const shareUrl = window.location.href;
      handleCustomShare(shareUrl, 'BPUT Examination Results Portal');
    }
  };

  const handleReset = () => {
    setSession('Even-(2025-26)');
    setRollNo('');
    setResultsList([]);
    setAllSessionsList([]);
    setSelectedSemId('');
    setSelectedSessionName('');
    setSelectedSemName('');
    setStudentDetails(null);
    setMarksData(null);
    setCacheInfo(null);
    setErrorMessage(null);
    window.history.replaceState(null, '', window.location.pathname);
  };

  // Synchronize browser address bar in Compare mode
  const updateCompareUrl = (compareRolls: string[], targetSession?: string) => {
    const p = new URLSearchParams();
    p.set('mode', 'compare');
    const cleanRolls = compareRolls
      .map((r) => r.trim().replace(/\D/g, ''))
      .filter((r) => r.length === 10)
      .slice(0, 8);
    if (cleanRolls.length > 0) {
      p.set('rolls', cleanRolls.join(','));
    }
    if (targetSession && targetSession !== 'default_option') {
      p.set('session', targetSession);
    }
    window.history.replaceState(null, '', `?${p.toString()}`);
  };

  // Dynamic SEO metadata & canonical URL synchronization
  useEffect(() => {
    const baseCanonical = `${window.location.origin}${window.location.pathname}`;
    const absoluteOgImage = `${window.location.origin}/og-image.jpg`;

    const setMeta = (selector: string, attr: 'name' | 'property', key: string, content: string) => {
      let el = document.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = baseCanonical;

    setMeta('meta[property="og:url"]', 'property', 'og:url', baseCanonical);
    setMeta('meta[property="og:image"]', 'property', 'og:image', absoluteOgImage);
    setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', absoluteOgImage);

    let pageTitle = 'BPUT Results Portal – Live Grade Sheet & PDF Marksheet';
    let pageDesc =
      'Check BPUT examination results fast with SGPA trends, backlog history, friend comparisons, PNG result cards, and PDF marksheet downloads.';

    if (activeMode === 'bulk') {
      pageTitle = 'Bulk Class Results – BPUT Results Portal';
      pageDesc =
        'Evaluate entire BPUT batches by registration range or roll list with subject-wise pass rates, backlog summaries, and PDF report exports.';
    } else if (activeMode === 'compare') {
      pageTitle = 'Compare Friends Results – BPUT Results Portal';
      pageDesc =
        'Compare up to 8 BPUT students side-by-side in a synchronized subject grade matrix and SGPA leaderboard across published sessions.';
    } else if (studentDetails?.studentName) {
      pageTitle = `${studentDetails.studentName} – BPUT Results Portal`;
    }

    document.title = pageTitle;
    setMeta('meta[name="description"]', 'name', 'description', pageDesc);
    setMeta('meta[property="og:title"]', 'property', 'og:title', pageTitle);
    setMeta('meta[property="og:description"]', 'property', 'og:description', pageDesc);
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', pageTitle);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', pageDesc);
  }, [activeMode, studentDetails?.studentName]);

  // URL Parameter Hydration on App Mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const regd = params.get('regd') || params.get('roll');
    const mode = params.get('mode');
    const sess = params.get('session');
    const start = params.get('start');
    const end = params.get('end');
    const rolls = params.get('rolls');
    const r1 = (params.get('r1') || '').trim().replace(/\D/g, '').slice(0, 10);
    const r2 = (params.get('r2') || '').trim().replace(/\D/g, '').slice(0, 10);

    const parsedCompareRolls =
      mode === 'compare' && rolls
        ? rolls
            .split(',')
            .map((r) => r.trim().replace(/\D/g, '').slice(0, 10))
            .filter((r) => r.length === 10)
            .slice(0, 8)
        : r1 && r2
        ? [r1, r2]
        : [];

    if (mode === 'compare' || parsedCompareRolls.length >= 2) {
      setActiveMode('compare');
      if (sess && sess !== 'default_option') {
        setSession(sess);
      }
      setCompareParams({
        rolls: parsedCompareRolls,
        session: sess || '',
        autoStart: parsedCompareRolls.length >= 2,
      });
    } else if (mode === 'bulk' || start || end || rolls) {
      setActiveMode('bulk');
      if (sess && sess !== 'default_option') {
        setSession(sess);
      }
      setBulkParams({
        start: start || '',
        end: end || '',
        rolls: rolls || '',
        session: sess || '',
        autoStart: Boolean((start && end) || rolls),
      });
    } else if (regd) {
      const clean = regd.trim().replace(/\D/g, '').slice(0, 10);
      if (clean.length === 10) {
        setActiveMode('single');
        setRollNo(clean);
        const searchSession = sess && sess !== 'default_option' ? sess : 'Even-(2025-26)';
        setSession(searchSession);
        executeSearch(clean, searchSession);
      }
    }
  }, []);

  // Default Search: Automatically queries all published academic sessions for this student
  const handleSearch = async (e?: React.FormEvent, customRoll?: string) => {
    if (e) e.preventDefault();
    executeSearch(customRoll);
  };

  const executeSearch = async (
    targetRoll?: string,
    targetSession?: string,
    bypassCache = false
  ) => {
    setErrorMessage(null);

    const clean = (targetRoll !== undefined ? targetRoll : rollNo).trim().replace(/\D/g, '');
    if (!clean || clean.length !== 10) {
      setErrorMessage('Please enter a valid 10-digit Registration Number.');
      return;
    }

    if (targetRoll) setRollNo(clean);
    const activeQuerySession = targetSession !== undefined ? targetSession : session;
    if (targetSession) setSession(activeQuerySession);

    updateSingleUrl(clean, activeQuerySession);

    const applyPublishedSessions = (
      published: Array<{ session: string; items: BputResultListItem[]; marks?: BputMarksData }>,
      details: BputStudentDetails | null,
      preferredSess?: string
    ) => {
      if (details) setStudentDetails(details);
      setAllSessionsList(published);

      const combinedResults: BputResultListItem[] = [];
      published.forEach((publishedSession) => {
        publishedSession.items.forEach((item) => {
          combinedResults.push({
            ...item,
            examSession: publishedSession.session,
          });
        });
      });
      setResultsList(combinedResults);

      let targetSessionItem: { session: string; item: BputResultListItem; marks?: BputMarksData } | null = null;
      const matchKey = preferredSess && preferredSess !== 'default_option' ? preferredSess : undefined;
      if (matchKey) {
        const matchSession = published.find((s) => s.session === matchKey);
        if (matchSession && matchSession.items.length > 0) {
          targetSessionItem = {
            session: matchSession.session,
            item: matchSession.items[0],
            marks: matchSession.marks,
          };
        }
      }

      if (!targetSessionItem) {
        const latest = published[0];
        targetSessionItem = {
          session: latest.session,
          item: latest.items[0],
          marks: latest.marks,
        };
        if (latest.session) setSession(latest.session);
      }

      setSelectedSemId(targetSessionItem.item.semId);
      setSelectedSessionName(targetSessionItem.session);
      setSelectedSemName(targetSessionItem.item.semester || `Sem ${targetSessionItem.item.semId}`);
      return targetSessionItem;
    };

    // Instant reopen from localStorage cache when available
    if (!bypassCache) {
      const cached = getCachedStudentSessions(clean);
      if (cached && cached.allPublished.length > 0) {
        const picked = applyPublishedSessions(
          cached.allPublished,
          cached.studentDetails,
          activeQuerySession
        );
        setCacheInfo({ cachedAt: cached.cachedAt, fromCache: true });
        if (picked.marks) {
          setMarksData(picked.marks);
        } else {
          await loadSemesterDetails(
            clean,
            picked.item.semId,
            picked.session,
            picked.item.semester
          );
        }
        return;
      }
    }

    setIsLoading(true);
    setResultsList([]);
    setStudentDetails(null);
    setMarksData(null);
    setAllSessionsList([]);
    setCacheInfo(null);

    try {
      const preferred = activeQuerySession && activeQuerySession !== 'default_option' ? activeQuerySession : undefined;
      let res;
      try {
        res = await getStudentAllSessions(clean, preferred);
      } catch (scanErr) {
        console.warn('Multi-session scan encountered error, falling back to direct session query:', scanErr);
        res = null;
      }

      if (res && res.studentDetails) {
        setStudentDetails(res.studentDetails);
      }

      if (res && res.allPublished && res.allPublished.length > 0) {
        const saved = saveCachedStudentSessions(
          clean,
          res.studentDetails || null,
          res.allPublished
        );
        if (saved) {
          setCacheInfo({ cachedAt: saved.cachedAt, fromCache: false });
        }

        const targetSessionItem = applyPublishedSessions(
          res.allPublished,
          res.studentDetails || null,
          activeQuerySession
        );

        if (targetSessionItem.marks) {
          setMarksData(targetSessionItem.marks);
        } else {
          await loadSemesterDetails(
            clean,
            targetSessionItem.item.semId,
            targetSessionItem.session,
            targetSessionItem.item.semester
          );
        }
      } else {
        const fallbackSession = session && session !== 'default_option' ? session : 'Odd-(2026-27)';
        const candidateSessions = Array.from(
          new Set([
            fallbackSession,
            ...(res?.liveActiveSessions || []),
            'Odd-(2026-27)',
            'Even-(2025-26)',
            'Odd-(2025-26)',
          ])
        );

        const [response, detailsRes] = await Promise.allSettled([
          getStudentResultsList(clean, candidateSessions[0]),
          getStudentDetails(clean),
        ]);

        if (detailsRes.status === 'fulfilled' && detailsRes.value?.data) {
          setStudentDetails(detailsRes.value.data);
        }

        if (response.status === 'fulfilled' && response.value.data && response.value.data.length > 0) {
          const list = response.value.data;
          setResultsList(list);
          setSession(candidateSessions[0]);
          const first = list[0];
          await loadSemesterDetails(
            first.rollNo || clean,
            first.semId,
            first.examSession || candidateSessions[0],
            first.semester
          );
          return;
        }

        for (const backupSession of candidateSessions.slice(1)) {
          try {
            const backupResp = await getStudentResultsList(clean, backupSession);
            if (backupResp.data && backupResp.data.length > 0) {
              setResultsList(backupResp.data);
              setSession(backupSession);
              const first = backupResp.data[0];
              await loadSemesterDetails(
                first.rollNo || clean,
                first.semId,
                backupSession,
                first.semester
              );
              return;
            }
          } catch {}
        }

        const activeHint =
          res?.liveActiveSessions && res.liveActiveSessions.length > 0
            ? ` (Currently active on BPUT: ${res.liveActiveSessions.join(', ')})`
            : '';
        setErrorMessage(
          `BPUT official portal (results.bput.ac.in) currently has no published result record for Registration No. ${clean}${activeHint}. Please verify the 10-digit registration number or check again once your batch result is published.`
        );
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to retrieve examination results from BPUT gateway.');
    } finally {
      setIsLoading(false);
    }
  };

  const loadSemesterDetails = async (
    targetRoll: string,
    semId: string,
    examSessionName: string,
    semName?: string
  ) => {
    setSelectedSemId(semId);
    setSelectedSessionName(examSessionName);
    setSelectedSemName(semName || semId);
    setIsFetchingSem(true);
    setErrorMessage(null);

    try {
      const [detailsRes, marksRes] = await Promise.all([
        getStudentDetails(targetRoll),
        getStudentMarksAndGrades(targetRoll, semId, examSessionName),
      ]);

      if (detailsRes.data) {
        setStudentDetails(detailsRes.data);
      }

      if (marksRes.data) {
        setMarksData(marksRes.data);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Error fetching semester marks and student details.');
    } finally {
      setIsFetchingSem(false);
    }
  };

  const handlePrint = () => {
    if (marksData) {
      generateStudentMarksheetPdf(
        studentDetails,
        marksData,
        selectedSessionName || session,
        selectedSemName || selectedSemId
      );
    }
    try {
      window.print();
    } catch {}
  };

  const examTitle = selectedSemName
    ? `${selectedSemName} Semester, ${selectedSessionName} Examination Result Summary`
    : 'Semester Examination Result Summary';

  return (
    <div className="min-h-screen flex flex-col font-sans text-slate-900 antialiased selection:bg-emerald-100 selection:text-emerald-900 bg-[#FAFBFD]">
      {/* Top Scrolling Marquee Announcement Banner */}
      <MarqueeBanner
        onShareClick={handleTopShareClick}
      />

      {/* Official Print Header */}
      <div className="hidden print-only text-center border-b-2 border-slate-800 pb-4 mb-4">
        <div className="flex items-center justify-center gap-2 mb-1">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-slate-300 flex items-center justify-center text-emerald-800">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14zm-4 6v-7.5"
              />
            </svg>
          </div>
          <span className="text-xs font-bold uppercase tracking-widest text-slate-600">
            Educational Grade Statement
          </span>
        </div>
        <h1 className="text-lg font-black uppercase tracking-wider text-slate-900">
          BIJU PATNAIK UNIVERSITY OF TECHNOLOGY, ROURKELA, ODISHA
        </h1>
        <h2 className="text-xs font-bold uppercase text-slate-700 tracking-wide mt-0.5">
          PROVISIONAL STATEMENT OF GRADES • {selectedSessionName || session}
        </h2>
        <div className="flex justify-between items-center text-[10px] text-slate-600 font-mono mt-2 border-t border-slate-300 pt-1">
          <span>Official Portal: results.bput.ac.in</span>
          <span>
            Printed on:{' '}
            {new Date().toLocaleDateString('en-GB', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })}
          </span>
          <span>Status: Provisional Record</span>
        </div>
      </div>

      {/* Main Content Container */}
      <main
        className="grow w-full max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 pt-6 pb-14 space-y-6"
        data-purpose="main-result-container"
      >
        {/* Unified Outer Gateway Container */}
        <section
          className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.06)] p-4 sm:p-7 lg:p-9 space-y-6 animate-fade-slide-up"
          aria-label="BPUT Examination Results Gateway"
        >
          {/* Clean Editorial Hero Header */}
          <header className="pt-1 pb-2 flex flex-col items-center justify-center text-center gap-3 no-print">
            <div className="p-2.5 bg-[#FAFBFD] border border-slate-200/80 rounded-2xl shadow-xs transition-transform duration-300 hover:-translate-y-0.5">
              <img
                src="/bput_logo.png"
                alt="BPUT Official University Logo"
                className="w-12 h-12 sm:w-16 sm:h-16 object-contain"
              />
            </div>

            <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.1em] text-[#009A65]">
              BPUT Student Examination Gateway · Provisional Records
            </p>

            <h1 className="font-cabinet font-extrabold text-2xl sm:text-4xl lg:text-5xl text-slate-900 tracking-tight leading-[1.1] max-w-3xl [text-wrap:balance]">
              Check BPUT Examination{' '}
              <span className="text-[#00B074]">Results &amp; Marksheets</span>
            </h1>

            <p className="text-xs sm:text-base text-slate-500 max-w-xl leading-relaxed font-medium">
              Instant semester grades, friend comparisons, PNG cards, and PDF marksheets.
            </p>
          </header>

          {/* Result Mode Tab Switcher */}
          <ResultModeTabs
            activeMode={activeMode}
            onModeChange={(mode) => {
              setActiveMode(mode);
              if (mode === 'single') {
                if (rollNo && rollNo.length === 10) {
                  updateSingleUrl(rollNo, selectedSessionName || session);
                } else {
                  window.history.replaceState(null, '', window.location.pathname);
                }
              } else if (mode === 'bulk') {
                const p = new URLSearchParams();
                p.set('mode', 'bulk');
                if (session && session !== 'default_option') {
                  p.set('session', session);
                }
                window.history.replaceState(null, '', `?${p.toString()}`);
              } else {
                const initList =
                  compareParams.rolls.length > 0
                    ? compareParams.rolls
                    : rollNo && rollNo.length === 10
                    ? [rollNo]
                    : [];
                updateCompareUrl(initList, session);
              }
            }}
          />

          {/* Error / Alert banner */}
          {errorMessage && (
            <div className="bg-rose-50 border border-rose-200/90 text-rose-950 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5 shadow-2xs no-print animate-fade-slide-up">
              <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div className="flex-1 text-sm min-w-0">
                <h4 className="font-cabinet font-bold text-base text-rose-950 mb-0.5">
                  Result Query Notice
                </h4>
                <p className="leading-relaxed text-rose-800 text-xs sm:text-sm">
                  {errorMessage}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage(null);
                    if (activeMode === 'single' && rollNo) {
                      handleSearch();
                    }
                  }}
                  className="bg-[#00B074] hover:bg-[#009A65] text-white rounded-xl text-xs font-semibold px-3.5 py-2 cursor-pointer transition-colors shadow-xs whitespace-nowrap"
                >
                  Retry
                </button>
                <button
                  type="button"
                  onClick={() => setErrorMessage(null)}
                  aria-label="Close notice"
                  className="bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 rounded-xl p-2 cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Animated Mode Panel */}
          <div key={activeMode} className="animate-tab-enter">
            {activeMode === 'single' && (
              <SearchForm
                session={session}
                setSession={setSession}
                rollNo={rollNo}
                setRollNo={setRollNo}
                onSearch={handleSearch}
                onReset={handleReset}
                isLoading={isLoading}
              />
            )}

            {activeMode === 'bulk' && (
              <BulkResultChecker
                session={session}
                setSession={setSession}
                initialStart={bulkParams.start}
                initialEnd={bulkParams.end}
                initialRolls={bulkParams.rolls}
                initialSession={bulkParams.session}
                autoStart={bulkParams.autoStart}
                onShareBulk={handleCustomShare}
                onViewStudentMarks={(roll, semId, sess) => {
                  setModalStudent({ rollNo: roll, semId, session: sess });
                }}
              />
            )}

            {activeMode === 'compare' && (
              <StudentCompareView
                defaultSession={session}
                prefillRollA={rollNo}
                initialRolls={compareParams.rolls}
                initialSession={compareParams.session}
                autoStart={compareParams.autoStart}
                onShareCompare={handleCustomShare}
                onSyncUrl={(syncedRolls, sess) => {
                  setCompareParams({
                    rolls: syncedRolls,
                    session: sess || session,
                    autoStart: false,
                  });
                  updateCompareUrl(syncedRolls, sess || session);
                }}
              />
            )}
          </div>
        </section>

        {/* Single Student Result Output (Below Gateway Container) */}
        {activeMode === 'single' && (
          <>
            {/* Multi-Session Found Summary Banner */}
            {allSessionsList.length > 0 && (
              <section className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.06)] p-5 sm:p-6 no-print animate-fade-slide-up">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-200/70">
                  <div>
                    <h3 className="text-base sm:text-lg font-cabinet font-extrabold text-slate-900">
                      Published Academic Sessions ({allSessionsList.length} Found)
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      Select any academic session below to view that semester&apos;s provisional marksheet
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
                    <span className="text-xs font-mono tabular-nums text-slate-600">
                      Reg No: <strong className="text-slate-900">{rollNo}</strong>
                    </span>
                    {cacheInfo && (
                      <span className="text-[11px] font-medium text-slate-500">
                        · {cacheInfo.fromCache ? `Cached ${formatCacheAge(cacheInfo.cachedAt)}` : 'Updated just now'}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => executeSearch(rollNo, selectedSessionName || session, true)}
                      disabled={isLoading}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-xl border border-slate-200 bg-white hover:bg-[#EBF7F0] hover:border-emerald-300 text-xs font-semibold text-slate-700 hover:text-[#009A65] transition-colors cursor-pointer disabled:opacity-50"
                      title="Refresh live data from BPUT servers"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                      <span>Refresh</span>
                    </button>
                  </div>
                </div>

                {/* Session selector tabs */}
                <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                  {allSessionsList.map((pub, sIdx) => {
                    const isSelected = selectedSessionName === pub.session;
                    const semName = pub.items[0]?.semester || `Sem ${pub.items[0]?.semId}`;
                    const rawSgpa = pub.marks?.sgpadetails?.sgpa;
                    const sgpa =
                      rawSgpa !== undefined && rawSgpa !== null && rawSgpa !== ''
                        ? typeof rawSgpa === 'number'
                          ? rawSgpa.toFixed(2)
                          : String(rawSgpa)
                        : null;
                    const failCount =
                      pub.marks?.grades?.filter((g) => {
                        const c = classifyBacklogGrade(g.grade, g.subjectTP);
                        return c.isBacklog;
                      }).length || 0;

                    return (
                      <button
                        key={`${pub.session}-${sIdx}`}
                        type="button"
                        onClick={async () => {
                          setSelectedSessionName(pub.session);
                          updateSingleUrl(rollNo, pub.session);
                          if (pub.items[0]) {
                            const firstItem = pub.items[0];
                            setSelectedSemId(firstItem.semId);
                            setSelectedSemName(firstItem.semester || `Sem ${firstItem.semId}`);
                            if (pub.marks) {
                              setMarksData(pub.marks);
                            } else {
                              await loadSemesterDetails(
                                rollNo,
                                firstItem.semId,
                                pub.session,
                                firstItem.semester
                              );
                            }
                          }
                        }}
                        className={`shrink-0 px-4 py-3 rounded-2xl border text-xs text-left transition-all cursor-pointer active:scale-[0.98] ${
                          isSelected
                            ? 'bg-[#00B074] text-white border-[#00B074] shadow-sm shadow-[#00B074]/25'
                            : 'bg-slate-50/70 hover:bg-[#EBF7F0]/60 text-slate-900 border-slate-200/80 hover:border-emerald-200'
                        }`}
                      >
                        <div className="font-semibold flex items-center justify-between gap-3">
                          <span>{pub.session}</span>
                          {sgpa && (
                            <span
                              className={`text-[11px] font-mono tabular-nums px-2 py-0.5 rounded-lg font-semibold ${
                                isSelected
                                  ? 'bg-white/20 text-white'
                                  : 'bg-white text-slate-800 border border-slate-200/80'
                              }`}
                            >
                              {sgpa} SGPA
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1.5 text-[11px]">
                          <span className={isSelected ? 'text-emerald-50' : 'text-slate-500'}>
                            {semName}
                          </span>
                          <span aria-hidden="true" className={isSelected ? 'text-emerald-200' : 'text-slate-300'}>
                            ·
                          </span>
                          {failCount > 0 ? (
                            <span
                              className={`font-semibold ${
                                isSelected ? 'text-rose-100' : 'text-rose-600'
                              }`}
                            >
                              {failCount} Backlog
                            </span>
                          ) : (
                            <span
                              className={`font-semibold ${
                                isSelected ? 'text-white' : 'text-emerald-700'
                              }`}
                            >
                              All Clear
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* SGPA Trend Chart & Consolidated Backlog History */}
            {allSessionsList.length > 0 && (
              <AcademicInsightsPanel
                allSessionsList={allSessionsList}
                activeSession={selectedSessionName}
                onSelectSession={async (sess) => {
                  const target = allSessionsList.find((p) => p.session === sess);
                  if (!target) return;
                  setSelectedSessionName(target.session);
                  updateSingleUrl(rollNo, target.session);
                  if (target.items[0]) {
                    const firstItem = target.items[0];
                    setSelectedSemId(firstItem.semId);
                    setSelectedSemName(firstItem.semester || `Sem ${firstItem.semId}`);
                    if (target.marks) {
                      setMarksData(target.marks);
                    } else {
                      await loadSemesterDetails(
                        rollNo,
                        firstItem.semId,
                        target.session,
                        firstItem.semester
                      );
                    }
                  }
                }}
              />
            )}

            {/* Loading Spinner for Semester Switch */}
            {isFetchingSem && (
              <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-8 text-center no-print animate-fade-slide-up">
                <div className="inline-block w-8 h-8 border-2 border-slate-200 border-t-[#00B074] rounded-full animate-spin mb-3" />
                <p className="text-sm font-semibold text-slate-900">
                  Retrieving semester marks &amp; grades from BPUT servers...
                </p>
                <p className="text-xs text-slate-500 mt-1">Connecting to results.bput.ac.in</p>
              </div>
            )}

            {/* Published Results List */}
            {resultsList.length > 0 && allSessionsList.length === 0 && (
              <div className="animate-fade-slide-up">
                <ResultListTable
                  resultsList={resultsList}
                  onSelectSem={(roll, semId, sess) => {
                    const item = resultsList.find((r) => r.semId === semId);
                    loadSemesterDetails(roll, semId, sess, item?.semester);
                  }}
                  selectedSemId={selectedSemId}
                  isFetchingDetails={isFetchingSem}
                />
              </div>
            )}

            {/* Student Details Card */}
            {studentDetails && (
              <div className="animate-fade-slide-up">
                <StudentDetailsCard
                  student={studentDetails}
                  semesterName={selectedSemName}
                  examSession={selectedSessionName}
                />
              </div>
            )}

            {/* Marks & Grades Table with Summary Metrics & Action Bar */}
            {marksData && (
              <div className="animate-fade-slide-up">
                <MarksTable
                  marksData={marksData}
                  examTitle={examTitle}
                  student={studentDetails}
                  examSession={selectedSessionName || session}
                  semesterName={selectedSemName || selectedSemId}
                  onPrint={handlePrint}
                  onShare={handleShareSingleResult}
                />
              </div>
            )}
          </>
        )}

        {/* Academic Features Grid */}
        <AcademicFeaturesGrid
          onOpenShare={handleTopShareClick}
        />

        {/* Legal Disclaimer Box */}
        <OfficialDisclaimer />
      </main>

      {/* Student Marks Modal for Bulk Table */}
      {modalStudent && (
        <StudentMarksModal
          rollNo={modalStudent.rollNo}
          semId={modalStudent.semId}
          session={modalStudent.session}
          onClose={() => setModalStudent(null)}
        />
      )}

      {/* Global Toast Notification */}
      {toast && (
        <div
          className="fixed bottom-5 right-5 z-50 bg-white text-slate-900 px-4 py-3.5 rounded-2xl flex items-center gap-3 border border-slate-200 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.16)] max-w-sm sm:max-w-md animate-fade-slide-up no-print"
          role="status"
          aria-live="polite"
        >
          <div className="w-8 h-8 rounded-xl bg-[#EBF7F0] text-[#009A65] border border-emerald-200/80 flex items-center justify-center shrink-0">
            <Check className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div className="flex-1 text-xs min-w-0">
            <p className="font-semibold text-slate-900 text-xs">{toast.title}</p>
            {toast.description && (
              <p className="text-slate-500 text-[11px] mt-0.5 leading-snug line-clamp-2">
                {toast.description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg p-1.5 cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
