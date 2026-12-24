"use client";

import { useEffect, useState } from "react";

const MAGIC_STEPS = [
  "✨ Menganalisis cahaya & detail foto...",
  "🎨 Menyulap warna & ketajaman studio...",
  "🪄 Memberikan sentuhan akhir keajaiban...",
];

export default function MagicProcessingOverlay({ active }: { active: boolean }) {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (!active) {
      setStepIndex(0);
      return;
    }
    const timer = setInterval(() => {
      setStepIndex((prev) => (prev + 1) % MAGIC_STEPS.length);
    }, 1800);
    return () => clearInterval(timer);
  }, [active]);

  if (!active) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-2xl bg-slate-950/60 backdrop-blur-[2px]">
      {/* Aura border berpendar */}
      <div className="absolute inset-0 animate-pulse rounded-2xl ring-2 ring-inset ring-cyan-400/70 shadow-[0_0_40px_rgba(34,211,238,0.35)]" />

      {/* Garis cahaya scanner bergerak naik-turun */}
      <div
        className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-amber-300 to-transparent shadow-[0_0_20px_rgba(251,191,36,0.9)]"
        style={{
          animation: "magicScan 2.2s ease-in-out infinite",
        }}
      />

      {/* Badge status tengah */}
      <div className="flex h-full flex-col items-center justify-center p-4 text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-tr from-cyan-500 to-amber-400 text-2xl shadow-lg animate-bounce">
          ✨
        </div>
        <p className="rounded-full border border-cyan-400/30 bg-slate-900/90 px-4 py-1.5 text-xs font-semibold tracking-wide text-cyan-200 shadow">
          {MAGIC_STEPS[stepIndex]}
        </p>
      </div>

      <style jsx>{`
        @keyframes magicScan {
          0% {
            top: 4%;
            opacity: 0.4;
          }
          50% {
            top: 94%;
            opacity: 1;
          }
          100% {
            top: 4%;
            opacity: 0.4;
          }
        }
      `}</style>
    </div>
  );
}