'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Upload,
  RotateCcw,
  Play,
  Loader2,
  Download,
  Share2,
  Check,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import MagicProcessingOverlay from './MagicProcessingOverlay';
import SkillPicker from './SkillPicker';
import { STUDIO_PRESETS, PRESET_GROUPS, type StudioPreset } from '@/lib/studio-presets';
import { togglePromptSkill, activeSkillCodes } from '@/lib/skill-registry';

type Tab = 'cepat' | 'skill' | 'prompt';

interface OfflineAdjustments {
  brightness: number; // 100 = normal
  contrast: number;   // 100 = normal
  saturate: number;   // 100 = normal
  warmth: number;     // 0 = normal (sepia %)
}

const DEFAULT_ADJ: OfflineAdjustments = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  warmth: 0,
};

const OFFLINE_QUICK_PRESETS: { id: string; label: string; adj: OfflineAdjustments }[] = [
  { id: 'asli', label: 'Asli', adj: DEFAULT_ADJ },
  {
    id: 'cerah',
    label: 'Cerah Segar',
    adj: { brightness: 112, contrast: 108, saturate: 118, warmth: 4 },
  },
  {
    id: 'sinematik',
    label: 'Sinematik Hangat',
    adj: { brightness: 102, contrast: 118, saturate: 108, warmth: 24 },
  },
  {
    id: 'bw',
    label: 'Hitam Putih',
    adj: { brightness: 104, contrast: 124, saturate: 0, warmth: 0 },
  },
];

function buildCssFilter(baseFilter: string, adj: OfflineAdjustments): string {
  const isDefault =
    adj.brightness === 100 &&
    adj.contrast === 100 &&
    adj.saturate === 100 &&
    adj.warmth === 0;
  if (isDefault) return baseFilter === 'none' ? 'none' : baseFilter;

  const extra = `brightness(${adj.brightness}%) contrast(${adj.contrast}%) saturate(${adj.saturate}%) sepia(${adj.warmth}%)`;
  return baseFilter && baseFilter !== 'none' ? `${baseFilter} ${extra}` : extra;
}

export interface PhotoStudioProps {
  roomId?: string;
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

function BeforeAfter({
  before,
  after,
  filter,
}: {
  before: string | null;
  after: string;
  filter: string;
}) {
  const [pos, setPos] = useState(50);

  if (!before) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={after}
        alt="Hasil Studio"
        style={{ filter }}
        className="h-full w-full object-contain transition-[filter] duration-150"
      />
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
        className="absolute inset-0 h-full w-full object-contain transition-[filter] duration-150"
        style={{ clipPath: `inset(0 0 0 ${pos}%)`, filter }}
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
        className="absolute bottom-14 left-6 right-6 accent-[var(--accent)]"
      />
    </div>
  );
}

/** Render gambar ke Canvas + filter offline + opsional watermark elegan TRISUMA STUDIO */
async function buildExportBlob(
  imageUrl: string,
  addWatermark: boolean,
  cssFilter: string
): Promise<Blob> {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Gagal memuat gambar untuk ekspor.'));
    img.src = imageUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth || img.width;
  canvas.height = img.naturalHeight || img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak tersedia.');

  ctx.filter = cssFilter && cssFilter !== 'none' ? cssFilter : 'none';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  ctx.filter = 'none';

  if (addWatermark) {
    const fontSize = Math.max(16, Math.round(canvas.width * 0.022));
    const padX = Math.round(fontSize * 0.9);
    const padY = Math.round(fontSize * 0.65);
    const text = 'Made with TRISUMA STUDIO';

    ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
    const metrics = ctx.measureText(text);
    const boxW = metrics.width + padX * 1.4;
    const boxH = fontSize + padY * 1.2;
    const x = canvas.width - boxW - Math.round(canvas.width * 0.025);
    const y = canvas.height - boxH - Math.round(canvas.height * 0.025);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.roundRect(x, y, boxW, boxH, boxH / 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + padX * 0.7, y + boxH / 2);
  }

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Gagal membuat file gambar.'))),
      'image/png',
      1.0
    );
  });
}

export default function PhotoStudio({
  roomId = 'remix-foto',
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
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [tab, setTab] = useState<Tab>('cepat');
  const [previewFilter, setPreviewFilter] = useState('none');
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  // Mode Gaya Sinematik Offline + 4 Preset Cepat
  const [showSliders, setShowSliders] = useState(false);
  const [adj, setAdj] = useState<OfflineAdjustments>(DEFAULT_ADJ);
  const [activeOfflineId, setActiveOfflineId] = useState('asli');

  // Fitur Ekspor, Bagikan & Toast Elegan
  const [addWatermark, setAddWatermark] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [sharedOk, setSharedOk] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  };

  const combinedFilter = buildCssFilter(previewFilter, adj);
  const exportTargetUrl = resultUrl || previewUrl;

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file && file.type.startsWith('image/')) {
      setActivePresetId(null);
      setPreviewFilter('none');
      setAdj(DEFAULT_ADJ);
      setActiveOfflineId('asli');
      onPromptChange('');
      onFile(file);
      showToast('Foto baru siap diedit!');
    }
  };

  const choosePreset = (p: StudioPreset) => {
    setActivePresetId(p.id);
    setPreviewFilter(p.filter);
    onPromptChange(p.prompt);
    if (p.ratio) onAspectRatioChange(p.ratio);
  };

  const applyOfflinePreset = (id: string, label: string, nextAdj: OfflineAdjustments) => {
    setActiveOfflineId(id);
    setAdj(nextAdj);
    showToast(`Gaya offline "${label}" diterapkan`);
  };

  const handleReset = () => {
    setActivePresetId(null);
    setPreviewFilter('none');
    setAdj(DEFAULT_ADJ);
    setActiveOfflineId('asli');
    onReset();
    showToast('Kanvas & pengaturan direset');
  };

  const handleDownload = async () => {
    if (!exportTargetUrl || exporting) return;
    setExporting(true);
    try {
      const blob = await buildExportBlob(exportTargetUrl, addWatermark, combinedFilter);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `trisuma-studio-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Foto HD berhasil diunduh!');
    } catch {
      const a = document.createElement('a');
      a.href = exportTargetUrl;
      a.download = `trisuma-studio-${Date.now()}.png`;
      a.target = '_blank';
      a.click();
      showToast('Foto dibuka di tab baru untuk disimpan');
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    if (!exportTargetUrl || exporting) return;
    setExporting(true);
    try {
      const blob = await buildExportBlob(exportTargetUrl, addWatermark, combinedFilter);
      const file = new File([blob], 'trisuma-studio.png', { type: 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: 'Hasil Edit TRISUMA STUDIO',
          text: 'Diedit pakai TRISUMA STUDIO',
          files: [file],
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setSharedOk(true);
        showToast('Tautan studio disalin ke clipboard');
        setTimeout(() => setSharedOk(false), 1800);
      }
    } catch {
      // Pengguna membatalkan dialog share — abaikan
    } finally {
      setExporting(false);
    }
  };

  // Shortcut Keyboard Desktop: Ctrl+Enter (Jalankan), Ctrl+S (Unduh HD), Esc (Tutup Slider)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (!isExecuting && prompt.trim()) {
          e.preventDefault();
          onExecute();
          showToast('Memproses dengan shortcut Ctrl+Enter...');
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        if (exportTargetUrl && !exporting) {
          e.preventDefault();
          void handleDownload();
        }
      } else if (e.key === 'Escape' && showSliders) {
        setShowSliders(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Sesuaikan tab awal & identitas ruang kerja berdasarkan node yang diklik
  useEffect(() => {
    if (roomId === 'gaya-art') { setTab('skill'); setShowSliders(false); }
    else if (roomId === 'kolase') { setTab('cepat'); setShowSliders(true); }
    else if (roomId === 'remix-foto') setTab('prompt');
    else setTab('cepat');
  }, [roomId]);

  const ROOM_META: Record<string, { title: string; subtitle: string; badge: string; accent: string }> = {
    'remix-foto': {
      title: 'Remix Foto Studio',
      subtitle: 'Mode prompt presisi untuk meningkatkan detail, pencahayaan, dan gaya foto.',
      badge: 'Prompt Mode', accent: 'bg-amber-500/15 text-amber-600 border-amber-500/30',
    },
    'momen': {
      title: 'Momen 1-Klik Studio',
      subtitle: 'Pilih preset instan siap pakai — 1 klik langsung estetik.',
      badge: 'Preset Instan', accent: 'bg-sky-500/15 text-sky-600 border-sky-500/30',
    },
    'gaya-art': {
      title: 'Gaya Art Studio',
      subtitle: 'Fokus pada skill artistik: Watercolor, Sketch, dan ilustrasi kreatif.',
      badge: 'Art Skills', accent: 'bg-pink-500/15 text-pink-600 border-pink-500/30',
    },
    'kolase': {
      title: 'Kolase & Komposisi Studio',
      subtitle: 'Tata rasio persegi 1:1 dan komposisi bersih untuk produk atau feed.',
      badge: 'Layout 1:1', accent: 'bg-violet-500/15 text-violet-600 border-violet-500/30',
    },
  };
  const currentRoom = ROOM_META[roomId] || ROOM_META['remix-foto'];

  const tabs: { id: Tab; label: string }[] = [
    { id: 'cepat', label: 'Cepat' },
    { id: 'skill', label: 'Skill' },
    { id: 'prompt', label: 'Prompt' },
  ];

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
      {/* Notifikasi Toast Elegan */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-5 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-line bg-surface/95 px-4 py-2 text-xs font-medium text-ink shadow-xl backdrop-blur"
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-500" />
          <span>{toast}</span>
        </div>
      )}

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface/90 px-4 py-3 lg:col-span-2">
        <div>
          <h2 className="text-sm font-bold text-ink">{currentRoom.title}</h2>
          <p className="text-xs text-muted">{currentRoom.subtitle}</p>
        </div>
        <span className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${currentRoom.accent}`}>
          {currentRoom.badge}
        </span>
      </div>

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

      {/* Kanvas Foto + Slider Offline — Sticky & Fokus */}
      <div className="space-y-3 lg:sticky lg:top-20">
        <div
          className={`relative h-[420px] self-start overflow-hidden rounded-2xl border bg-surface lg:h-[580px] ${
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
            <BeforeAfter
              key={resultUrl}
              before={previewUrl}
              after={resultUrl}
              filter={combinedFilter}
            />
          ) : previewUrl ? (
            <div className="flex h-full w-full items-center justify-center p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Foto referensi"
                style={{ filter: combinedFilter }}
                className="max-h-full max-w-full rounded-lg object-contain transition-[filter] duration-150"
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
              <span className="text-base font-semibold text-ink">Unggah atau seret foto ke sini</span>
              <span className="max-w-sm text-center text-xs text-muted">
                Ubah foto biasa jadi momen istimewa dalam hitungan detik. Tanpa foto, kamu tetap bisa membuat gambar baru dari prompt.
              </span>
              <div className="mt-2 grid w-full max-w-md grid-cols-3 gap-2 px-4 text-left">
                <div className="rounded-xl border border-line bg-raised/70 p-2.5">
                  <div className="text-[11px] font-bold text-ink">1. Unggah</div>
                  <div className="mt-0.5 text-[10px] leading-snug text-muted">Pilih foto dari HP atau laptop</div>
                </div>
                <div className="rounded-xl border border-line bg-raised/70 p-2.5">
                  <div className="text-[11px] font-bold text-ink">2. Pilih Momen</div>
                  <div className="mt-0.5 text-[10px] leading-snug text-muted">Klik preset Momen 1-Klik di kanan</div>
                </div>
                <div className="rounded-xl border border-line bg-raised/70 p-2.5">
                  <div className="text-[11px] font-bold text-ink">3. Unduh HD</div>
                  <div className="mt-0.5 text-[10px] leading-snug text-muted">Atur warna &amp; bagikan ke WA/IG</div>
                </div>
              </div>
            </button>
          )}

          {/* Bar Tombol Bawah Kanvas */}
          {(previewUrl || resultUrl) && (
            <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="rounded-full border border-line bg-bg/85 px-3 py-1.5 text-xs font-medium text-ink backdrop-blur transition hover:bg-raised"
                >
                  Ganti foto
                </button>
                <button
                  type="button"
                  onClick={() => setShowSliders((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur transition ${
                    showSliders
                      ? 'border-accent bg-accent text-accent-ink'
                      : 'border-line bg-bg/85 text-ink hover:bg-raised'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Atur Warna
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-bg/85 px-2.5 py-1.5 text-[11px] text-ink backdrop-blur">
                  <input
                    type="checkbox"
                    checked={addWatermark}
                    onChange={(e) => setAddWatermark(e.target.checked)}
                    className="accent-[var(--accent)]"
                  />
                  <span>Watermark</span>
                </label>

                <button
                  type="button"
                  onClick={handleShare}
                  disabled={exporting}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-bg/85 px-3 py-1.5 text-xs font-medium text-ink backdrop-blur transition hover:bg-raised disabled:opacity-50"
                >
                  {sharedOk ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Share2 className="h-3.5 w-3.5" />}
                  {sharedOk ? 'Link disalin' : 'Bagikan'}
                </button>

                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={exporting}
                  className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-ink shadow transition hover:opacity-90 disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  {exporting ? 'Menyiapkan...' : 'Unduh HD'}
                </button>
              </div>
            </div>
          )}

          <MagicProcessingOverlay active={isExecuting} />
        </div>

        {/* Panel Slider & Preset Cepat Gaya Sinematik Offline (0 Biaya API) */}
        {showSliders && (previewUrl || resultUrl) && (
          <div className="space-y-3 rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink">
                Penyesuaian Warna Offline (Tanpa Batas Kuota)
              </span>
              <button
                type="button"
                onClick={() => applyOfflinePreset('asli', 'Asli', DEFAULT_ADJ)}
                className="text-[11px] font-medium text-muted hover:text-ink"
              >
                Reset slider
              </button>
            </div>

            {/* 4 Tombol Preset Cepat 1-Klik */}
            <div className="flex flex-wrap gap-1.5">
              {OFFLINE_QUICK_PRESETS.map((qp) => {
                const active = activeOfflineId === qp.id;
                return (
                  <button
                    key={qp.id}
                    type="button"
                    onClick={() => applyOfflinePreset(qp.id, qp.label, qp.adj)}
                    className={`rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                      active
                        ? 'border-accent bg-accent text-accent-ink'
                        : 'border-line bg-raised text-ink hover:border-muted'
                    }`}
                  >
                    {qp.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-x-5 gap-y-3 sm:grid-cols-4">
              <label className="space-y-1 text-[11px] text-muted">
                <div className="flex justify-between">
                  <span>Kecerahan</span>
                  <span className="text-ink">{adj.brightness}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={150}
                  value={adj.brightness}
                  onChange={(e) => {
                    setActiveOfflineId('custom');
                    setAdj((prev) => ({ ...prev, brightness: Number(e.target.value) }));
                  }}
                  className="w-full accent-[var(--accent)]"
                />
              </label>

              <label className="space-y-1 text-[11px] text-muted">
                <div className="flex justify-between">
                  <span>Kontras</span>
                  <span className="text-ink">{adj.contrast}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={160}
                  value={adj.contrast}
                  onChange={(e) => {
                    setActiveOfflineId('custom');
                    setAdj((prev) => ({ ...prev, contrast: Number(e.target.value) }));
                  }}
                  className="w-full accent-[var(--accent)]"
                />
              </label>

              <label className="space-y-1 text-[11px] text-muted">
                <div className="flex justify-between">
                  <span>Saturasi</span>
                  <span className="text-ink">{adj.saturate}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={200}
                  value={adj.saturate}
                  onChange={(e) => {
                    setActiveOfflineId('custom');
                    setAdj((prev) => ({ ...prev, saturate: Number(e.target.value) }));
                  }}
                  className="w-full accent-[var(--accent)]"
                />
              </label>

              <label className="space-y-1 text-[11px] text-muted">
                <div className="flex justify-between">
                  <span>Hangat</span>
                  <span className="text-ink">{adj.warmth}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={80}
                  value={adj.warmth}
                  onChange={(e) => {
                    setActiveOfflineId('custom');
                    setAdj((prev) => ({ ...prev, warmth: Number(e.target.value) }));
                  }}
                  className="w-full accent-[var(--accent)]"
                />
              </label>
            </div>
          </div>
        )}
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