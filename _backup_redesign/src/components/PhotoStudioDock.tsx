'use client';

import React, { useState } from 'react';
import { Sparkles, Wand2, History, RotateCcw, Upload } from 'lucide-react';

export interface PresetItem {
  id: string;
  label: string;
  badge?: string;
  prompt: string;
  filter: string;
}

const DEFAULT_PRESETS: PresetItem[] = [
  {
    id: 'enhance',
    label: 'Enhance',
    prompt: 'perbaiki pencahayaan, kontras, dan ketajaman foto secara alami dan jernih',
    filter: 'contrast(1.16) brightness(1.08) saturate(1.15)',
  },
  {
    id: 'dynamic',
    label: 'Dynamic',
    prompt: 'buat warna lebih hidup, dinamis, dan detail bayangan lebih keluar',
    filter: 'contrast(1.32) saturate(1.65) brightness(1.05)',
  },
  {
    id: 'ai_enhance',
    label: 'AI Enhance',
    badge: 'AI',
    prompt: 'tingkatkan kualitas ke HD profesional, bersihkan noise, pertahankan detail asli wajah dan objek',
    filter: 'contrast(1.28) brightness(1.18) saturate(1.4)',
  },
  {
    id: 'umkm',
    label: 'Produk UMKM',
    prompt: 'ubah pencahayaan studio produk komersial yang bersih, tajam, dan menggugah selera',
    filter: 'brightness(1.24) contrast(1.18) saturate(1.5) hue-rotate(-8deg)',
  },
  {
    id: 'jadul',
    label: 'Foto Jadul',
    prompt: 'restorasi foto lama, hilangkan goresan dan lipatan, pertajam wajah asli secara realistis',
    filter: 'sepia(0.8) contrast(1.28) brightness(0.95) saturate(0.65)',
  },
];

export interface PhotoStudioDockProps {
  isLight: boolean;
  previewUrl: string | null;
  activeFilter?: string;
  prompt: string;
  aspectRatio: string;
  isExecuting: boolean;
  onPromptChange: (val: string) => void;
  onAspectRatioChange: (val: string) => void;
  onUploadClick: () => void;
  onExecute: (overridePrompt?: string) => void;
  onReset: () => void;
}

export default function PhotoStudioDock({
  isLight,
  previewUrl,
  activeFilter,
  prompt,
  aspectRatio,
  isExecuting,
  onPromptChange,
  onAspectRatioChange,
  onUploadClick,
  onExecute,
  onReset,
}: PhotoStudioDockProps) {
  const [activeTab, setActiveTab] = useState<'auto' | 'prompt' | 'history'>('auto');
  const [selectedPreset, setSelectedPreset] = useState<string>('enhance');
  const [localFilter, setLocalFilter] = useState<string>('none');
  const [activeLabel, setActiveLabel] = useState<string>('Asli');

  const appliedFilter =
    activeFilter && activeFilter !== 'none' ? activeFilter : localFilter;

  const handleSelectPreset = (item: PresetItem) => {
    setSelectedPreset(item.id);
    setLocalFilter(item.filter);
    setActiveLabel(item.label);
    onPromptChange(item.prompt);
    onExecute(item.prompt);
  };

  return (
    <div
      className={`w-full max-w-4xl mx-auto rounded-3xl border overflow-hidden shadow-sm ${
        isLight
          ? 'bg-white border-slate-200 text-slate-900'
          : 'bg-neutral-950 border-slate-800 text-white'
      }`}
    >
      {/* Bar atas tipis: Upload & Rasio */}
      <div
        className={`flex items-center justify-between px-4 py-2.5 border-b text-xs ${
          isLight ? 'border-slate-100 bg-slate-50/70' : 'border-slate-800/80 bg-neutral-900/60'
        }`}
      >
        <button
          type="button"
          onClick={onUploadClick}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-semibold transition ${
            isLight
              ? 'bg-white border border-slate-200 text-slate-800 hover:bg-slate-100'
              : 'bg-neutral-800 border border-slate-700 text-slate-100 hover:bg-neutral-700'
          }`}
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{previewUrl ? 'Ganti Foto' : 'Unggah Foto'}</span>
        </button>

        <div className="flex items-center gap-2">
          <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
            isLight ? 'bg-blue-50 text-blue-700' : 'bg-blue-950/70 text-blue-300'
          }`}>
            Efek: {activeLabel}
          </span>

          <select
            value={aspectRatio}
            onChange={(e) => onAspectRatioChange(e.target.value)}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
              isLight
                ? 'bg-white border-slate-200 text-slate-700'
                : 'bg-neutral-900 border-slate-700 text-slate-200'
            }`}
          >
            <option value="1:1">1:1</option>
            <option value="3:4">3:4</option>
            <option value="4:5">4:5</option>
            <option value="9:16">9:16</option>
            <option value="16:9">16:9</option>
          </select>

          {previewUrl && (
            <button
              type="button"
              onClick={() => {
                setLocalFilter('none');
                setActiveLabel('Asli');
                onReset();
              }}
              className={`p-1.5 rounded-lg border transition ${
                isLight
                  ? 'border-slate-200 text-slate-600 hover:bg-slate-100'
                  : 'border-slate-700 text-slate-300 hover:bg-neutral-800'
              }`}
              title="Reset foto & efek"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Kanvas Preview Utama */}
      <div
        className={`relative min-h-[300px] sm:min-h-[360px] flex items-center justify-center p-4 ${
          isLight ? 'bg-slate-100/60' : 'bg-neutral-900/40'
        }`}
      >
        {previewUrl ? (
          <img
            src={previewUrl}
            alt="Preview Studio Foto"
            style={{ filter: appliedFilter }}
            className="max-h-[380px] w-auto object-contain rounded-xl shadow-lg transition-all duration-200"
          />
        ) : (
          <button
            type="button"
            onClick={onUploadClick}
            className={`w-full max-w-md h-64 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition ${
              isLight
                ? 'border-slate-300 hover:border-blue-500 text-slate-600 bg-white/70'
                : 'border-slate-700 hover:border-cyan-400 text-slate-400 bg-neutral-900/60'
            }`}
          >
            <Upload className="w-7 h-7 opacity-75" />
            <span className="text-sm font-semibold">Klik untuk unggah foto</span>
            <span className="text-xs opacity-70">Atau pilih preset lalu klik Jalankan</span>
          </button>
        )}
      </div>

      {/* Panel Kontekstual */}
      <div className={`px-4 py-3 border-t ${isLight ? 'border-slate-100' : 'border-slate-800'}`}>
        {activeTab === 'auto' && (
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
            {DEFAULT_PRESETS.map((item) => {
              const active = selectedPreset === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectPreset(item)}
                  className={`relative shrink-0 w-24 h-16 rounded-xl overflow-hidden border flex items-end p-1.5 transition ${
                    active
                      ? 'border-blue-500 ring-2 ring-blue-500/30'
                      : isLight
                      ? 'border-slate-200 hover:border-slate-400'
                      : 'border-slate-700 hover:border-slate-500'
                  }`}
                >
                  {previewUrl ? (
                    <>
                      <img
                        src={previewUrl}
                        alt={item.label}
                        style={{ filter: item.filter }}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                    </>
                  ) : (
                    <div
                      className={`absolute inset-0 ${
                        isLight ? 'bg-slate-200/80' : 'bg-neutral-800'
                      }`}
                    />
                  )}
                  {item.badge && (
                    <span className="absolute top-1 right-1 z-10 px-1.5 py-0.5 rounded bg-blue-600 text-[9px] font-bold text-white">
                      {item.badge}
                    </span>
                  )}
                  <span
                    className={`relative z-10 text-[11px] font-bold leading-tight ${
                      previewUrl
                        ? 'text-white drop-shadow'
                        : isLight
                        ? 'text-slate-800'
                        : 'text-slate-100'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {activeTab === 'prompt' && (
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={prompt}
              onChange={(e) => onPromptChange(e.target.value)}
              placeholder="Tulis instruksi edit AI (misal: latar studio bersih, cahaya softbox)..."
              className={`flex-1 px-3.5 py-2 rounded-xl border text-xs ${
                isLight
                  ? 'bg-slate-50 border-slate-200 text-slate-900'
                  : 'bg-neutral-900 border-slate-700 text-white'
              }`}
            />
            <button
              type="button"
              disabled={isExecuting}
              onClick={() => onExecute(prompt)}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold"
            >
              {isExecuting ? 'Memproses...' : 'Jalankan'}
            </button>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="text-xs opacity-75 py-1">
            Riwayat proses AI tersimpan otomatis di panel utama &amp; Supabase.
          </div>
        )}
      </div>

      {/* Bottom Dock Bar (Auto | AI Prompt | Riwayat) */}
      <div
        className={`flex items-center justify-center gap-2 px-4 py-2.5 border-t ${
          isLight ? 'border-slate-100 bg-white' : 'border-slate-800 bg-neutral-950'
        }`}
      >
        {[
          { id: 'auto', label: 'Auto', icon: <Sparkles className="w-3.5 h-3.5" /> },
          { id: 'prompt', label: 'AI Prompt', icon: <Wand2 className="w-3.5 h-3.5" /> },
          { id: 'history', label: 'Riwayat', icon: <History className="w-3.5 h-3.5" /> },
        ].map((tab) => {
          const isCurrent = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as 'auto' | 'prompt' | 'history')}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition ${
                isCurrent
                  ? isLight
                    ? 'bg-slate-900 text-white'
                    : 'bg-blue-600 text-white'
                  : isLight
                  ? 'text-slate-600 hover:bg-slate-100'
                  : 'text-slate-300 hover:bg-neutral-800'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}