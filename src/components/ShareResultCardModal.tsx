import React, { useState, useEffect } from 'react';
import {
  X,
  Download,
  Share2,
  Copy,
  Check,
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
  }, [isOpen, student, marksData, examSession, semesterName, sgpaOverride]);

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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/55 backdrop-blur-sm select-none no-print animate-fade-slide-up"
      role="dialog"
      aria-modal="true"
      aria-label="Shareable Result Card Image"
      onClick={onClose}
    >
      <div
        className="bg-[#FAFBFD] border border-slate-200/80 shadow-[0_24px_70px_-15px_rgba(0,0,0,0.22)] rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden"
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
                High-resolution card ready for WhatsApp &amp; parents
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close result card modal"
            className="w-10 h-10 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Card Preview */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col items-center justify-center">
          <div className="w-full bg-white border border-slate-200/80 rounded-2xl p-2.5 sm:p-3 flex flex-col items-center justify-center min-h-[240px] shadow-xs">
            {isRendering || !previewUrl ? (
              <div className="py-14 flex flex-col items-center gap-2.5 text-xs font-medium text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin text-[#00B074]" />
                <span>Rendering high-resolution PNG card...</span>
              </div>
            ) : (
              <img
                src={previewUrl}
                alt="Formatted BPUT Result Card preview"
                className="w-full h-auto rounded-xl object-contain max-h-[60vh]"
              />
            )}
          </div>

          {actionFeedback && (
            <div className="mt-3 w-full p-3 bg-[#EBF7F0] border border-[#00B074]/25 rounded-xl text-xs font-semibold text-[#009A65] flex items-center gap-2 animate-fade-slide-up">
              <Check className="w-4 h-4 shrink-0" />
              <span className="truncate">{actionFeedback}</span>
            </div>
          )}
        </div>

        {/* Action Footer */}
        <div className="bg-white border-t border-slate-100 p-4 sm:p-5 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownload}
            className="col-span-2 sm:flex-1 h-11 min-h-[44px] bg-[#00B074] hover:bg-[#009A65] text-white font-bold text-xs sm:text-sm rounded-xl shadow-[0_4px_14px_0_rgba(0,176,116,0.28)] flex items-center justify-center gap-2 cursor-pointer transition-colors active:scale-[0.98]"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Download PNG Card</span>
          </button>

          <button
            type="button"
            onClick={handleNativeShare}
            className="h-11 min-h-[44px] px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors active:scale-[0.98]"
          >
            <Share2 className="w-4 h-4 shrink-0" />
            <span>Share</span>
          </button>

          <button
            type="button"
            onClick={handleCopyImage}
            className="h-11 min-h-[44px] px-4 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-bold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-colors active:scale-[0.98]"
          >
            <Copy className="w-4 h-4 shrink-0" />
            <span>Copy Image</span>
          </button>
        </div>
      </div>
    </div>
  );
};
