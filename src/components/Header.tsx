import React, { useEffect, useState } from 'react';
import { checkServerHealth } from '../services/bputApi';

export const Header: React.FC = () => {
  const [health, setHealth] = useState<{ status: string; latencyMs: number }>({
    status: 'checking',
    latencyMs: 0,
  });

  useEffect(() => {
    let isMounted = true;
    const fetchHealth = async () => {
      try {
        const res = await checkServerHealth();
        if (isMounted) {
          setHealth({ status: res.status, latencyMs: res.latencyMs });
        }
      } catch {
        if (isMounted) {
          setHealth({ status: 'offline', latencyMs: 0 });
        }
      }
    };

    fetchHealth();
    const interval = setInterval(fetchHealth, 60000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const isOnline = health.status === 'online' || health.status === 'degraded' || health.status === 'checking';

  return (
    <header className="w-full bg-white/95 backdrop-blur-sm border-b border-slate-200/80 no-print sticky top-0 z-40 select-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex items-center justify-between gap-3 sm:gap-4">
          {/* Brand Left Section */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FAFBFD] border border-slate-200/80 flex items-center justify-center p-1.5 shrink-0">
              <img
                src="/bput_logo.png"
                alt="BPUT Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm sm:text-base font-cabinet font-extrabold text-slate-900 tracking-tight truncate">
                  BPUT Results Portal
                </span>
                <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-lg text-[10px] font-semibold uppercase bg-[#EBF7F0] text-[#009A65]">
                  Gateway Sync
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 font-medium truncate mt-0.5">
                Biju Patnaik University of Technology · Grade Cards &amp; Class Evaluator
              </p>
            </div>
          </div>

          {/* Status Right */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold ${
                isOnline
                  ? 'bg-[#FAFBFD] border-slate-200/80 text-slate-700'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
              title={
                health.latencyMs > 0
                  ? `BPUT Live Server Latency: ${health.latencyMs}ms`
                  : 'Connecting to results.bput.ac.in'
              }
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  health.status === 'online'
                    ? 'bg-[#00B074]'
                    : health.status === 'degraded'
                    ? 'bg-amber-400'
                    : health.status === 'checking'
                    ? 'bg-slate-400'
                    : 'bg-rose-600'
                }`}
              />
              <span className="uppercase tracking-wider text-[11px]">
                {health.status === 'online'
                  ? 'Live'
                  : health.status === 'degraded'
                  ? 'Degraded'
                  : health.status === 'checking'
                  ? 'Connecting'
                  : 'Offline'}
              </span>
              {health.latencyMs > 0 && (
                <span className="hidden md:inline font-mono tabular-nums font-semibold text-[11px] text-[#009A65]">
                  {health.latencyMs}ms
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
