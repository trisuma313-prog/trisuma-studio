'use client';

import { useState } from 'react';
import { KeyRound, X, ChevronDown, ChevronUp, Trash2, Check } from 'lucide-react';
import {
  DAILY_ONLINE_LIMIT,
  getAllByokKeys,
  setAllByokKeys,
  clearAllByokKeys,
  hasAnyByokKey,
  type ByokKeys,
} from '@/lib/studio-quota';

interface ByokKeyModalProps {
  onClose: () => void;
}

export default function ByokKeyModal({ onClose }: ByokKeyModalProps) {
  const [keys, setKeys] = useState<ByokKeys>(() => getAllByokKeys());
  const [showExtra, setShowExtra] = useState<boolean>(() => {
    const initial = getAllByokKeys();
    return Boolean(initial.hf || initial.replicate || initial.fal);
  });
  const hasStored = hasAnyByokKey();

  const handleSave = () => {
    setAllByokKeys(keys);
    onClose();
  };

  const handleClearAll = () => {
    clearAllByokKeys();
    setKeys({ gemini: '', hf: '', replicate: '', fal: '' });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Pengaturan API Key BYOK"
    >
      <div className="w-full max-w-md space-y-3 rounded-3xl border border-white/15 bg-[#120e1c] p-5 text-white shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold">
            <KeyRound className="h-4 w-4 text-amber-400" />
            <span>API Key Sendiri (BYOK)</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal API Key"
            className="rounded-lg p-1 text-white/60 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-white/70">
          Semua key disimpan lokal hanya di browser perangkatmu (localStorage) dan dikirim langsung lewat header saat diperlukan. Saat Gemini Key aktif, pemakaian AI online bebas batas harian {DAILY_ONLINE_LIMIT}/3.
        </p>

        <div className="space-y-1.5">
          <label className="block text-[11px] font-semibold text-amber-200">
            Gemini API Key (Utama)
          </label>
          <input
            type="password"
            value={keys.gemini}
            onChange={(e) => setKeys((prev) => ({ ...prev, gemini: e.target.value }))}
            placeholder="Tempel AIzaSy..."
            autoComplete="off"
            className="w-full rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-xs text-white placeholder:text-white/35 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03]">
          <button
            type="button"
            onClick={() => setShowExtra((v) => !v)}
            className="flex w-full items-center justify-between px-3 py-2 text-[11px] font-semibold text-cyan-200 hover:bg-white/5"
          >
            <span>Opsional: Key Video AI (HF / Replicate / Fal.ai)</span>
            {showExtra ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          {showExtra && (
            <div className="space-y-2.5 border-t border-white/10 p-3">
              <div className="space-y-1">
                <label className="block text-[10px] font-medium text-white/75">
                  Hugging Face Token (header x-hf-token)
                </label>
                <input
                  type="password"
                  value={keys.hf}
                  onChange={(e) => setKeys((prev) => ({ ...prev, hf: e.target.value }))}
                  placeholder="hf_..."
                  autoComplete="off"
                  className="w-full rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-white placeholder:text-white/35 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-medium text-white/75">
                  Replicate Token (header x-replicate-token)
                </label>
                <input
                  type="password"
                  value={keys.replicate}
                  onChange={(e) => setKeys((prev) => ({ ...prev, replicate: e.target.value }))}
                  placeholder="r8_..."
                  autoComplete="off"
                  className="w-full rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-white placeholder:text-white/35 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-medium text-white/75">
                  Fal.ai Key (header x-fal-key)
                </label>
                <input
                  type="password"
                  value={keys.fal}
                  onChange={(e) => setKeys((prev) => ({ ...prev, fal: e.target.value }))}
                  placeholder="fal_key atau key:secret..."
                  autoComplete="off"
                  className="w-full rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-xs text-white placeholder:text-white/35 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          {hasStored ? (
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-400/35 bg-red-500/15 px-3 py-2 text-xs font-semibold text-red-200 transition hover:bg-red-500/25"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus Semua Key
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-white/80 hover:bg-white/15"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
            >
              <Check className="h-3.5 w-3.5" />
              Simpan Key
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}