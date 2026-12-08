import React, { useState, useEffect } from 'react';
import {
  X,
  Download,
  Share2,
  Copy,
  Check,
  Shield,
  EyeOff,
  Loader2,
  Image as ImageIcon,
} from 'lucide-react';
import { BputMarksData, BputStudentDetails } from '../types/bput';
import {
  generateResultCardDataUrl,
  generateResultCardBlob,
  downloadResultCardPng,
} from '../services/resultCardImage';

interface ShareResultCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  student?: BputStudentDetails | null;
  marksData: BputMarksData;
  examSession?: string;
  semesterName?: string;
  sgpaOverride?: number;
}

export const ShareResultCardModal: React.FC<ShareResultCardModalProps> = ({
  isOpen,
  onClose,
  student,
  marksData,
  examSession,
  semesterName,
  sgpaOverride,
}) => {
  const [hideRollNo, setHideRollNo] = useState<boolean>(false);
  const [hideSubjectMarks, setHideSubjectMarks] = useState<boolean>(false);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [isRendering, setIsRendering] = useState<boolean>(false);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setIsRendering(true);

    generateResultCardDataUrl({
      student,
      marksData,
      examSession,
      semesterName,
      sgpaOverride,
      hideRollNo,
      hideSubjectMarks,
    })
      .then((url) => {
        if (!cancelled) {
          setPreviewUrl(url);
          setIsRendering(false);
        }
      })
      .catch((err) => {
        console.error('Failed to render result card preview:', err);
        if (!cancelled) setIsRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, student, marksData, examSession, semesterName, sgpaOverride, hideRollNo, hideSubjectMarks]);

  if (!isOpen) return null;

  const setTempFeedback = (msg: string) => {
    setActionFeedback(msg);
    setTimeout(() => setActionFeedback(null), 3200);
  };

  const handleDownload = async () => {
    try {
      const filename = await downloadResultCardPng({
        student,
        marksData,
        examSession,
        semesterName,
        sgpaOverride,
        hideRollNo,
        hideSubjectMarks,
      });
      setTempFeedback(`Saved ${filename}`);
    } catch {
      setTempFeedback('Unable to download PNG card.');
    }
  };

  const handleCopyImage = async () => {
    try {
      const blob = await generateResultCardBlob({
        student,
        marksData,
        examSession,
        semesterName,
        sgpaOverride,
        hideRollNo,
        hideSubjectMarks,
      });
      if (navigator.clipboard && 'ClipboardItem' in window) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setTempFeedback('Image copied! Paste directly into WhatsApp.');
      } else {
        await handleDownload();
      }
    } catch {
      await handleDownload();
    }
  };

  const handleNativeShare = async () => {
    try {
      const blob = await generateResultCardBlob({
        student,
        marksData,
        examSession,
        semesterName,
        sgpaOverride,
        hideRollNo,
        hideSubjectMarks,
      });
      const file = new File([blob], 'BPUT_Result_Card.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'My BPUT Result Card',
          text: 'Sharing my BPUT semester examination result summary.',
          files: [file],
        });
        return;
      }
      await handleDownload();
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        await handleDownload();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/50 backdrop-blur-sm select-none no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Shareable Result Card Image Generator"
      onClick={onClose}
    >
      <div
        className="bg-[#FAFBFD] border border-slate-200/80 shadow-[0_24px_70px_-15px_rgba(0,0,0,0.2)] rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-white border-b border-slate-100 px-5 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#EBF7F0] border border-[#00B074]/15 flex items-center justify-center shrink-0 text-[#009A65]">
              <ImageIcon className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-cabinet font-extrabold text-slate-900 leading-tight truncate">
                Shareable Result Card (PNG)
              </h3>
              <p className="text-xs font-medium text-slate-500 truncate">
                Clean formatted snapshot for Parents, WhatsApp &amp; Stories
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close result card modal"
            className="w-9 h-9 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Live Card Preview */}
          <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-3 flex flex-col items-center justify-center min-h-[260px] shadow-xs">
            {isRendering || !previewUrl ? (
              <div className="py-12 flex flex-col items-center gap-2 text-xs font-medium text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin text-[#00B074]" />
                <span>Rendering high-resolution PNG card...</span>
              </div>
            ) : (
              <img
                src={previewUrl}
                alt="Formatted BPUT Result Card preview"
                className="w-full h-auto rounded-xl border border-slate-100 object-contain max-h-[58vh]"
              />
            )}
          </div>

          {/* Right: Privacy Toggles & Export Actions */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
              <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
                <Shield className="w-4 h-4 text-[#009A65]" />
                <h4 className="text-sm font-cabinet font-extrabold text-slate-900">
                  Privacy Controls
                </h4>
              </div>

              {/* Toggle 1: Hide Roll Number */}
              <label className="flex items-start justify-between gap-3 cursor-pointer">
                <div className="text-xs">
                  <span className="font-bold text-slate-900 block">Hide Registration Number</span>
                  <span className="text-slate-500 font-medium block mt-0.5">
                    Masks your 10-digit roll number on the card
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={hideRollNo}
                  onChange={(e) => setHideRollNo(e.target.checked)}
                  className="w-5 h-5 accent-[#00B074] rounded cursor-pointer mt-0.5 shrink-0"
                />
              </label>

              {/* Toggle 2: Hide Individual Subject Marks */}
              <label className="flex items-start justify-between gap-3 cursor-pointer pt-3 border-t border-slate-100">
                <div className="text-xs">
                  <span className="font-bold text-slate-900 flex items-center gap-1.5">
                    <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                    <span>Hide Subject Marks</span>
                  </span>
                  <span className="text-slate-500 font-medium block mt-0.5">
                    Compact card with SGPA, credits &amp; pass status only
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={hideSubjectMarks}
                  onChange={(e) => setHideSubjectMarks(e.target.checked)}
                  className="w-5 h-5 accent-[#00B074] rounded cursor-pointer mt-0.5 shrink-0"
                />
              </label>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleDownload}
                className="w-full h-12 bg-[#00B074] hover:bg-[#009A65] text-white font-bold text-xs sm:text-sm rounded-xl shadow-[0_4px_14px_0_rgba(0,176,116,0.28)] flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Download PNG Result Card</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="h-11 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share Image</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyImage}
                  className="h-11 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Copy className="w-4 h-4" />
                  <span>Copy Image</span>
                </button>
              </div>

              {actionFeedback && (
                <div className="p-3 bg-[#EBF7F0] border border-[#00B074]/25 rounded-xl text-xs font-semibold text-[#009A65] flex items-center gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span className="truncate">{actionFeedback}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
