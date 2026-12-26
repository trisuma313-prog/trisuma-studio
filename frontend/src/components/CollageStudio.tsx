'use client';

import React, { useRef, useState } from 'react';
import {
  Upload,
  Download,
  Trash2,
  RotateCcw,
  ArrowLeftRight,
  ZoomIn,
  Sparkles,
  Type,
  SlidersHorizontal,
  LayoutGrid,
} from 'lucide-react';

type LayoutId =
  | '2-col'
  | '2-row'
  | '3-col'
  | '3-hero'
  | '4-grid'
  | '4-strip'
  | '5-editorial'
  | '6-grid'
  | '6-hero'
  | '9-grid';

type Box = [number, number, number, number]; // normalized [x, y, w, h] 0..1

interface LayoutDef {
  id: LayoutId;
  label: string;
  slots: number;
  boxes: Box[];
}

const LAYOUTS: LayoutDef[] = [
  { id: '2-col', label: '2 Samping', slots: 2, boxes: [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]] },
  { id: '2-row', label: '2 Atas-Bawah', slots: 2, boxes: [[0, 0, 1, 0.5], [0, 0.5, 1, 0.5]] },
  { id: '3-col', label: '3 Kolom', slots: 3, boxes: [[0, 0, 1 / 3, 1], [1 / 3, 0, 1 / 3, 1], [2 / 3, 0, 1 / 3, 1]] },
  { id: '3-hero', label: '3 Sinematik', slots: 3, boxes: [[0, 0, 1, 0.58], [0, 0.58, 0.5, 0.42], [0.5, 0.58, 0.5, 0.42]] },
  { id: '4-grid', label: '4 Grid', slots: 4, boxes: [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]] },
  { id: '4-strip', label: '4 Strip', slots: 4, boxes: [[0, 0, 0.25, 1], [0.25, 0, 0.25, 1], [0.5, 0, 0.25, 1], [0.75, 0, 0.25, 1]] },
  {
    id: '5-editorial',
    label: '5 Editorial',
    slots: 5,
    boxes: [[0, 0, 0.5, 0.6], [0.5, 0, 0.5, 0.6], [0, 0.6, 1 / 3, 0.4], [1 / 3, 0.6, 1 / 3, 0.4], [2 / 3, 0.6, 1 / 3, 0.4]],
  },
  {
    id: '6-grid',
    label: '6 Grid',
    slots: 6,
    boxes: [
      [0, 0, 1 / 3, 0.5], [1 / 3, 0, 1 / 3, 0.5], [2 / 3, 0, 1 / 3, 0.5],
      [0, 0.5, 1 / 3, 0.5], [1 / 3, 0.5, 1 / 3, 0.5], [2 / 3, 0.5, 1 / 3, 0.5],
    ],
  },
  {
    id: '6-hero',
    label: '6 Hero',
    slots: 6,
    boxes: [
      [0, 0, 2 / 3, 2 / 3], [2 / 3, 0, 1 / 3, 1 / 3], [2 / 3, 1 / 3, 1 / 3, 1 / 3],
      [0, 2 / 3, 1 / 3, 1 / 3], [1 / 3, 2 / 3, 1 / 3, 1 / 3], [2 / 3, 2 / 3, 1 / 3, 1 / 3],
    ],
  },
  {
    id: '9-grid',
    label: '9 Grid',
    slots: 9,
    boxes: [
      [0, 0, 1 / 3, 1 / 3], [1 / 3, 0, 1 / 3, 1 / 3], [2 / 3, 0, 1 / 3, 1 / 3],
      [0, 1 / 3, 1 / 3, 1 / 3], [1 / 3, 1 / 3, 1 / 3, 1 / 3], [2 / 3, 1 / 3, 1 / 3, 1 / 3],
      [0, 2 / 3, 1 / 3, 1 / 3], [1 / 3, 2 / 3, 1 / 3, 1 / 3], [2 / 3, 2 / 3, 1 / 3, 1 / 3],
    ],
  },
];

const FILTERS = [
  { id: 'normal', label: 'Asli', css: 'none' },
  { id: 'bright', label: 'Cerah', css: 'brightness(110%) contrast(106%) saturate(114%)' },
  { id: 'warm', label: 'Hangat', css: 'sepia(22%) saturate(118%) brightness(104%)' },
  { id: 'cinema', label: 'Sinematik', css: 'contrast(118%) saturate(108%) sepia(14%)' },
  { id: 'bw', label: 'B&W', css: 'grayscale(100%) contrast(118%)' },
  { id: 'vintage', label: 'Vintage', css: 'sepia(38%) contrast(96%) brightness(106%)' },
];

const BG_PRESETS = [
  { id: 'white', label: 'Putih', value: '#ffffff' },
  { id: 'cream', label: 'Krem', value: '#f5efe6' },
  { id: 'sage', label: 'Sage', value: '#eef1ef' },
  { id: 'slate', label: 'Slate', value: '#1e293b' },
  { id: 'obsidian', label: 'Obsidian', value: '#0e1110' },
];

const RATIOS = [
  { id: '1:1', label: '1:1 Feed', w: 1200, h: 1200 },
  { id: '4:5', label: '4:5 IG', w: 1080, h: 1350 },
  { id: '9:16', label: '9:16 Story', w: 1080, h: 1920 },
  { id: '16:9', label: '16:9 Wide', w: 1920, h: 1080 },
];

interface SlotData {
  url: string | null;
  zoom: number;
}

const EMPTY_SLOTS = (): SlotData[] =>
  Array.from({ length: 9 }, () => ({ url: null, zoom: 1 }));

function drawSlotImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  zoom: number,
  filterCss: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.clip();
  ctx.filter = filterCss;

  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = w / h;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (imgRatio > boxRatio) sw = img.naturalHeight * boxRatio;
  else sh = img.naturalWidth / boxRatio;

  sw = sw / zoom;
  sh = sh / zoom;
  const sx = (img.naturalWidth - sw) / 2;
  const sy = (img.naturalHeight - sh) / 2;

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}

export default function CollageStudio() {
  const [panelTab, setPanelTab] = useState<'layout' | 'gaya' | 'teks'>('layout');
  const [layoutId, setLayoutId] = useState<LayoutId>('5-editorial');
  const [slots, setSlots] = useState<SlotData[]>(EMPTY_SLOTS);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [swapFromIdx, setSwapFromIdx] = useState<number | null>(null);

  const [ratioId, setRatioId] = useState('4:5');
  const [gap, setGap] = useState(12);
  const [radius, setRadius] = useState(16);
  const [bgColor, setBgColor] = useState('#ffffff');
  const [filterId, setFilterId] = useState('normal');
  const [caption, setCaption] = useState('');
  const [exporting, setExporting] = useState(false);

  const pickIdxRef = useRef<number>(0);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const layout = LAYOUTS.find((l) => l.id === layoutId) ?? LAYOUTS[0];
  const ratio = RATIOS.find((r) => r.id === ratioId) ?? RATIOS[0];
  const activeFilter = FILTERS.find((f) => f.id === filterId) ?? FILTERS[0];
  const isDarkBg = bgColor === '#0e1110' || bgColor === '#1e293b';

  const filledCount = slots.slice(0, layout.slots).filter((s) => Boolean(s.url)).length;

  const openPicker = (idx: number) => {
    pickIdxRef.current = idx;
    fileRef.current?.click();
  };

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setSlots((prev) => {
      const next = [...prev];
      let cursor = pickIdxRef.current;
      Array.from(files).forEach((file) => {
        if (!file.type.startsWith('image/') || cursor >= 9) return;
        next[cursor] = { url: URL.createObjectURL(file), zoom: 1 };
        cursor += 1;
      });
      return next;
    });
  };

  const handleSlotClick = (idx: number) => {
    if (swapFromIdx !== null && swapFromIdx !== idx) {
      setSlots((prev) => {
        const next = [...prev];
        const tmp = next[swapFromIdx];
        next[swapFromIdx] = next[idx];
        next[idx] = tmp;
        return next;
      });
      setSwapFromIdx(null);
      setSelectedIdx(idx);
      return;
    }
    if (!slots[idx].url) {
      openPicker(idx);
    } else {
      setSelectedIdx(selectedIdx === idx ? null : idx);
    }
  };

  const clearSlot = (idx: number) => {
    setSlots((prev) => prev.map((s, i) => (i === idx ? { url: null, zoom: 1 } : s)));
    if (selectedIdx === idx) setSelectedIdx(null);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = ratio.w;
      canvas.height = ratio.h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const pad = gap * 2;
      const captionSpace = caption.trim() ? Math.round(canvas.height * 0.08) : 0;
      const areaW = canvas.width - pad * 2;
      const areaH = canvas.height - pad * 2 - captionSpace;

      await Promise.all(
        layout.boxes.map(async ([bx, by, bw, bh], i) => {
          const x = pad + bx * areaW + gap;
          const y = pad + by * areaH + gap;
          const w = bw * areaW - gap * 2;
          const h = bh * areaH - gap * 2;
          const slot = slots[i];

          if (!slot.url) {
            ctx.fillStyle = isDarkBg ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.06)';
            ctx.beginPath();
            ctx.roundRect(x, y, w, h, radius * 1.4);
            ctx.fill();
            return;
          }

          const img = new Image();
          img.crossOrigin = 'anonymous';
          await new Promise<void>((res, rej) => {
            img.onload = () => res();
            img.onerror = () => rej();
            img.src = slot.url!;
          });
          drawSlotImage(ctx, img, x, y, w, h, radius * 1.4, slot.zoom, activeFilter.css);
        })
      );

      if (caption.trim()) {
        ctx.fillStyle = isDarkBg ? '#f8fafc' : '#0f172a';
        ctx.font = `700 ${Math.round(canvas.width * 0.036)}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(caption.trim(), canvas.width / 2, canvas.height - captionSpace / 2 - pad * 0.4);
      }

      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png', 1.0);
      a.download = `trisuma-kolase-${layout.id}-${Date.now()}.png`;
      a.click();
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_370px]">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* KANVAS KOLASE */}
      <div className="studio-card-pro relative overflow-hidden rounded-3xl border border-line bg-surface/95 p-5 backdrop-blur-md">
        <div
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            backgroundImage: 'radial-gradient(var(--line) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />

        <div className="relative mx-auto flex min-h-[480px] max-w-xl flex-col items-center justify-center gap-3">
          {swapFromIdx !== null && (
            <div className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-ink shadow">
              Klik kotak tujuan untuk menukar posisi Foto {swapFromIdx + 1}
            </div>
          )}

          <div
            className="relative w-full border border-line/80 shadow-xl transition-all duration-300"
            style={{
              backgroundColor: bgColor,
              aspectRatio: `${ratio.w} / ${ratio.h}`,
              borderRadius: `${Math.min(radius + 6, 30)}px`,
            }}
          >
            {layout.boxes.map(([bx, by, bw, bh], idx) => {
              const slot = slots[idx];
              const isSelected = selectedIdx === idx;
              const isSwapSrc = swapFromIdx === idx;
              return (
                <div
                  key={idx}
                  onClick={() => handleSlotClick(idx)}
                  style={{
                    left: `calc(${bx * 100}% + ${gap / 2}px)`,
                    top: `calc(${by * 100}% + ${gap / 2}px)`,
                    width: `calc(${bw * 100}% - ${gap}px)`,
                    height: caption.trim()
                      ? `calc(${bh * 91}% - ${gap}px)`
                      : `calc(${bh * 100}% - ${gap}px)`,
                    borderRadius: `${radius}px`,
                  }}
                  className={`group absolute flex cursor-pointer items-center justify-center overflow-hidden border transition ${
                    isSelected || isSwapSrc
                      ? 'z-10 border-accent ring-2 ring-accent/40'
                      : isDarkBg
                      ? 'border-dashed border-white/25 bg-white/[0.06] text-white/75 hover:border-accent'
                      : 'border-dashed border-slate-300 bg-slate-100/80 text-slate-600 hover:border-accent'
                  }`}
                >
                  {slot.url ? (
                    <>
                      <img
                        src={slot.url}
                        alt={`Foto ${idx + 1}`}
                        style={{
                          transform: `scale(${slot.zoom})`,
                          filter: activeFilter.css,
                        }}
                        className="h-full w-full object-cover transition-transform duration-150"
                      />
                      <div className="absolute right-1.5 top-1.5 flex gap-1 opacity-0 transition group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSwapFromIdx(idx);
                          }}
                          title="Tukar posisi"
                          className="rounded-full bg-black/70 p-1.5 text-white hover:bg-accent hover:text-accent-ink"
                        >
                          <ArrowLeftRight className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            clearSlot(idx);
                          }}
                          title="Hapus foto"
                          className="rounded-full bg-black/70 p-1.5 text-white hover:bg-danger"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-center">
                      <Upload className="h-4 w-4 text-accent" />
                      <span className="text-[10px] font-semibold">+{idx + 1}</span>
                    </div>
                  )}
                </div>
              );
            })}

            {caption.trim() && (
              <div
                className={`absolute bottom-2.5 left-4 right-4 truncate text-center text-sm font-bold ${
                  isDarkBg ? 'text-white' : 'text-slate-900'
                }`}
              >
                {caption}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* PANEL KONTROL PRO (3 TAB RAPI) */}
      <aside className="studio-card-pro flex flex-col overflow-hidden rounded-3xl border border-line bg-surface/95 text-ink backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div>
            <h2 className="text-sm font-bold text-ink">Kolase Studio Pro</h2>
            <p className="text-[11px] text-muted">10 layout · 2–9 foto · 100% offline</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-accent/30 bg-accent/15 px-2.5 py-1 text-[10px] font-bold text-accent">
            <Sparkles className="h-3 w-3" /> {filledCount}/{layout.slots}
          </span>
        </div>

        {/* Tab Menu */}
        <div className="flex gap-1 border-b border-line bg-raised/50 p-2">
          {[
            { id: 'layout' as const, label: 'Layout', icon: <LayoutGrid className="h-3.5 w-3.5" /> },
            { id: 'gaya' as const, label: 'Gaya & Filter', icon: <SlidersHorizontal className="h-3.5 w-3.5" /> },
            { id: 'teks' as const, label: 'Teks', icon: <Type className="h-3.5 w-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setPanelTab(t.id)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition ${
                panelTab === t.id ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div className="max-h-[380px] space-y-4 overflow-y-auto p-4">
          {/* Kontrol Zoom Slot Terpilih */}
          {selectedIdx !== null && slots[selectedIdx]?.url && (
            <div className="space-y-2 rounded-2xl border border-accent/30 bg-accent/10 p-3">
              <div className="flex items-center justify-between text-xs font-semibold text-ink">
                <span className="inline-flex items-center gap-1.5">
                  <ZoomIn className="h-3.5 w-3.5 text-accent" />
                  Foto {selectedIdx + 1} ({slots[selectedIdx].zoom.toFixed(1)}x)
                </span>
                <button
                  type="button"
                  onClick={() => openPicker(selectedIdx)}
                  className="text-[11px] text-accent underline"
                >
                  Ganti foto
                </button>
              </div>
              <input
                type="range"
                min={1}
                max={2.4}
                step={0.1}
                value={slots[selectedIdx].zoom}
                onChange={(e) => {
                  const z = Number(e.target.value);
                  setSlots((prev) =>
                    prev.map((s, i) => (i === selectedIdx ? { ...s, zoom: z } : s))
                  );
                }}
                className="w-full accent-[var(--accent)]"
              />
            </div>
          )}

          {panelTab === 'layout' && (
            <>
              <div className="space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Pilih Tata Letak ({LAYOUTS.length})
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {LAYOUTS.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setLayoutId(l.id)}
                      className={`rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                        layoutId === l.id
                          ? 'border-accent bg-accent/10 text-ink ring-1 ring-accent/25'
                          : 'border-line bg-raised text-muted hover:text-ink'
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Rasio Kanvas
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {RATIOS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRatioId(r.id)}
                      className={`rounded-xl border px-2.5 py-2 text-xs transition ${
                        ratioId === r.id
                          ? 'border-accent bg-accent/10 font-semibold text-ink'
                          : 'border-line bg-raised text-muted hover:text-ink'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {panelTab === 'gaya' && (
            <>
              <div className="space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Filter Warna Kolase
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFilterId(f.id)}
                      className={`rounded-xl border py-2 text-[11px] font-medium transition ${
                        filterId === f.id
                          ? 'border-accent bg-accent text-accent-ink'
                          : 'border-line bg-raised text-ink hover:border-muted'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 rounded-2xl border border-line bg-raised/60 p-3.5">
                <label className="block space-y-1 text-[11px] text-muted">
                  <div className="flex justify-between">
                    <span>Jarak Antar Foto</span>
                    <span className="font-semibold text-ink">{gap}px</span>
                  </div>
                  <input type="range" min={0} max={28} value={gap} onChange={(e) => setGap(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
                </label>
                <label className="block space-y-1 text-[11px] text-muted">
                  <div className="flex justify-between">
                    <span>Lengkungan Sudut</span>
                    <span className="font-semibold text-ink">{radius}px</span>
                  </div>
                  <input type="range" min={0} max={36} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full accent-[var(--accent)]" />
                </label>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Warna Latar
                </span>
                <div className="flex gap-2.5">
                  {BG_PRESETS.map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      title={bg.label}
                      onClick={() => setBgColor(bg.value)}
                      style={{ backgroundColor: bg.value }}
                      className={`h-8 w-8 rounded-full border-2 shadow-sm transition ${
                        bgColor === bg.value ? 'scale-110 border-accent ring-2 ring-accent/25' : 'border-line'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </>
          )}

          {panelTab === 'teks' && (
            <div className="space-y-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Judul / Caption Kolase
              </span>
              <input
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Misal: Liburan Keluarga 2026"
                className="w-full rounded-xl border border-line bg-raised px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
              />
              <p className="text-[11px] text-muted">
                Judul akan tampil rapi di bagian bawah kolase dan ikut tersimpan saat diunduh.
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 border-t border-line bg-raised/30 p-4">
          <button
            type="button"
            onClick={() => {
              setSlots(EMPTY_SLOTS());
              setSelectedIdx(null);
              setCaption('');
            }}
            disabled={filledCount === 0 && !caption}
            title="Reset semua foto"
            className="rounded-xl border border-line bg-surface p-2.5 text-muted transition hover:text-ink disabled:opacity-40"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => void handleExport()}
            disabled={exporting || filledCount === 0}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent py-2.5 text-sm font-semibold text-accent-ink shadow-sm transition hover:opacity-90 disabled:opacity-40"
          >
            <Download className="h-4 w-4" />
            {exporting ? 'Merender HD...' : 'Unduh Kolase HD'}
          </button>
        </div>
      </aside>
    </div>
  );
}