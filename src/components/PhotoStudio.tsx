'use client';

import React, { useRef, useState } from 'react';
import { Upload, RotateCcw, Play, Loader2 } from 'lucide-react';
import MagicProcessingOverlay from './MagicProcessingOverlay';
import SkillPicker from './SkillPicker';
import { STUDIO_PRESETS, PRESET_GROUPS, type StudioPreset } from '@/lib/studio-presets';
import { togglePromptSkill, activeSkillCodes } from '@/lib/skill-registry';

type Tab = 'cepat' | 'skill' | 'prompt';

export interface PhotoStudioProps {
  previewUrl: string | null;
  resultUrl: string | null;
  prompt: string;
  aspectRatio: string;
  isExecuting: boolean;
  matchedNames: string[];
  droppedNames: string[];
  onPromptChange: (value: string) => void;
  onAspectRatioChange: (value: string) => void;
  onFile: (file: File) => void;
  onExecute: () => void;
  onReset: () => void;
}

function BeforeAfter({ before, after }: { before: string | null; after: string }) {
  const [pos, setPos] = useState(50);

  if (!before) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={after} alt="Hasil Studio" className="h-full w-full object-contain" />
    );
  }

  return (
    <div className="relative h-full w-full select-none">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={before} alt="Sebelum" className="absolute inset-0 h-full w-full object-contain" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={after}
        alt="Sesudah"
        className="absolute inset-0 h-full w-full object-contain"
        style={{ clipPath: `inset(0 0 0 ${pos}%)` }}
      />
      <div
        className="pointer-events-none absolute bottom-0 top-0 w-px bg-white/90 shadow"
        style={{ left: `${pos}%` }}
      />
      <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] text-white">
        Sebelum
      </span>
      <span className="absolute right-3 top-3 rounded-full bg-accent px-2.5 py-1 text-[11px] text-accent-ink">
        Sesudah
      </span>
      <input
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Geser perbandingan sebelum dan sesudah"
        className="absolute bottom-4 left-6 right-6 accent-[var(--accent)]"
      />
    </div>
  );
}

export default function PhotoStudio({
  previewUrl,
  resultUrl,
  prompt,
  aspectRatio,
  isExecuting,
  matchedNames,
  droppedNames,
  onPromptChange,
  onAspectRatioChange,
  onFile,
  onExecute,
  onReset,
}: PhotoStudioProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<Tab>('cepat');
  const [previewFilter, setPreviewFilter] = useState('none');
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file && file.type.startsWith('image/')) {
      // Reset semua pilihan edit & filter lama saat foto diganti
      setActivePresetId(null);
      setPreviewFilter('none');
      onPromptChange('');
      onFile(file);
    }
  };

  const choosePreset = (p: StudioPreset) => {
    setActivePresetId(p.id);
    setPreviewFilter(p.filter);
    onPromptChange(p.prompt);
    if (p.ratio) onAspectRatioChange(p.ratio);
  };

  const handleReset = () => {
    setActivePresetId(null);
    setPreviewFilter('none');
    onReset();
  };

  const tabs: { id: Tab; label: string }[] = [
    { id: 'cepat', label: 'Cepat' },
    { id: 'skill', label: 'Skill' },
    { id: 'prompt', label: 'Prompt' },
  ];

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Kanvas Foto — Sticky & Fokus */}
      <div
        className={`relative h-[420px] self-start overflow-hidden rounded-2xl border bg-surface lg:sticky lg:top-20 lg:h-[580px] ${
          dragOver ? 'border-accent' : 'border-line'
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }}
      >
        {resultUrl ? (
          <BeforeAfter key={resultUrl} before={previewUrl} after={resultUrl} />
        ) : previewUrl ? (
          <div className="flex h-full w-full items-center justify-center p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Foto referensi"
              style={{ filter: previewFilter }}
              className="max-h-full max-w-full rounded-lg object-contain transition-[filter] duration-200"
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex h-full w-full flex-col items-center justify-center gap-3 text-muted transition hover:text-ink"
          >
            <span className="grid h-12 w-12 place-items-center rounded-full border border-line bg-raised">
              <Upload className="h-5 w-5" />
            </span>
            <span className="text-sm text-ink">Unggah atau seret foto ke sini</span>
            <span className="max-w-xs text-center text-xs">
              Tanpa foto, kamu tetap bisa membuat gambar baru dari prompt.
            </span>
          </button>
        )}

        {(previewUrl || resultUrl) && (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="absolute bottom-3 left-3 rounded-full border border-line bg-bg/80 px-3 py-1.5 text-xs text-ink backdrop-blur transition hover:bg-raised"
          >
            Ganti foto
          </button>
        )}

        <MagicProcessingOverlay active={isExecuting} />
      </div>

      {/* Panel Kontrol — Tinggi Terkunci agar Tombol Jalankan Tetap Diam */}
      <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface lg:h-[580px]">
        <div className="flex shrink-0 gap-1 border-b border-line p-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex-1 rounded-lg py-1.5 text-sm transition ${
                tab === t.id ? 'bg-raised text-ink' : 'text-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="min-h-[260px] flex-1 overflow-y-auto p-4">
          {tab === 'cepat' && (
            <div className="space-y-4">
              {PRESET_GROUPS.map((group) => (
                <div key={group} className="space-y-2">
                  <div className="text-xs text-muted">{group}</div>
                  <div className="grid grid-cols-3 gap-2">
                    {STUDIO_PRESETS.filter((p) => p.group === group).map((p) => {
                      const active = activePresetId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => choosePreset(p)}
                          className={`group overflow-hidden rounded-lg border text-left transition ${
                            active ? 'border-accent' : 'border-line hover:border-muted'
                          }`}
                        >
                          <div className="relative aspect-[4/3] bg-raised">
                            {previewUrl && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={previewUrl}
                                alt=""
                                style={{ filter: p.filter }}
                                className="absolute inset-0 h-full w-full object-cover"
                              />
                            )}
                          </div>
                          <div className="truncate px-2 py-1.5 text-[11px] text-ink">{p.label}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'skill' && (
            <SkillPicker
              selectedCodes={activeSkillCodes(prompt)}
              onToggle={(code) => onPromptChange(togglePromptSkill(prompt, code))}
            />
          )}

          {tab === 'prompt' && (
            <div className="space-y-2">
              <textarea
                value={prompt}
                onChange={(e) => onPromptChange(e.target.value)}
                rows={8}
                placeholder="Tulis instruksi edit, atau pakai kode skill seperti /goldenhour /removebackground"
                className="w-full resize-none rounded-xl border border-line bg-raised p-3 text-sm text-ink placeholder:text-muted"
              />
              <p className="text-[11px] text-muted">
                Kamu juga bisa menulis kalimat biasa, misalnya &quot;hapus background&quot;; skill yang
                cocok akan aktif otomatis.
              </p>
            </div>
          )}
        </div>

        <div className="shrink-0 space-y-3 border-t border-line p-4">
          {(matchedNames.length > 0 || droppedNames.length > 0) && (
            <p className="text-xs leading-relaxed text-muted">
              {matchedNames.length > 0 && (
                <>
                  Skill aktif: <span className="text-ink">{matchedNames.join(', ')}</span>.{' '}
                </>
              )}
              {droppedNames.length > 0 && (
                <span className="text-warn">Diabaikan (melebihi batas): {droppedNames.join(', ')}.</span>
              )}
            </p>
          )}

          <div className="flex items-center gap-2">
            <select
              value={aspectRatio}
              onChange={(e) => onAspectRatioChange(e.target.value)}
              aria-label="Rasio gambar"
              className="rounded-xl border border-line bg-raised px-2.5 py-2 text-sm text-ink"
            >
              <option value="1:1">1:1</option>
              <option value="3:4">3:4</option>
              <option value="4:5">4:5</option>
              <option value="9:16">9:16</option>
              <option value="16:9">16:9</option>
            </select>

            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset"
              title="Reset foto dan prompt"
              className="rounded-xl border border-line p-2.5 text-muted transition hover:text-ink"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onExecute}
              disabled={isExecuting || !prompt.trim()}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-accent-ink transition hover:opacity-90 disabled:opacity-40"
            >
              {isExecuting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              {isExecuting ? 'Memproses' : 'Jalankan'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}