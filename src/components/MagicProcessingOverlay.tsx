'use client';

import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';

const STEPS = [
  { agent: 'AGENT 01', label: 'Menganalisis subjek, cahaya & detail foto...' },
  { agent: 'AGENT 02', label: 'Meracik prompt visual & kombinasi skill...' },
  { agent: 'AGENT 03', label: 'Menerapkan warna, tekstur & sentuhan akhir...' },
  { agent: 'FINISHING', label: 'Menyiapkan hasil HD untuk kanvas...' },
];

export default function MagicProcessingOverlay({ active }: { active: boolean }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!active) {
      setStep(0);
      return;
    }
    const timer = setInterval(() => setStep((p) => (p + 1) % STEPS.length), 1900);
    return () => clearInterval(timer);
  }, [active]);

  if (!active) return null;

  const progress = Math.round(((step + 1) / STEPS.length) * 100);
  const current = STEPS[step];

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-3xl bg-bg/65 backdrop-blur-[3px]"
    >
      <style>{`
        @keyframes trisuma-scan-beam {
          0% { top: -8%; opacity: 0.4; }
          15% { opacity: 1; }
          85% { opacity: 1; }
          100% { top: 102%; opacity: 0.4; }
        }
        @keyframes trisuma-pulse-ring {
          0% { transform: scale(0.85); opacity: 0.6; }
          100% { transform: scale(1.35); opacity: 0; }
        }
        @keyframes trisuma-shimmer-bar {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(220%); }
        }
      `}</style>

      {/* Bingkai Sudut Viewfinder Kamera AI */}
      <div className="absolute left-4 top-4 h-7 w-7 rounded-tl-xl border-l-2 border-t-2 border-accent/80" />
      <div className="absolute right-4 top-4 h-7 w-7 rounded-tr-xl border-r-2 border-t-2 border-accent/80" />
      <div className="absolute bottom-4 left-4 h-7 w-7 rounded-bl-xl border-b-2 border-l-2 border-accent/80" />
      <div className="absolute bottom-4 right-4 h-7 w-7 rounded-br-xl border-b-2 border-r-2 border-accent/80" />

      {/* Scanline Cahaya + Jejak Gradien */}
      <div
        className="absolute left-0 right-0 h-16"
        style={{ animation: 'trisuma-scan-beam 2.4s ease-in-out infinite' }}
      >
        <div
          className="h-full w-full"
          style={{
            background:
              'linear-gradient(to bottom, transparent, color-mix(in srgb, var(--accent) 28%, transparent), var(--accent))',
          }}
        />
        <div className="h-[2px] w-full bg-accent shadow-[0_0_24px_var(--accent)]" />
      </div>

      {/* Kartu Status Tengah */}
      <div className="flex h-full items-center justify-center p-5">
        <div className="relative flex w-full max-w-xs flex-col items-center gap-3 rounded-3xl border border-line bg-surface/95 px-5 py-5 text-center shadow-2xl backdrop-blur-md">
          {/* Ikon Berdenyut */}
          <div className="relative flex h-12 w-12 items-center justify-center">
            <span
              className="absolute inset-0 rounded-full border border-accent/60"
              style={{ animation: 'trisuma-pulse-ring 1.6s ease-out infinite' }}
            />
            <span className="relative grid h-11 w-11 place-items-center rounded-full border border-accent/40 bg-accent/15 text-accent">
              <Sparkles className="h-5 w-5 animate-pulse" />
            </span>
          </div>

          <div className="space-y-1">
            <span className="inline-block rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-accent">
              {current.agent}
            </span>
            <p className="text-xs font-semibold leading-snug text-ink">{current.label}</p>
          </div>

          {/* Progress Bar Shimmer */}
          <div className="w-full space-y-1.5">
            <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-raised">
              <div
                className="h-full rounded-full bg-accent transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
              <div
                className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/45 to-transparent"
                style={{ animation: 'trisuma-shimmer-bar 1.6s linear infinite' }}
              />
            </div>
            <div className="flex justify-between text-[10px] font-medium text-muted">
              <span>Langkah {step + 1}/{STEPS.length}</span>
              <span className="text-ink">{progress}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}