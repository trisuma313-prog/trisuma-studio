'use client';

import { useEffect, useState } from 'react';

const STEPS = [
  'Menganalisis cahaya dan detail foto',
  'Menerapkan skill dan warna',
  'Memberi sentuhan akhir',
];

export default function MagicProcessingOverlay({ active }: { active: boolean }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!active) {
      setStep(0);
      return;
    }
    const timer = setInterval(() => setStep((p) => (p + 1) % STEPS.length), 1800);
    return () => clearInterval(timer);
  }, [active]);

  if (!active) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden rounded-2xl bg-bg/60 backdrop-blur-[2px]"
    >
      <div
        className="absolute left-0 right-0 h-px bg-accent shadow-[0_0_24px_var(--accent)]"
        style={{ animation: 'magic-scan 2.2s ease-in-out infinite' }}
      />
      <div className="flex h-full items-center justify-center p-4">
        <p className="rounded-full border border-line bg-surface px-4 py-2 text-xs text-ink shadow">
          {STEPS[step]}
        </p>
      </div>
    </div>
  );
}
