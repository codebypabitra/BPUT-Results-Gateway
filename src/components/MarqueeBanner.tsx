import React from 'react';
import {
  Share2,
  Bell,
  AlertCircle,
  Layers,
  ShieldCheck,
  BookOpen,
  Megaphone,
} from 'lucide-react';

interface MarqueeBannerProps {
  onShareClick?: () => void;
  onOpenGradingModal?: () => void;
}

export const MarqueeBanner: React.FC<MarqueeBannerProps> = () => {
  const marqueeItems = [
    {
      id: 'gateway',
      icon: <Bell className="w-3.5 h-3.5 text-[#00B074] shrink-0" />,
      text: 'Multi-Session Real-Time Provisional Grade Retrieval Active',
    },
    {
      id: 'share',
      icon: <Share2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />,
      text: 'Unique URL sharing available for individual students, bulk batches, and friend comparisons',
    },
    {
      id: 'scan',
      icon: <Layers className="w-3.5 h-3.5 text-teal-600 shrink-0" />,
      text: 'Automatically evaluates all published academic sessions in a single query',
    },
    {
      id: 'recheck',
      icon: <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />,
      text: 'Red asterisk (*) denotes grades updated after official recheck publications',
    },
    {
      id: 'cbcs',
      icon: <BookOpen className="w-3.5 h-3.5 text-emerald-700 shrink-0" />,
      text: 'Absolute 10-point scale: O (10), E (9), A (8), B (7), C (6), D (5), F (0 Backlog)',
    },
    {
      id: 'gateway-fast',
      icon: <ShieldCheck className="w-3.5 h-3.5 text-[#009A65] shrink-0" />,
      text: 'Direct gateway sync with PNG result card export and vector PDF marksheet download',
    },
  ];

  const renderTickerContent = (keyPrefix: string) => (
    <div key={keyPrefix} className="flex items-center space-x-8 pr-8 shrink-0">
      {marqueeItems.map((item, idx) => (
        <div
          key={`${keyPrefix}-${idx}`}
          className="inline-flex items-center gap-2 text-xs font-medium tracking-normal whitespace-nowrap text-slate-700"
        >
          <span className="shrink-0">{item.icon}</span>
          <span>{item.text}</span>
          <span className="text-slate-300 select-none ml-3" aria-hidden="true">
            ·
          </span>
        </div>
      ))}
    </div>
  );

  return (
    <aside
      className="w-full bg-white/95 backdrop-blur-sm border-b border-slate-200/80 text-slate-800 overflow-hidden select-none no-print sticky top-0 mt-0 z-40"
      aria-label="Academic Announcements and Live Gateway Updates"
      data-purpose="marquee-announcement-banner"
    >
      <div className="flex items-center h-10 sm:h-11 w-full px-3 sm:px-[5%]">
        {/* Left Announcement Label */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 pr-3 sm:pr-4 border-r border-slate-200/80 mr-2.5 sm:mr-3 z-20">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EBF7F0] border border-[#00B074]/15 text-[#009A65]">
            <Megaphone className="w-3.5 h-3.5 text-[#00B074] animate-announce-ring shrink-0" />
            <span className="text-[11px] sm:text-xs font-cabinet font-extrabold tracking-tight whitespace-nowrap">
              Latest Updates
            </span>
          </span>
        </div>

        {/* Marquee Ticker Track */}
        <div
          className="relative flex-1 overflow-hidden h-full flex items-center [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]"
          title="Live academic updates ticker"
        >
          <div className="animate-marquee py-1 cursor-default">
            {renderTickerContent('track-1')}
            {renderTickerContent('track-2')}
          </div>
        </div>
      </div>
    </aside>
  );
};
