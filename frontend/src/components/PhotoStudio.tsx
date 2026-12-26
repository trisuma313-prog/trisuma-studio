'use client';

import ProPhotoWorkbenchModal from '@/components/ProPhotoWorkbenchModal';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Upload,
  RotateCcw,
  RotateCw,
  Play,
  Loader2,
  Download,
  Share2,
  Check,
  SlidersHorizontal,
  Sparkles,
  Scissors,
  Wand2,
  SunMedium,
  Palette,
  Camera,
  Globe,
  ShoppingBag,
  Layers,
  Film,
  UserRound,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUpDown,
  MessageSquareText,
  Zap,
  Trash2,
  Eye,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  ClipboardPaste,
  X,
} from 'lucide-react';
import type { Area } from 'react-easy-crop';

import ImageEditor from './ImageEditor';
import MagicProcessingOverlay from './MagicProcessingOverlay';
import SkillPicker from './SkillPicker';
import { STUDIO_PRESETS, PRESET_GROUPS, type StudioPreset } from '@/lib/studio-presets';
import { togglePromptSkill, activeSkillCodes } from '@/lib/skill-registry';
import { CATEGORY_LABEL_BY_ID } from '@/lib/skill-classification';

type PanelMode = 'menu' | 'skill' | 'cepat' | 'prompt' | 'adjust';
type EditTarget = 'original' | 'result';
type CanvasViewMode = 'original' | 'compare' | 'result';
type ExportFormat = 'image/png' | 'image/jpeg' | 'image/webp';

interface ToolButtonDef {
  id: string;
  label: string;
  shortLabel: string;
  desc: string;
  mode: PanelMode;
  group?: string;
  badge?: string;
  icon: React.ReactNode;
}

interface OfflineAdjustments {
  brightness: number;
  contrast: number;
  saturate: number;
  warmth: number;
  hue: number;
  blur: number;
  vignette: number;
  fade: number;
  grain: number;
}

interface TransformState {
  flipX: boolean;
  flipY: boolean;
  rotateDeg: 0 | 90 | 180 | 270;
}

interface EditorSnapshot {
  adj: OfflineAdjustments;
  transform: TransformState;
  previewFilter: string;
  activePresetId: string | null;
  activeOfflineId: string;
}

interface FileMeta {
  width: number;
  height: number;
  sizeText: string;
  typeLabel: string;
}

const DEFAULT_ADJ: OfflineAdjustments = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  warmth: 0,
  hue: 0,
  blur: 0,
  vignette: 0,
  fade: 0,
  grain: 0,
};

const DEFAULT_TRANSFORM: TransformState = {
  flipX: false,
  flipY: false,
  rotateDeg: 0,
};

const OFFLINE_QUICK_PRESETS: { id: string; label: string; adj: OfflineAdjustments }[] = [
  { id: 'asli', label: 'Asli', adj: DEFAULT_ADJ },
  {
    id: 'cerah',
    label: 'Cerah',
    adj: { ...DEFAULT_ADJ, brightness: 112, contrast: 108, saturate: 116, warmth: 4 },
  },
  {
    id: 'sinematik',
    label: 'Sinematik',
    adj: { ...DEFAULT_ADJ, brightness: 100, contrast: 122, saturate: 104, warmth: 20, vignette: 28, fade: 8 },
  },
  {
    id: 'moody',
    label: 'Moody',
    adj: { ...DEFAULT_ADJ, brightness: 92, contrast: 126, saturate: 76, hue: -8, vignette: 40, fade: 14, grain: 14 },
  },
  {
    id: 'vintage',
    label: 'Vintage',
    adj: { ...DEFAULT_ADJ, brightness: 104, contrast: 106, saturate: 88, warmth: 36, fade: 18, grain: 22, vignette: 22 },
  },
  {
    id: 'dingin',
    label: 'Dingin',
    adj: { ...DEFAULT_ADJ, brightness: 104, contrast: 112, saturate: 96, hue: -16 },
  },
  {
    id: 'bw',
    label: 'B&W',
    adj: { ...DEFAULT_ADJ, brightness: 104, contrast: 128, saturate: 0, grain: 12, vignette: 20 },
  },
];

interface QuickIdea {
  label: string;
  prompt: string;
}

interface RoomMeta {
  title: string;
  subtitle: string;
  badge: string;
  accent: string;
  spotlight: string;
  accentDot: string;
  quickIdeas: QuickIdea[];
  tools: ToolButtonDef[];
}

const ROOM_META: Record<string, RoomMeta> = {
  'photo-remix': {
    title: 'Remix Foto Studio',
    subtitle: 'Restorasi, sudut kamera, suasana dunia, atau instruksi bebas.',
    badge: 'Remix Mode',
    accent: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/35',
    spotlight: 'radial-gradient(circle at 50% 25%, rgba(245, 158, 11, 0.16), transparent 60%)',
    accentDot: 'bg-amber-500',
    quickIdeas: [
      { label: 'Restorasi 4K', prompt: '/restoreoldphoto /sharpenimage /upscale4k' },
      { label: 'Golden Hour', prompt: '/goldenhour /cinematicgrade /bokeheffect' },
      { label: 'Editorial Pro', prompt: '/editorial /photorealistic /rimlight' },
    ],
    tools: [
      { id: 'prompt', label: 'Prompt AI', shortLabel: 'Prompt', desc: 'Tulis instruksi bebas', mode: 'prompt', badge: 'AI', icon: <MessageSquareText className="h-4 w-4" /> },
      { id: 'restorasi', label: 'Restorasi', shortLabel: 'Restorasi', desc: 'Perjelas & pulihkan foto', mode: 'skill', group: CATEGORY_LABEL_BY_ID['koreksi-restorasi'], badge: 'AI', icon: <Wand2 className="h-4 w-4" /> },
      { id: 'kamera', label: 'Kamera & Lensa', shortLabel: 'Kamera', desc: 'Angle & sinematografi', mode: 'skill', group: CATEGORY_LABEL_BY_ID['kamera-fotografi'], badge: 'AI', icon: <Camera className="h-4 w-4" /> },
      { id: 'alam', label: 'Dunia & Alam', shortLabel: 'Dunia', desc: 'Latar & suasana baru', mode: 'skill', group: CATEGORY_LABEL_BY_ID['alam-futuristik'], badge: 'AI', icon: <Globe className="h-4 w-4" /> },
      { id: 'cahaya', label: 'Cahaya & Warna', shortLabel: 'Cahaya', desc: 'Tone & atmosfer', mode: 'skill', group: CATEGORY_LABEL_BY_ID['cahaya-warna'], icon: <SunMedium className="h-4 w-4" /> },
      { id: 'adjust', label: 'Atur Manual', shortLabel: 'Manual', desc: 'Grading, histogram & cermin', mode: 'adjust', badge: 'Offline', icon: <SlidersHorizontal className="h-4 w-4" /> },
    ],
  },
  magic: {
    title: 'Magic Studio Pro',
    subtitle: 'Alat manipulasi pro: hapus background, objek, UMKM, dan restorasi.',
    badge: 'Pro AI Skills',
    accent: 'bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-400 border-fuchsia-500/35',
    spotlight: 'radial-gradient(circle at 50% 25%, rgba(217, 70, 239, 0.16), transparent 60%)',
    accentDot: 'bg-fuchsia-500',
    quickIdeas: [
      { label: 'Hapus Background', prompt: '/removebackground' },
      { label: 'Foto Produk UMKM', prompt: '/productphoto /studio /hdrlook' },
      { label: 'Hapus Objek', prompt: '/removeobject /sharpenimage' },
    ],
    tools: [
      { id: 'komposisi', label: 'Hapus & Objek', shortLabel: 'Hapus', desc: 'Hapus BG, objek, teks', mode: 'skill', group: CATEGORY_LABEL_BY_ID['manipulasi-komposisi'], badge: 'AI', icon: <Layers className="h-4 w-4" /> },
      { id: 'umkm', label: 'Produk & UMKM', shortLabel: 'UMKM', desc: 'Studio produk & poster', mode: 'skill', group: CATEGORY_LABEL_BY_ID['produk-umkm'], badge: 'AI', icon: <ShoppingBag className="h-4 w-4" /> },
      { id: 'restorasi', label: 'Restorasi', shortLabel: 'Restorasi', desc: 'Foto buram & lama', mode: 'skill', group: CATEGORY_LABEL_BY_ID['koreksi-restorasi'], badge: 'AI', icon: <Wand2 className="h-4 w-4" /> },
      { id: 'cahaya', label: 'Cahaya & Warna', shortLabel: 'Cahaya', desc: 'Atmosfer & pencahayaan', mode: 'skill', group: CATEGORY_LABEL_BY_ID['cahaya-warna'], icon: <SunMedium className="h-4 w-4" /> },
      { id: 'adjust', label: 'Atur Manual', shortLabel: 'Manual', desc: 'Grading, histogram & cermin', mode: 'adjust', badge: 'Offline', icon: <SlidersHorizontal className="h-4 w-4" /> },
    ],
  },
  art: {
    title: 'Gaya Art Studio',
    subtitle: 'Ubah foto menjadi anime, render 3D, lukisan, atau film analog.',
    badge: 'Art & 3D',
    accent: 'bg-pink-500/15 text-pink-600 dark:text-pink-400 border-pink-500/35',
    spotlight: 'radial-gradient(circle at 50% 25%, rgba(236, 72, 153, 0.16), transparent 60%)',
    accentDot: 'bg-pink-500',
    quickIdeas: [
      { label: 'Gaya Ghibli', prompt: '/ghibli /watercolor' },
      { label: '3D Pixar', prompt: '/pixar /3drender' },
      { label: 'Kodak Vintage', prompt: '/kodak /filmgrain /vintage' },
    ],
    tools: [
      { id: 'seni', label: 'Seni & 3D/Anime', shortLabel: 'Seni', desc: 'Ghibli, Pixar, sketsa', mode: 'skill', group: CATEGORY_LABEL_BY_ID['seni-3d-anime'], badge: 'AI', icon: <Palette className="h-4 w-4" /> },
      { id: 'film', label: 'Film & Era', shortLabel: 'Film', desc: 'Analog, retro, vintage', mode: 'skill', group: CATEGORY_LABEL_BY_ID['film-era'], badge: 'AI', icon: <Film className="h-4 w-4" /> },
      { id: 'adjust', label: 'Atur Manual', shortLabel: 'Manual', desc: 'Grading, histogram & cermin', mode: 'adjust', badge: 'Offline', icon: <SlidersHorizontal className="h-4 w-4" /> },
    ],
  },
  clip: {
    title: 'Momen 1-Klik Studio',
    subtitle: 'Preset kilat, retouch potret natural, dan nuansa momen instan.',
    badge: 'Momen Instan',
    accent: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/35',
    spotlight: 'radial-gradient(circle at 50% 25%, rgba(16, 185, 129, 0.16), transparent 60%)',
    accentDot: 'bg-emerald-500',
    quickIdeas: [
      { label: 'Potret Halus', prompt: '/portrait /smoothskin /naturalglow' },
      { label: 'Senja Hangat', prompt: '/goldenhour /softfocus' },
      { label: 'Analog 90an', prompt: '/90s /polaroid /filmgrain' },
    ],
    tools: [
      { id: 'cepat', label: 'Preset Cepat', shortLabel: 'Preset', desc: '1-klik siap pakai', mode: 'cepat', badge: 'Kilat', icon: <Zap className="h-4 w-4" /> },
      { id: 'potret', label: 'Potret & Wajah', shortLabel: 'Potret', desc: 'Retouch natural', mode: 'skill', group: CATEGORY_LABEL_BY_ID['potret-wajah'], badge: 'AI', icon: <UserRound className="h-4 w-4" /> },
      { id: 'cahaya', label: 'Cahaya Momen', shortLabel: 'Cahaya', desc: 'Golden hour & hangat', mode: 'skill', group: CATEGORY_LABEL_BY_ID['cahaya-warna'], icon: <SunMedium className="h-4 w-4" /> },
      { id: 'film', label: 'Film Analog', shortLabel: 'Film', desc: 'Nuansa kenangan', mode: 'skill', group: CATEGORY_LABEL_BY_ID['film-era'], icon: <Film className="h-4 w-4" /> },
      { id: 'adjust', label: 'Atur Manual', shortLabel: 'Manual', desc: 'Grading, histogram & cermin', mode: 'adjust', badge: 'Offline', icon: <SlidersHorizontal className="h-4 w-4" /> },
    ],
  },
};

ROOM_META['remix-foto'] = ROOM_META['photo-remix'];
ROOM_META['gaya-art'] = ROOM_META['art'];
ROOM_META['momen'] = ROOM_META['clip'];

const GRAIN_SVG_URI =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E\")";

function normalizeSkillCode(code: string): string {
  return code.toLowerCase().replace(/^\/+/, '').trim();
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function countActiveAdjustments(adj: OfflineAdjustments, t: TransformState): number {
  let c = 0;
  if (adj.brightness !== 100) c += 1;
  if (adj.contrast !== 100) c += 1;
  if (adj.saturate !== 100) c += 1;
  if (adj.warmth !== 0) c += 1;
  if (adj.hue !== 0) c += 1;
  if (adj.blur !== 0) c += 1;
  if (adj.vignette !== 0) c += 1;
  if (adj.fade !== 0) c += 1;
  if (adj.grain !== 0) c += 1;
  if (t.flipX) c += 1;
  if (t.flipY) c += 1;
  if (t.rotateDeg !== 0) c += 1;
  return c;
}

function buildCssFilter(baseFilter: string, adj: OfflineAdjustments): string {
  const parts: string[] = [];
  if (baseFilter && baseFilter !== 'none') parts.push(baseFilter);
  if (adj.brightness !== 100) parts.push(`brightness(${adj.brightness}%)`);
  if (adj.contrast !== 100) parts.push(`contrast(${adj.contrast}%)`);
  if (adj.saturate !== 100) parts.push(`saturate(${adj.saturate}%)`);
  if (adj.warmth !== 0) parts.push(`sepia(${adj.warmth}%)`);
  if (adj.hue !== 0) parts.push(`hue-rotate(${adj.hue}deg)`);
  if (adj.blur !== 0) parts.push(`blur(${adj.blur}px)`);
  return parts.length > 0 ? parts.join(' ') : 'none';
}

function hasTransform(t: TransformState): boolean {
  return t.flipX || t.flipY || t.rotateDeg !== 0;
}

function buildCssTransform(t: TransformState): string {
  if (!hasTransform(t)) return 'none';
  return `rotate(${t.rotateDeg}deg) scale(${t.flipX ? -1 : 1}, ${t.flipY ? -1 : 1})`;
}

async function optimizeImageFile(file: File): Promise<{
  file: File;
  optimized: boolean;
  beforeText: string;
  afterText: string;
  width: number;
  height: number;
}> {
  const beforeText = formatBytes(file.size);
  const tempUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Decode gagal'));
      img.src = tempUrl;
    });
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    const maxEdge = 1920;
    const needsResize = Math.max(natW, natH) > maxEdge;
    const needsCompress = file.type !== 'image/gif' && (needsResize || file.size > 2.5 * 1024 * 1024);

    if (!needsCompress) {
      return { file, optimized: false, beforeText, afterText: beforeText, width: natW, height: natH };
    }

    const scale = needsResize ? maxEdge / Math.max(natW, natH) : 1;
    const targetW = Math.max(1, Math.round(natW * scale));
    const targetH = Math.max(1, Math.round(natH * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { file, optimized: false, beforeText, afterText: beforeText, width: natW, height: natH };
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);

    // Pertahankan transparansi PNG; foto JPEG/WebP dikompres efisien
    const outType = file.type === 'image/png' ? 'image/png' : file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
    const quality = outType === 'image/png' ? 1.0 : 0.9;
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, outType, quality));

    if (!blob || (!needsResize && blob.size >= file.size)) {
      return { file, optimized: false, beforeText, afterText: beforeText, width: natW, height: natH };
    }

    const nextFile = new File([blob], file.name, { type: outType });
    return {
      file: nextFile,
      optimized: true,
      beforeText,
      afterText: formatBytes(nextFile.size),
      width: targetW,
      height: targetH,
    };
  } catch {
    return { file, optimized: false, beforeText, afterText: beforeText, width: 0, height: 0 };
  } finally {
    URL.revokeObjectURL(tempUrl);
  }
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
  onClearResult?: () => void;
}

function RuleOfThirdsIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4">
      <rect x="1.5" y="1.5" width="13" height="13" rx="2" />
      <line x1="6" y1="2" x2="6" y2="14" />
      <line x1="10" y1="2" x2="10" y2="14" />
      <line x1="2" y1="6" x2="14" y2="6" />
      <line x1="2" y1="10" x2="14" y2="10" />
    </svg>
  );
}

function RuleOfThirdsOverlay() {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 grid grid-cols-3 grid-rows-3">
      {Array.from({ length: 9 }).map((_, idx) => (
        <div key={idx} className="border border-white/25 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.18)]" />
      ))}
    </div>
  );
}

function AtmosphericOverlays({ vignette, fade, grain }: { vignette: number; fade: number; grain: number }) {
  if (vignette === 0 && fade === 0 && grain === 0) return null;
  return (
    <>
      {fade > 0 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundColor: `rgba(28, 28, 36, ${(fade / 100) * 0.65})`,
            mixBlendMode: 'lighten',
          }}
        />
      )}
      {grain > 0 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: GRAIN_SVG_URI,
            backgroundSize: '180px 180px',
            opacity: (grain / 100) * 0.55,
            mixBlendMode: 'overlay',
          }}
        />
      )}
      {vignette > 0 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle, transparent 42%, rgba(0, 0, 0, ${vignette / 100}) 100%)`,
          }}
        />
      )}
    </>
  );
}

function LiveHistogram({ imageUrl, cssFilter }: { imageUrl: string | null; cssFilter: string }) {
  const [hist, setHist] = useState<{ luma: number[]; r: number[]; g: number[]; b: number[] } | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    if (!imageUrl) {
      queueMicrotask(() => {
        setHist(null);
        setUnavailable(false);
      });
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled) return;
        try {
          const w = 64;
          const h = 48;
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          const ctx = c.getContext('2d');
          if (!ctx) return;
          ctx.filter = cssFilter && cssFilter !== 'none' ? cssFilter : 'none';
          ctx.drawImage(img, 0, 0, w, h);
          const data = ctx.getImageData(0, 0, w, h).data;
          const bins = 32;
          const r = new Array<number>(bins).fill(0);
          const g = new Array<number>(bins).fill(0);
          const b = new Array<number>(bins).fill(0);
          const luma = new Array<number>(bins).fill(0);
          for (let i = 0; i < data.length; i += 4) {
            const rv = data[i];
            const gv = data[i + 1];
            const bv = data[i + 2];
            const lv = Math.min(255, Math.round(0.299 * rv + 0.587 * gv + 0.114 * bv));
            r[Math.min(bins - 1, rv >> 3)] += 1;
            g[Math.min(bins - 1, gv >> 3)] += 1;
            b[Math.min(bins - 1, bv >> 3)] += 1;
            luma[Math.min(bins - 1, lv >> 3)] += 1;
          }
          const maxVal = Math.max(1, ...luma, ...r, ...g, ...b);
          setHist({
            r: r.map((v) => v / maxVal),
            g: g.map((v) => v / maxVal),
            b: b.map((v) => v / maxVal),
            luma: luma.map((v) => v / maxVal),
          });
          setUnavailable(false);
        } catch {
          setHist(null);
          setUnavailable(true);
        }
      };
      img.onerror = () => {
        if (!cancelled) {
          setHist(null);
          setUnavailable(true);
        }
      };
      img.src = imageUrl;
    }, 90);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [imageUrl, cssFilter]);

  const toPoints = (arr: number[]) =>
    ['0,40', ...arr.map((v, i) => `${((i / (arr.length - 1)) * 128).toFixed(1)},${(40 - v * 36).toFixed(1)}`), '128,40'].join(' ');

  return (
    <div className="rounded-2xl border border-line bg-raised/60 p-3">
      <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-muted">
        <span>Histogram Live</span>
        <span>RGB · Luma</span>
      </div>
      {hist ? (
        <svg viewBox="0 0 128 40" className="h-12 w-full rounded-lg bg-slate-950 p-0.5">
          <polygon points={toPoints(hist.r)} fill="rgba(248,113,113,0.34)" />
          <polygon points={toPoints(hist.g)} fill="rgba(74,222,128,0.34)" />
          <polygon points={toPoints(hist.b)} fill="rgba(96,165,250,0.34)" />
          <polygon points={toPoints(hist.luma)} fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.65)" strokeWidth="0.6" />
        </svg>
      ) : (
        <div className="flex h-12 items-center justify-center rounded-lg border border-dashed border-line text-[10px] text-muted">
          {unavailable ? 'Histogram tersedia untuk foto lokal / CORS' : 'Unggah foto untuk melihat distribusi cahaya'}
        </div>
      )}
    </div>
  );
}

function BeforeAfter({
  before,
  after,
  beforeFilter,
  afterFilter,
  beforeTransform,
  afterTransform,
  showBeforeAtmosphere,
  showAfterAtmosphere,
  adj,
  peekOriginal,
}: {
  before: string | null;
  after: string;
  beforeFilter: string;
  afterFilter: string;
  beforeTransform: string;
  afterTransform: string;
  showBeforeAtmosphere: boolean;
  showAfterAtmosphere: boolean;
  adj: OfflineAdjustments;
  peekOriginal: boolean;
}) {
  const [pos, setPos] = useState(50);
  if (!before) {
    return (
      <div className="relative h-full w-full overflow-hidden">
        <img
          src={after}
          alt="Hasil Studio"
          style={{ filter: afterFilter, transform: afterTransform }}
          className="h-full w-full object-contain transition-[filter,transform] duration-150"
        />
        {showAfterAtmosphere && <AtmosphericOverlays vignette={adj.vignette} fade={adj.fade} grain={adj.grain} />}
      </div>
    );
  }
  return (
    <div className="relative h-full w-full select-none">
      <div className="absolute inset-0 overflow-hidden">
        <img
          src={before}
          alt="Sebelum"
          style={{ filter: peekOriginal ? 'none' : beforeFilter, transform: peekOriginal ? 'none' : beforeTransform }}
          className="h-full w-full object-contain transition-[filter,transform] duration-150"
        />
        {!peekOriginal && showBeforeAtmosphere && (
          <AtmosphericOverlays vignette={adj.vignette} fade={adj.fade} grain={adj.grain} />
        )}
      </div>
      {!peekOriginal && (
        <>
          <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 0 0 ${pos}%)` }}>
            <img
              src={after}
              alt="Sesudah"
              style={{ filter: afterFilter, transform: afterTransform }}
              className="h-full w-full object-contain transition-[filter,transform] duration-150"
            />
            {showAfterAtmosphere && (
              <AtmosphericOverlays vignette={adj.vignette} fade={adj.fade} grain={adj.grain} />
            )}
          </div>
          <div className="pointer-events-none absolute bottom-0 top-0 w-px bg-white/90 shadow" style={{ left: `${pos}%` }} />
          <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
            Sebelum
          </span>
          <span className="absolute right-3 top-3 rounded-full bg-accent px-2.5 py-1 text-[11px] font-semibold text-accent-ink shadow-sm">
            Sesudah
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={pos}
            onChange={(e) => setPos(Number(e.target.value))}
            aria-label="Geser perbandingan sebelum dan sesudah"
            className="absolute bottom-4 left-6 right-6 z-10 accent-[var(--accent)]"
          />
        </>
      )}
      {peekOriginal && (
        <span className="absolute left-3 top-3 rounded-full bg-black/75 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
          Tampilan Asli (Tahan)
        </span>
      )}
    </div>
  );
}

async function createSplitMirrorBlob(imageUrl: string, side: 'left' | 'right'): Promise<Blob> {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Gagal memuat gambar untuk efek cermin.'));
    img.src = imageUrl;
  });
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const half = Math.floor(w / 2);
  if (half < 2) throw new Error('Ukuran gambar terlalu kecil untuk efek cermin.');

  const canvas = document.createElement('canvas');
  canvas.width = half * 2;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak tersedia.');

  if (side === 'left') {
    ctx.drawImage(img, 0, 0, half, h, 0, 0, half, h);
    ctx.save();
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, 0, 0, half, h, 0, 0, half, h);
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(half, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, half, 0, half, h, 0, 0, half, h);
    ctx.restore();
    ctx.drawImage(img, half, 0, half, h, half, 0, half, h);
  }

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Gagal membuat efek cermin.'))), 'image/png', 1.0);
  });
}

async function buildExportBlob(options: {
  imageUrl: string;
  addWatermark: boolean;
  watermarkText: string;
  cssFilter: string;
  transform: TransformState;
  adj: OfflineAdjustments;
  applyAtmosphere: boolean;
  format: ExportFormat;
  quality: number;
  maxEdge: number;
}): Promise<Blob> {
  const {
    imageUrl,
    addWatermark,
    watermarkText,
    cssFilter,
    transform,
    adj,
    applyAtmosphere,
    format,
    quality,
    maxEdge,
  } = options;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Gagal memuat gambar untuk ekspor.'));
    img.src = imageUrl;
  });

  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const isRotatedSideways = transform.rotateDeg === 90 || transform.rotateDeg === 270;
  const baseW = isRotatedSideways ? srcH : srcW;
  const baseH = isRotatedSideways ? srcW : srcH;
  const scale = maxEdge > 0 && Math.max(baseW, baseH) > maxEdge ? maxEdge / Math.max(baseW, baseH) : 1;

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(baseW * scale));
  canvas.height = Math.max(1, Math.round(baseH * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak tersedia.');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.save();
  ctx.filter = cssFilter && cssFilter !== 'none' ? cssFilter : 'none';
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((transform.rotateDeg * Math.PI) / 180);
  ctx.scale((transform.flipX ? -1 : 1) * scale, (transform.flipY ? -1 : 1) * scale);
  ctx.drawImage(img, -srcW / 2, -srcH / 2, srcW, srcH);
  ctx.restore();

  if (applyAtmosphere) {
    if (adj.fade > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighten';
      ctx.fillStyle = `rgba(28, 28, 36, ${(adj.fade / 100) * 0.65})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }

    if (adj.grain > 0) {
      const tile = document.createElement('canvas');
      tile.width = 160;
      tile.height = 160;
      const tctx = tile.getContext('2d');
      if (tctx) {
        const imgData = tctx.createImageData(160, 160);
        const buf = imgData.data;
        const alpha = Math.round((adj.grain / 100) * 70);
        for (let i = 0; i < buf.length; i += 4) {
          const val = Math.floor(Math.random() * 255);
          buf[i] = val;
          buf[i + 1] = val;
          buf[i + 2] = val;
          buf[i + 3] = alpha;
        }
        tctx.putImageData(imgData, 0, 0);
        const pattern = ctx.createPattern(tile, 'repeat');
        if (pattern) {
          ctx.save();
          ctx.globalCompositeOperation = 'overlay';
          ctx.fillStyle = pattern;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.restore();
        }
      }
    }

    if (adj.vignette > 0) {
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const outerR = Math.hypot(cx, cy);
      const grad = ctx.createRadialGradient(cx, cy, outerR * 0.36, cx, cy, outerR);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(0,0,0,${adj.vignette / 100})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }

  if (addWatermark) {
    const fontSize = Math.max(15, Math.round(canvas.width * 0.022));
    const padX = Math.round(fontSize * 0.9);
    const padY = Math.round(fontSize * 0.65);
    const text = watermarkText.trim() || 'Made with TRISUMA STUDIO';
    ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
    const metrics = ctx.measureText(text);
    const boxW = metrics.width + padX * 1.4;
    const boxH = fontSize + padY * 1.2;
    const x = canvas.width - boxW - Math.round(canvas.width * 0.025);
    const y = canvas.height - boxH - Math.round(canvas.height * 0.025);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.beginPath();
    ctx.roundRect(x, y, boxW, boxH, boxH / 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + padX * 0.7, y + boxH / 2);
  }

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Gagal membuat file gambar.'))),
      format,
      format === 'image/png' ? 1.0 : Math.min(1, Math.max(0.6, quality / 100))
    );
  });
}

async function getCroppedImg(imageSrc: string, pixelCrop: Area, cssFilter: string): Promise<string> {
  const image = new Image();
  image.src = imageSrc;
  image.crossOrigin = 'anonymous';
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error('Gagal memuat gambar untuk dipotong.'));
  });
  const canvas = document.createElement('canvas');
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas gagal diinisialisasi.');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.filter = cssFilter;
  ctx.drawImage(image, pixelCrop.x, pixelCrop.y, pixelCrop.width, pixelCrop.height, 0, 0, pixelCrop.width, pixelCrop.height);
  return canvas.toDataURL('image/jpeg', 0.96);
}

export default function PhotoStudio({
  roomId = 'photo-remix',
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
  onClearResult,
}: PhotoStudioProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const localOfflineRef = useRef<string | null>(null);
  const sliderGestureRef = useRef<boolean>(false);

  const currentRoom = ROOM_META[roomId] ?? ROOM_META['photo-remix'];

  const [activeToolId, setActiveToolId] = useState<string | null>(null);
  const [previewFilter, setPreviewFilter] = useState('none');
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const [adj, setAdj] = useState<OfflineAdjustments>(DEFAULT_ADJ);
  const [activeOfflineId, setActiveOfflineId] = useState('asli');
  const [transform, setTransform] = useState<TransformState>(DEFAULT_TRANSFORM);

  const [historyPast, setHistoryPast] = useState<EditorSnapshot[]>([]);
  const [historyFuture, setHistoryFuture] = useState<EditorSnapshot[]>([]);

  const [editTarget, setEditTarget] = useState<EditTarget>('original');
  const [viewMode, setViewMode] = useState<CanvasViewMode>('compare');
  const [dismissedResultUrl, setDismissedResultUrl] = useState<string | null>(null);
  const [localOfflineUrl, setLocalOfflineUrl] = useState<string | null>(null);
  const [showProWorkbench, setShowProWorkbench] = useState(false);
  const [localBusy, setLocalBusy] = useState(false);

  const [zoom, setZoom] = useState<number>(1);
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [peekOriginal, setPeekOriginal] = useState<boolean>(false);
  const [fileMeta, setFileMeta] = useState<FileMeta | null>(null);

  const [showExportPanel, setShowExportPanel] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('image/png');
  const [exportQuality, setExportQuality] = useState<number>(92);
  const [exportMaxEdge, setExportMaxEdge] = useState<number>(0);
  const [addWatermark, setAddWatermark] = useState(true);
  const [watermarkText, setWatermarkText] = useState('Made with TRISUMA STUDIO');
  const [exporting, setExporting] = useState(false);
  const [sharedOk, setSharedOk] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showCrop, setShowCrop] = useState(false);

  const activeTool = currentRoom.tools.find((t) => t.id === activeToolId) ?? null;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const currentSnapshot = useMemo<EditorSnapshot>(
    () => ({
      adj,
      transform,
      previewFilter,
      activePresetId,
      activeOfflineId,
    }),
    [adj, transform, previewFilter, activePresetId, activeOfflineId]
  );

  const pushHistory = useCallback((snapshot: EditorSnapshot) => {
    setHistoryPast((prev) => [...prev.slice(-24), snapshot]);
    setHistoryFuture([]);
  }, []);

  const handleUndo = useCallback(() => {
    setHistoryPast((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setHistoryFuture((f) => [currentSnapshot, ...f.slice(0, 24)]);
      setAdj(last.adj);
      setTransform(last.transform);
      setPreviewFilter(last.previewFilter);
      setActivePresetId(last.activePresetId);
      setActiveOfflineId(last.activeOfflineId);
      showToast('Undo diterapkan');
      return prev.slice(0, -1);
    });
  }, [currentSnapshot, showToast]);

  const handleRedo = useCallback(() => {
    setHistoryFuture((prev) => {
      if (prev.length === 0) return prev;
      const [next, ...rest] = prev;
      setHistoryPast((p) => [...p.slice(-24), currentSnapshot]);
      setAdj(next.adj);
      setTransform(next.transform);
      setPreviewFilter(next.previewFilter);
      setActivePresetId(next.activePresetId);
      setActiveOfflineId(next.activeOfflineId);
      showToast('Redo diterapkan');
      return rest;
    });
  }, [currentSnapshot, showToast]);

  const clearLocalOffline = useCallback(() => {
    if (localOfflineRef.current) {
      URL.revokeObjectURL(localOfflineRef.current);
      localOfflineRef.current = null;
    }
    setLocalOfflineUrl(null);
  }, []);

  const processIncomingFile = useCallback(
    async (rawFile: File) => {
      if (!rawFile.type.startsWith('image/')) return;
      const opt = await optimizeImageFile(rawFile);
      setActivePresetId(null);
      setPreviewFilter('none');
      setAdj(DEFAULT_ADJ);
      setTransform(DEFAULT_TRANSFORM);
      setActiveOfflineId('asli');
      setHistoryPast([]);
      setHistoryFuture([]);
      setEditTarget('original');
      setViewMode('compare');
      setDismissedResultUrl(null);
      setZoom(1);
      setPeekOriginal(false);
      clearLocalOffline();
      setFileMeta({
        width: opt.width,
        height: opt.height,
        sizeText: opt.afterText,
        typeLabel: opt.file.type.replace('image/', '').toUpperCase(),
      });
      onPromptChange('');
      onFile(opt.file);
      showToast(
        opt.optimized
          ? `Foto dioptimalkan (${opt.beforeText} → ${opt.afterText}). Siap diedit!`
          : 'Foto siap diedit. Pilih modul atau preset!'
      );
    },
    [clearLocalOffline, onFile, onPromptChange, showToast]
  );

  useEffect(() => {
    queueMicrotask(() => {
      setActiveToolId(null);
      setShowExportPanel(false);
      setZoom(1);
      setPeekOriginal(false);
      clearLocalOffline();
    });
  }, [roomId, clearLocalOffline]);

  useEffect(() => {
    const resetGesture = () => {
      sliderGestureRef.current = false;
    };
    window.addEventListener('pointerup', resetGesture);
    return () => {
      window.removeEventListener('pointerup', resetGesture);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (localOfflineRef.current) URL.revokeObjectURL(localOfflineRef.current);
    };
  }, []);

  // Keyboard shortcuts profesional + Paste gambar langsung (Ctrl+V)
  useEffect(() => {
    const isTypingTarget = (el: EventTarget | null) => {
      if (!(el instanceof HTMLElement)) return false;
      return ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key === '\\') {
        setPeekOriginal(true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === '\\') setPeekOriginal(false);
    };

    const onPaste = (e: ClipboardEvent) => {
      if (isTypingTarget(e.target)) return;
      const items = Array.from(e.clipboardData?.items || []);
      const imgItem = items.find((it) => it.type.startsWith('image/'));
      const blob = imgItem?.getAsFile();
      if (blob) {
        e.preventDefault();
        void processIncomingFile(new File([blob], `clipboard-${Date.now()}.png`, { type: blob.type || 'image/png' }));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('paste', onPaste);
    };
  }, [handleUndo, handleRedo, processIncomingFile]);

  const visibleResultUrl = resultUrl && resultUrl !== dismissedResultUrl ? resultUrl : null;
  const effectiveResultUrl = localOfflineUrl ?? visibleResultUrl;
  const hasAnyImage = Boolean(previewUrl || effectiveResultUrl);
  const hasBothImages = Boolean(previewUrl && effectiveResultUrl);

  const effectiveEditTarget: EditTarget = !effectiveResultUrl
    ? 'original'
    : !previewUrl
    ? 'result'
    : editTarget;

  const combinedFilter = buildCssFilter(previewFilter, adj);
  const combinedTransform = buildCssTransform(transform);
  const activeAdjustCount = countActiveAdjustments(adj, transform);

  const beforeFilter = effectiveEditTarget === 'original' ? combinedFilter : 'none';
  const afterFilter = effectiveEditTarget === 'result' ? combinedFilter : 'none';
  const beforeTransform = effectiveEditTarget === 'original' ? combinedTransform : 'none';
  const afterTransform = effectiveEditTarget === 'result' ? combinedTransform : 'none';

  const exportTargetUrl =
    viewMode === 'original' && previewUrl
      ? previewUrl
      : viewMode === 'result' && effectiveResultUrl
      ? effectiveResultUrl
      : effectiveEditTarget === 'result' && effectiveResultUrl
      ? effectiveResultUrl
      : previewUrl || effectiveResultUrl;

  const exportAppliesEdits =
    (effectiveEditTarget === 'original' && exportTargetUrl === previewUrl) ||
    (effectiveEditTarget === 'result' && exportTargetUrl === effectiveResultUrl);

  const exportFilter = exportAppliesEdits ? combinedFilter : 'none';
  const exportTransform = exportAppliesEdits ? transform : DEFAULT_TRANSFORM;

  const histogramSourceUrl = effectiveEditTarget === 'result' && effectiveResultUrl ? effectiveResultUrl : previewUrl;
  const normalizedCodes = activeSkillCodes(prompt).map(normalizeSkillCode);
  const hasMirrorSkill = normalizedCodes.includes('mirrorimage');
  const isOnlyMirrorSkill = normalizedCodes.length === 1 && hasMirrorSkill;

  const updateAdjSlider = (key: keyof OfflineAdjustments, val: number) => {
    if (!sliderGestureRef.current) {
      pushHistory(currentSnapshot);
      sliderGestureRef.current = true;
    }
    setActiveOfflineId('custom');
    setAdj((prev) => ({ ...prev, [key]: val }));
  };

  const applyTransformChange = (updater: (p: TransformState) => TransformState) => {
    pushHistory(currentSnapshot);
    setTransform(updater);
  };

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void processIncomingFile(file);
  };

  const choosePreset = (p: StudioPreset) => {
    pushHistory(currentSnapshot);
    setActivePresetId(p.id);
    setPreviewFilter(p.filter);
    onPromptChange(p.prompt);
    if (p.ratio) onAspectRatioChange(p.ratio);
    showToast(`Preset "${p.label}" siap`);
  };

  const applyOfflinePreset = (id: string, label: string, nextAdj: OfflineAdjustments) => {
    pushHistory(currentSnapshot);
    setActiveOfflineId(id);
    setAdj(nextAdj);
    showToast(`Gaya "${label}" diterapkan ke ${effectiveEditTarget === 'original' ? 'Foto Asli' : 'Hasil AI'}`);
  };

  const handleDismissResult = () => {
    clearLocalOffline();
    if (resultUrl) setDismissedResultUrl(resultUrl);
    setEditTarget('original');
    setViewMode('original');
    onClearResult?.();
    showToast('Hasil dihapus. Kembali fokus ke Foto Asli.');
  };

  const handleApplySplitMirror = async (side: 'left' | 'right') => {
    const source =
      effectiveEditTarget === 'result' && visibleResultUrl
        ? visibleResultUrl
        : previewUrl || visibleResultUrl;
    if (!source || localBusy) {
      showToast('Unggah foto dulu untuk memakai Efek Cermin.');
      return;
    }
    setLocalBusy(true);
    try {
      const blob = await createSplitMirrorBlob(source, side);
      const nextUrl = URL.createObjectURL(blob);
      clearLocalOffline();
      localOfflineRef.current = nextUrl;
      setLocalOfflineUrl(nextUrl);
      setEditTarget('result');
      setViewMode('compare');
      showToast(
        side === 'left'
          ? 'Efek Cermin Kiri selesai offline (0 kuota)!'
          : 'Efek Cermin Kanan selesai offline (0 kuota)!'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal membuat efek cermin.');
    } finally {
      setLocalBusy(false);
    }
  };

  const handleExecuteClick = async () => {
    if (isOnlyMirrorSkill && previewUrl) {
      await handleApplySplitMirror('left');
      return;
    }
    clearLocalOffline();
    setDismissedResultUrl(null);
    setViewMode('compare');
    onExecute();
  };

  const handleReset = () => {
    setActivePresetId(null);
    setPreviewFilter('none');
    setAdj(DEFAULT_ADJ);
    setTransform(DEFAULT_TRANSFORM);
    setActiveOfflineId('asli');
    setHistoryPast([]);
    setHistoryFuture([]);
    setActiveToolId(null);
    setEditTarget('original');
    setViewMode('compare');
    setDismissedResultUrl(null);
    setZoom(1);
    setPeekOriginal(false);
    setFileMeta(null);
    clearLocalOffline();
    onReset();
    showToast('Kanvas direset bersih');
  };

  const handleDownload = async () => {
    if (!exportTargetUrl || exporting) return;
    setExporting(true);
    try {
      const ext = exportFormat === 'image/jpeg' ? 'jpg' : exportFormat === 'image/webp' ? 'webp' : 'png';
      const blob = await buildExportBlob({
        imageUrl: exportTargetUrl,
        addWatermark,
        watermarkText,
        cssFilter: exportFilter,
        transform: exportTransform,
        adj,
        applyAtmosphere: exportAppliesEdits,
        format: exportFormat,
        quality: exportQuality,
        maxEdge: exportMaxEdge,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `trisuma-studio-${Date.now()}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setShowExportPanel(false);
      showToast(`Foto ${ext.toUpperCase()} (${formatBytes(blob.size)}) berhasil diunduh!`);
    } catch {
      const a = document.createElement('a');
      a.href = exportTargetUrl;
      a.download = `trisuma-studio-${Date.now()}.png`;
      a.target = '_blank';
      a.click();
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    if (!exportTargetUrl || exporting) return;
    setExporting(true);
    try {
      const blob = await buildExportBlob({
        imageUrl: exportTargetUrl,
        addWatermark,
        watermarkText,
        cssFilter: exportFilter,
        transform: exportTransform,
        adj,
        applyAtmosphere: exportAppliesEdits,
        format: 'image/png',
        quality: 100,
        maxEdge: 1600,
      });
      const file = new File([blob], 'trisuma-studio.png', { type: 'image/png' });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: 'TRISUMA STUDIO', text: 'Hasil edit TRISUMA STUDIO', files: [file] });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setSharedOk(true);
        showToast('Tautan disalin');
        setTimeout(() => setSharedOk(false), 1800);
      }
    } catch {
      // ignore
    } finally {
      setExporting(false);
    }
  };

  const handleSelectTarget = (target: EditTarget) => {
    setEditTarget(target);
    if (hasBothImages) {
      if (target === 'original' && viewMode === 'result') setViewMode('original');
      if (target === 'result' && viewMode === 'original') setViewMode('result');
    }
  };

  return (
    <div className="space-y-4">
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-20 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-line bg-surface/95 px-4 py-2 text-xs font-semibold text-ink shadow-xl backdrop-blur"
        >
          <Sparkles className="h-3.5 w-3.5 text-accent" />
          <span>{toast}</span>
        </div>
      )}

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

      {/* TOP COMMAND BAR — Identitas Unik Room + Aksi Ekspor Pro */}
      <div className="studio-card-pro relative flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface/95 px-4 py-3 shadow-sm backdrop-blur-md">
        <div className="flex items-center gap-3">
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${currentRoom.accent}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${currentRoom.accentDot}`} />
            {currentRoom.badge}
          </span>
          <div>
            <h2 className="text-sm font-extrabold leading-tight text-ink">{currentRoom.title}</h2>
            <p className="text-[11px] text-muted">{currentRoom.subtitle}</p>
          </div>
        </div>

        {hasAnyImage && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="rounded-full border border-line bg-raised px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-accent"
            >
              Ganti Foto
            </button>
            <button
              type="button"
              onClick={() => setShowCrop(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-raised px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-accent"
            >
              <Scissors className="h-3.5 w-3.5" /> Potong
            </button>
            <button
              type="button"
              onClick={() => void handleShare()}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-raised px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-accent disabled:opacity-50"
            >
              {sharedOk ? <Check className="h-3.5 w-3.5 text-accent" /> : <Share2 className="h-3.5 w-3.5" />}
              {sharedOk ? 'Disalin' : 'Bagikan'}
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowExportPanel((v) => !v)}
                disabled={exporting}
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 text-xs font-bold text-accent-ink shadow-md transition hover:opacity-90 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                {exporting ? 'Menyiapkan...' : 'Unduh HD'}
              </button>

              {showExportPanel && (
                <div className="absolute right-0 top-11 z-40 w-72 space-y-3 rounded-2xl border border-line bg-surface p-4 shadow-2xl">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-ink">Pengaturan Ekspor Pro</span>
                    <button
                      type="button"
                      onClick={() => setShowExportPanel(false)}
                      className="text-muted hover:text-ink"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted">Format File</span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: 'image/png', label: 'PNG' },
                          { id: 'image/jpeg', label: 'JPG' },
                          { id: 'image/webp', label: 'WEBP' },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setExportFormat(f.id)}
                          className={`rounded-lg border py-1.5 text-[11px] font-bold transition ${
                            exportFormat === f.id
                              ? 'border-accent bg-accent text-accent-ink'
                              : 'border-line bg-raised text-ink hover:border-muted'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted">Resolusi</span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { v: 0, label: 'Asli' },
                          { v: 1600, label: '1600px' },
                          { v: 1080, label: '1080px' },
                        ] as const
                      ).map((res) => (
                        <button
                          key={res.v}
                          type="button"
                          onClick={() => setExportMaxEdge(res.v)}
                          className={`rounded-lg border py-1.5 text-[11px] font-semibold transition ${
                            exportMaxEdge === res.v
                              ? 'border-accent bg-accent/15 text-accent'
                              : 'border-line bg-raised text-ink hover:border-muted'
                          }`}
                        >
                          {res.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {exportFormat !== 'image/png' && (
                    <label className="block space-y-1 text-[11px] text-muted">
                      <div className="flex justify-between">
                        <span>Kualitas Kompresi</span>
                        <span className="font-bold text-ink">{exportQuality}%</span>
                      </div>
                      <input
                        type="range"
                        min={65}
                        max={100}
                        value={exportQuality}
                        onChange={(e) => setExportQuality(Number(e.target.value))}
                        className="w-full accent-[var(--accent)]"
                      />
                    </label>
                  )}

                  <div className="space-y-2 border-t border-line pt-2.5">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                      <input
                        type="checkbox"
                        checked={addWatermark}
                        onChange={(e) => setAddWatermark(e.target.checked)}
                        className="accent-[var(--accent)]"
                      />
                      <span>Pasang Watermark / Merek</span>
                    </label>
                    {addWatermark && (
                      <input
                        type="text"
                        value={watermarkText}
                        onChange={(e) => setWatermarkText(e.target.value)}
                        placeholder="Nama Brand / Studio..."
                        className="w-full rounded-xl border border-line bg-raised px-3 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
                      />
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleDownload()}
                    disabled={exporting}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-accent py-2 text-xs font-bold text-accent-ink shadow-sm transition hover:opacity-90 disabled:opacity-50"
                  >
                    {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                    Simpan File Sekarang
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* WORKSPACE UTAMA */}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_370px]">
        {/* KOLOM KIRI: MEJA KANVAS STUDIO + FILMSTRIP + UTILITY DOCK */}
        <div className="space-y-3">
          {hasBothImages && (
            <div className="studio-card-pro flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface/95 px-3 py-2 text-xs backdrop-blur-md">
              <div className="flex items-center gap-1 rounded-xl bg-raised p-1">
                <span className="inline-flex items-center gap-1 px-2 text-[10px] font-semibold text-muted">
                  <Eye className="h-3 w-3" /> Lihat:
                </span>
                {(
                  [
                    { id: 'original', label: 'Foto Asli' },
                    { id: 'compare', label: 'Bandingkan' },
                    { id: 'result', label: 'Hasil AI' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setViewMode(m.id)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                      viewMode === m.id
                        ? 'bg-accent text-accent-ink shadow-sm'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <span className="hidden rounded-full border border-line bg-raised px-2.5 py-1 text-[10px] font-medium text-muted sm:inline-flex">
                  Target slider:{' '}
                  <strong className="ml-1 text-ink">
                    {effectiveEditTarget === 'original' ? 'Foto Asli' : 'Hasil AI'}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={handleDismissResult}
                  className="inline-flex items-center gap-1 rounded-lg border border-danger/30 bg-danger/10 px-2.5 py-1 text-[11px] font-semibold text-danger transition hover:bg-danger/20"
                >
                  <Trash2 className="h-3 w-3" />
                  Hapus Hasil
                </button>
              </div>
            </div>
          )}

          {/* KANVAS STUDIO — Tidak Lagi Polos! */}
          <div
            className={`studio-card-pro relative h-[430px] overflow-hidden rounded-3xl border bg-surface shadow-inner transition lg:h-[510px] ${
              dragOver ? 'border-accent ring-2 ring-accent/30' : 'border-line'
            }`}
            style={{ backgroundImage: currentRoom.spotlight }}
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
            {/* Latar Studio Grid Halus & Tanda Sudut Viewfinder */}
            <div
              className="pointer-events-none absolute inset-0 opacity-35"
              style={{
                backgroundImage:
                  'radial-gradient(var(--line) 1px, transparent 1px)',
                backgroundSize: '22px 22px',
              }}
            />
            <div className="pointer-events-none absolute left-4 top-4 h-5 w-5 rounded-tl-lg border-l-2 border-t-2 border-muted/35" />
            <div className="pointer-events-none absolute right-4 top-4 h-5 w-5 rounded-tr-lg border-r-2 border-t-2 border-muted/35" />
            <div className="pointer-events-none absolute bottom-4 left-4 h-5 w-5 rounded-bl-lg border-b-2 border-l-2 border-muted/35" />
            <div className="pointer-events-none absolute bottom-4 right-4 h-5 w-5 rounded-br-lg border-b-2 border-r-2 border-muted/35" />

            <div className="relative flex h-full w-full items-center justify-center overflow-auto">
              {hasBothImages && viewMode === 'compare' && effectiveResultUrl ? (
                <div
                  className="relative h-full w-full transition-transform duration-150"
                  style={{ transform: zoom === 1 ? 'none' : `scale(${zoom})`, transformOrigin: 'center center' }}
                >
                  <BeforeAfter
                    key={effectiveResultUrl}
                    before={previewUrl}
                    after={effectiveResultUrl}
                    beforeFilter={beforeFilter}
                    afterFilter={afterFilter}
                    beforeTransform={beforeTransform}
                    afterTransform={afterTransform}
                    showBeforeAtmosphere={effectiveEditTarget === 'original'}
                    showAfterAtmosphere={effectiveEditTarget === 'result'}
                    adj={adj}
                    peekOriginal={peekOriginal}
                  />
                  {showGrid && <RuleOfThirdsOverlay />}
                </div>
              ) : hasBothImages && viewMode === 'original' && previewUrl ? (
                <div className="relative flex h-full w-full items-center justify-center p-5">
                  <div
                    className="relative inline-flex max-h-full max-w-full overflow-hidden rounded-xl shadow-2xl transition-transform duration-150"
                    style={{ transform: zoom === 1 ? 'none' : `scale(${zoom})`, transformOrigin: 'center center' }}
                  >
                    <img
                      src={previewUrl}
                      alt="Foto Asli"
                      style={{
                        filter: peekOriginal ? 'none' : beforeFilter,
                        transform: peekOriginal ? 'none' : beforeTransform,
                      }}
                      className="block max-h-[460px] max-w-full object-contain transition-[filter,transform] duration-150"
                    />
                    {!peekOriginal && effectiveEditTarget === 'original' && (
                      <AtmosphericOverlays vignette={adj.vignette} fade={adj.fade} grain={adj.grain} />
                    )}
                    {showGrid && <RuleOfThirdsOverlay />}
                  </div>
                  <span className="absolute left-4 top-4 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                    {peekOriginal ? 'Tampilan Asli (Tahan)' : 'Foto Asli'}
                  </span>
                </div>
              ) : effectiveResultUrl ? (
                <div className="relative flex h-full w-full items-center justify-center p-5">
                  <div
                    className="relative inline-flex max-h-full max-w-full overflow-hidden rounded-xl shadow-2xl transition-transform duration-150"
                    style={{ transform: zoom === 1 ? 'none' : `scale(${zoom})`, transformOrigin: 'center center' }}
                  >
                    <img
                      src={effectiveResultUrl}
                      alt="Hasil Studio"
                      style={{
                        filter: peekOriginal ? 'none' : afterFilter,
                        transform: peekOriginal ? 'none' : afterTransform,
                      }}
                      className="block max-h-[460px] max-w-full object-contain transition-[filter,transform] duration-150"
                    />
                    {!peekOriginal && effectiveEditTarget === 'result' && (
                      <AtmosphericOverlays vignette={adj.vignette} fade={adj.fade} grain={adj.grain} />
                    )}
                    {showGrid && <RuleOfThirdsOverlay />}
                  </div>
                  <span className="absolute left-4 top-4 rounded-full bg-accent px-2.5 py-1 text-[11px] font-semibold text-accent-ink shadow-sm">
                    {localOfflineUrl ? 'Hasil Offline' : 'Hasil AI'}
                  </span>
                </div>
              ) : previewUrl ? (
                <div className="relative flex h-full w-full items-center justify-center p-5">
                  <div
                    className="relative inline-flex max-h-full max-w-full overflow-hidden rounded-xl shadow-2xl transition-transform duration-150"
                    style={{ transform: zoom === 1 ? 'none' : `scale(${zoom})`, transformOrigin: 'center center' }}
                  >
                    <img
                      src={previewUrl}
                      alt="Foto referensi"
                      style={{
                        filter: peekOriginal ? 'none' : combinedFilter,
                        transform: peekOriginal ? 'none' : combinedTransform,
                      }}
                      className="block max-h-[460px] max-w-full object-contain transition-[filter,transform] duration-150"
                    />
                    {!peekOriginal && (
                      <AtmosphericOverlays vignette={adj.vignette} fade={adj.fade} grain={adj.grain} />
                    )}
                    {showGrid && <RuleOfThirdsOverlay />}
                  </div>
                  {peekOriginal && (
                    <span className="absolute left-4 top-4 rounded-full bg-black/75 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                      Tampilan Asli (Tahan)
                    </span>
                  )}
                </div>
              ) : (
                /* EMPTY STATE MEJA KERJA PRO (ELEGAN & INTERAKTIF) */
                <div className="relative z-10 flex w-full max-w-lg flex-col items-center gap-5 px-6 text-center">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="group flex w-full flex-col items-center gap-3 rounded-3xl border border-dashed border-line bg-surface/85 px-6 py-8 shadow-xl backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:border-accent"
                  >
                    <span className={`grid h-16 w-16 place-items-center rounded-2xl border shadow-md transition group-hover:scale-105 ${currentRoom.accent}`}>
                      <Upload className="h-7 w-7" />
                    </span>
                    <div className="space-y-1">
                      <p className="text-base font-extrabold text-ink">Unggah atau Seret Foto ke Meja Studio</p>
                      <p className="text-xs text-muted">
                        Mendukung <span className="font-semibold text-ink">JPG · PNG · WEBP</span> — otomatis dioptimalkan untuk proses kilat.
                      </p>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-bold text-accent-ink shadow-sm">
                        <Upload className="h-3.5 w-3.5" /> Pilih Foto
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-raised px-3 py-2 text-[11px] font-medium text-muted">
                        <ClipboardPaste className="h-3.5 w-3.5" /> atau Paste Ctrl+V
                      </span>
                    </div>
                  </button>

                  {/* Quick-Start Sesuai Identitas Room (Bukan Duplikat Panel Kanan!) */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-muted">
                      Inspirasi Cepat · {currentRoom.title}
                    </span>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {currentRoom.quickIdeas.map((idea) => (
                        <button
                          key={idea.label}
                          type="button"
                          onClick={() => {
                            onPromptChange(idea.prompt);
                            showToast(`Template "${idea.label}" dimuat — silakan unggah foto!`);
                          }}
                          className="rounded-full border border-line bg-surface/90 px-3 py-1.5 text-[11px] font-semibold text-ink shadow-sm backdrop-blur transition hover:border-accent hover:text-accent"
                        >
                          ✦ {idea.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <MagicProcessingOverlay active={isExecuting || localBusy} />
          </div>

          {/* LIVE FILMSTRIP PRESET (Hanya Muncul Saat Foto Ada — 1 Klik Tanpa Kuota!) */}
          {hasAnyImage && (
            <div className="studio-card-pro flex items-center gap-2 overflow-x-auto rounded-2xl border border-line bg-surface/95 px-3 py-2.5 backdrop-blur-md">
              <span className="shrink-0 pr-1 text-[10px] font-bold uppercase tracking-wider text-muted">
                Filter Kilat
              </span>
              {OFFLINE_QUICK_PRESETS.map((qp) => {
                const thumbSrc = histogramSourceUrl || previewUrl || effectiveResultUrl;
                const active = activeOfflineId === qp.id;
                return (
                  <button
                    key={qp.id}
                    type="button"
                    onClick={() => applyOfflinePreset(qp.id, qp.label, qp.adj)}
                    className={`group flex shrink-0 flex-col items-center gap-1 rounded-xl border p-1 transition ${
                      active
                        ? 'border-accent bg-accent/10 shadow-sm'
                        : 'border-line bg-raised/50 hover:border-muted'
                    }`}
                  >
                    <div className="relative h-10 w-14 overflow-hidden rounded-lg bg-slate-900">
                      {thumbSrc && (
                        <img
                          src={thumbSrc}
                          alt={qp.label}
                          style={{ filter: buildCssFilter('none', qp.adj) }}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                    <span className={`text-[10px] font-semibold ${active ? 'text-accent' : 'text-ink'}`}>
                      {qp.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* PRO CANVAS UTILITY BAR (Pengganti Tombol Duplikat!) */}
          <div className="studio-card-pro flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface/95 px-3 py-2 text-xs backdrop-blur-md">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleUndo}
                disabled={historyPast.length === 0}
                title="Undo (Ctrl+Z)"
                aria-label="Undo"
                className="rounded-lg border border-line bg-raised p-1.5 text-ink transition hover:border-accent disabled:opacity-35"
              >
                <Undo2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={historyFuture.length === 0}
                title="Redo (Ctrl+Y)"
                aria-label="Redo"
                className="rounded-lg border border-line bg-raised p-1.5 text-ink transition hover:border-accent disabled:opacity-35"
              >
                <Redo2 className="h-3.5 w-3.5" />
              </button>
              <div className="mx-1 h-4 w-px bg-line" />
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                disabled={!hasAnyImage}
                title="Perkecil"
                aria-label="Perkecil zoom"
                className="rounded-lg border border-line bg-raised p-1.5 text-ink transition hover:border-accent disabled:opacity-35"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                disabled={!hasAnyImage}
                className="min-w-[46px] rounded-lg border border-line bg-raised px-2 py-1 text-[11px] font-bold text-ink transition hover:border-accent disabled:opacity-35"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                disabled={!hasAnyImage}
                title="Perbesar"
                aria-label="Perbesar zoom"
                className="rounded-lg border border-line bg-raised p-1.5 text-ink transition hover:border-accent disabled:opacity-35"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <div className="mx-1 h-4 w-px bg-line" />
              <button
                type="button"
                onClick={() => setShowGrid((g) => !g)}
                disabled={!hasAnyImage}
                title="Grid Komposisi 3x3"
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition disabled:opacity-35 ${
                  showGrid
                    ? 'border-accent bg-accent text-accent-ink'
                    : 'border-line bg-raised text-ink hover:border-accent'
                }`}
              >
                <RuleOfThirdsIcon />
                <span className="hidden sm:inline">Grid</span>
              </button>
              <button
                type="button"
                disabled={!hasAnyImage}
                onPointerDown={() => setPeekOriginal(true)}
                onPointerUp={() => setPeekOriginal(false)}
                onPointerLeave={() => setPeekOriginal(false)}
                title="Tahan untuk lihat foto asli (tombol \)"
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition disabled:opacity-35 ${
                  peekOriginal
                    ? 'border-accent bg-accent text-accent-ink'
                    : 'border-line bg-raised text-ink hover:border-accent'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Tahan Asli</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-[10px] font-medium text-muted">
              {activeAdjustCount > 0 && (
                <span className="rounded-full border border-accent/30 bg-accent/10 px-2 py-0.5 font-bold text-accent">
                  {activeAdjustCount} penyesuaian
                </span>
              )}
              {fileMeta && fileMeta.width > 0 ? (
                <span>
                  {fileMeta.width}×{fileMeta.height}px · {fileMeta.sizeText} · {fileMeta.typeLabel}
                </span>
              ) : (
                <span className="hidden sm:inline">Shortcut: Ctrl+Z Undo · Ctrl+V Paste · \ Lihat Asli</span>
              )}
            </div>
          </div>
        </div>

        {/* PANEL KANAN: INSPEKTOR ALAT TUNGGAL (RAPI & CEPAT) */}
        <div className="studio-card-pro flex h-[600px] flex-col overflow-hidden rounded-3xl border border-line bg-surface/95 text-ink shadow-sm backdrop-blur-md">
          <div className="shrink-0 border-b border-line bg-raised/40 px-4 py-3">
            {activeTool ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setActiveToolId(null)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-ink transition hover:text-accent"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>{activeTool.label}</span>
                  </button>
                  {activeTool.badge && (
                    <span className="rounded-full border border-line bg-surface px-2 py-0.5 text-[10px] font-bold text-muted">
                      {activeTool.badge}
                    </span>
                  )}
                </div>
                {/* Rail Ikon Cepat untuk pindah kategori dalam 1 klik */}
                <div className="flex gap-1 overflow-x-auto pb-0.5">
                  {currentRoom.tools.map((tool) => {
                    const selected = activeToolId === tool.id;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => setActiveToolId(tool.id)}
                        title={tool.label}
                        className={`flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-semibold transition ${
                          selected
                            ? 'border-accent bg-accent text-accent-ink'
                            : 'border-line bg-surface text-muted hover:text-ink'
                        }`}
                      >
                        {tool.icon}
                        <span>{tool.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-ink">
                  Inspektor Alat
                </span>
                <span className="rounded-full border border-line bg-surface px-2.5 py-0.5 text-[10px] font-semibold text-muted">
                  {currentRoom.tools.length} Modul
                </span>
              </div>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {/* MENU MODUL UTAMA */}
            {!activeTool && (
              <div className="space-y-3">
                <p className="text-xs leading-relaxed text-muted">
                  Pilih salah satu modul di bawah untuk membuka skill AI atau alat grading offline tanpa memenuhi layar.
                </p>
                <div className="grid grid-cols-1 gap-2.5">
                  {currentRoom.tools.map((tool) => (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => setActiveToolId(tool.id)}
                      className="group flex items-center gap-3 rounded-2xl border border-line bg-raised/50 p-3.5 text-left transition duration-150 hover:-translate-y-0.5 hover:border-accent/60 hover:bg-raised hover:shadow-md"
                    >
                      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border shadow-sm transition group-hover:scale-105 ${currentRoom.accent}`}>
                        {tool.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-ink">{tool.label}</span>
                          {tool.badge && (
                            <span className="rounded-full border border-line bg-surface px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-muted">
                              {tool.badge}
                            </span>
                          )}
                        </div>
                        <div className="truncate text-[11px] text-muted">{tool.desc}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* DAFTAR SKILL */}
            {activeTool?.mode === 'skill' && activeTool.group && (
              <SkillPicker
                selectedCodes={activeSkillCodes(prompt)}
                onToggle={(code) => onPromptChange(togglePromptSkill(prompt, code))}
                allowedGroups={[activeTool.group]}
                defaultGroup={activeTool.group}
                showAllTab={false}
              />
            )}

            {/* PRESET CEPAT */}
            {activeTool?.mode === 'cepat' && (
              <div className="space-y-4">
                {PRESET_GROUPS.map((group) => (
                  <div key={group} className="space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">{group}</div>
                    <div className="grid grid-cols-2 gap-2">
                      {STUDIO_PRESETS.filter((p) => p.group === group).map((p) => {
                        const active = activePresetId === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => choosePreset(p)}
                            className={`overflow-hidden rounded-xl border text-left transition ${
                              active ? 'border-accent ring-1 ring-accent/30' : 'border-line hover:border-muted'
                            }`}
                          >
                            <div className="relative aspect-[4/3] bg-raised">
                              {previewUrl && (
                                <img src={previewUrl} alt="" style={{ filter: p.filter }} className="absolute inset-0 h-full w-full object-cover" />
                              )}
                            </div>
                            <div className="truncate bg-surface px-2 py-1.5 text-[11px] font-medium text-ink">{p.label}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* PROMPT BEBAS */}
            {activeTool?.mode === 'prompt' && (
              <div className="space-y-2.5">
                <textarea
                  value={prompt}
                  onChange={(e) => onPromptChange(e.target.value)}
                  rows={10}
                  placeholder="Tulis instruksi edit, atau pakai kode skill seperti /goldenhour /removebackground"
                  className="w-full resize-none rounded-2xl border border-line bg-raised p-3.5 text-sm text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                />
                <p className="text-[11px] text-muted">
                  Tulis kalimat biasa, skill yang cocok akan aktif otomatis.
                </p>
              </div>
            )}

            {/* ATUR MANUAL PRO (HISTOGRAM + 9 SLIDER + TRANSFORM/CERMIN OFFLINE) */}
            {activeTool?.mode === 'adjust' && (
              <div className="space-y-4">
                {hasBothImages && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted">
                      Target Perubahan Manual
                    </span>
                    <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-line bg-raised p-1">
                      <button
                        type="button"
                        onClick={() => handleSelectTarget('original')}
                        className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                          effectiveEditTarget === 'original'
                            ? 'bg-accent text-accent-ink shadow-sm'
                            : 'text-muted hover:text-ink'
                        }`}
                      >
                        Foto Asli
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectTarget('result')}
                        className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                          effectiveEditTarget === 'result'
                            ? 'bg-accent text-accent-ink shadow-sm'
                            : 'text-muted hover:text-ink'
                        }`}
                      >
                        Hasil AI
                      </button>
                    </div>
                  </div>
                )}

                <LiveHistogram imageUrl={histogramSourceUrl} cssFilter={combinedFilter} />

                <div className="space-y-3 rounded-2xl border border-line bg-raised/60 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-ink">Cahaya &amp; Warna</span>
                    {activeAdjustCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          pushHistory(currentSnapshot);
                          setAdj(DEFAULT_ADJ);
                          setActiveOfflineId('asli');
                        }}
                        className="text-[10px] font-semibold text-accent hover:underline"
                      >
                        Reset Warna
                      </button>
                    )}
                  </div>
                  {(
                    [
                      { key: 'brightness', label: 'Kecerahan', min: 50, max: 150, unit: '%' },
                      { key: 'contrast', label: 'Kontras', min: 50, max: 170, unit: '%' },
                      { key: 'saturate', label: 'Saturasi', min: 0, max: 200, unit: '%' },
                      { key: 'warmth', label: 'Hangat', min: 0, max: 80, unit: '%' },
                      { key: 'hue', label: 'Nuansa (Hue)', min: -180, max: 180, unit: '°' },
                    ] as const
                  ).map((item) => (
                    <label key={item.key} className="block space-y-1 text-xs text-muted">
                      <div className="flex justify-between">
                        <span>{item.label}</span>
                        <span className="font-semibold text-ink">
                          {adj[item.key]}
                          {item.unit}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={item.min}
                        max={item.max}
                        value={adj[item.key]}
                        onChange={(e) => updateAdjSlider(item.key, Number(e.target.value))}
                        className="w-full accent-[var(--accent)]"
                      />
                    </label>
                  ))}
                </div>

                <div className="space-y-3 rounded-2xl border border-line bg-raised/60 p-3.5">
                  <span className="block text-[11px] font-bold text-ink">Lensa &amp; Atmosfer</span>
                  {(
                    [
                      { key: 'blur', label: 'Soft Focus / Blur', min: 0, max: 8, step: 0.5, unit: 'px' },
                      { key: 'vignette', label: 'Vignette', min: 0, max: 80, step: 1, unit: '%' },
                      { key: 'fade', label: 'Matte Fade', min: 0, max: 50, step: 1, unit: '%' },
                      { key: 'grain', label: 'Film Grain', min: 0, max: 60, step: 1, unit: '%' },
                    ] as const
                  ).map((item) => (
                    <label key={item.key} className="block space-y-1 text-xs text-muted">
                      <div className="flex justify-between">
                        <span>{item.label}</span>
                        <span className="font-semibold text-ink">
                          {adj[item.key]}
                          {item.unit}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={item.min}
                        max={item.max}
                        step={item.step}
                        value={adj[item.key]}
                        onChange={(e) => updateAdjSlider(item.key, Number(e.target.value))}
                        className="w-full accent-[var(--accent)]"
                      />
                    </label>
                  ))}
                </div>

                {/* TRANSFORM & EFEK CERMIN OFFLINE */}
                <div className="space-y-2.5 rounded-2xl border border-line bg-raised/60 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-ink">Putar &amp; Cermin (Offline)</span>
                    {hasTransform(transform) && (
                      <button
                        type="button"
                        onClick={() => applyTransformChange(() => DEFAULT_TRANSFORM)}
                        className="text-[10px] font-semibold text-accent hover:underline"
                      >
                        Reset Posisi
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyTransformChange((p) => ({ ...p, flipX: !p.flipX }))}
                      className={`flex flex-col items-center gap-1 rounded-xl border py-2 text-[10px] font-semibold transition ${
                        transform.flipX
                          ? 'border-accent bg-accent/15 text-accent'
                          : 'border-line bg-surface text-ink hover:border-muted'
                      }`}
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" />
                      <span>Balik H</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => applyTransformChange((p) => ({ ...p, flipY: !p.flipY }))}
                      className={`flex flex-col items-center gap-1 rounded-xl border py-2 text-[10px] font-semibold transition ${
                        transform.flipY
                          ? 'border-accent bg-accent/15 text-accent'
                          : 'border-line bg-surface text-ink hover:border-muted'
                      }`}
                    >
                      <ArrowUpDown className="h-3.5 w-3.5" />
                      <span>Balik V</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        applyTransformChange((p) => ({
                          ...p,
                          rotateDeg: ((p.rotateDeg + 90) % 360) as 0 | 90 | 180 | 270,
                        }))
                      }
                      className={`flex flex-col items-center gap-1 rounded-xl border py-2 text-[10px] font-semibold transition ${
                        transform.rotateDeg !== 0
                          ? 'border-accent bg-accent/15 text-accent'
                          : 'border-line bg-surface text-ink hover:border-muted'
                      }`}
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      <span>{transform.rotateDeg}°</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <button
                      type="button"
                      disabled={(!previewUrl && !visibleResultUrl) || localBusy}
                      onClick={() => void handleApplySplitMirror('left')}
                      className="rounded-xl border border-line bg-surface px-2.5 py-2 text-[11px] font-semibold text-ink transition hover:border-accent hover:text-accent disabled:opacity-40"
                    >
                      Cermin Kiri
                    </button>
                    <button
                      type="button"
                      disabled={(!previewUrl && !visibleResultUrl) || localBusy}
                      onClick={() => void handleApplySplitMirror('right')}
                      className="rounded-xl border border-line bg-surface px-2.5 py-2 text-[11px] font-semibold text-ink transition hover:border-accent hover:text-accent disabled:opacity-40"
                    >
                      Cermin Kanan
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* FOOTER EKSEKUSI */}
          <div className="shrink-0 space-y-2.5 border-t border-line bg-raised/30 p-4">
            {hasMirrorSkill && previewUrl && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-accent/30 bg-accent/10 px-3 py-2 text-[11px]">
                <span className="text-ink">
                  {isOnlyMirrorSkill
                    ? 'Efek Cermin siap jalan offline (0 kuota).'
                    : 'Efek Cermin tersedia offline:'}
                </span>
                <button
                  type="button"
                  onClick={() => void handleApplySplitMirror('left')}
                  disabled={localBusy}
                  className="shrink-0 rounded-lg bg-accent px-2.5 py-1 text-[10px] font-bold text-accent-ink hover:opacity-90"
                >
                  Cermin Instan
                </button>
              </div>
            )}

            {(matchedNames.length > 0 || droppedNames.length > 0) && (
              <p className="text-[11px] leading-relaxed text-muted">
                {matchedNames.length > 0 && (
                  <>
                    Skill aktif: <span className="font-semibold text-ink">{matchedNames.join(', ')}</span>.{' '}
                  </>
                )}
                {droppedNames.length > 0 && (
                  <span className="text-warn">Diabaikan: {droppedNames.join(', ')}.</span>
                )}
              </p>
            )}

            <div className="flex items-center gap-2">
              <select
                value={aspectRatio}
                onChange={(e) => onAspectRatioChange(e.target.value)}
                aria-label="Rasio gambar"
                className="rounded-xl border border-line bg-surface px-2.5 py-2.5 text-xs font-medium text-ink"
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
                className="rounded-xl border border-line bg-surface p-2.5 text-muted transition hover:text-ink"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => void handleExecuteClick()}
                disabled={isExecuting || localBusy || !prompt.trim()}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-bold text-accent-ink shadow-md transition hover:opacity-90 disabled:opacity-40"
              >
                {isExecuting || localBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                {isExecuting || localBusy
                  ? 'Memproses'
                  : isOnlyMirrorSkill && previewUrl
                  ? 'Cermin Offline'
                  : 'Jalankan'}
              </button>
            </div>
          </div>
        </div>
      </div>

            {exportTargetUrl && !showProWorkbench && !showCrop && (
        <button
          type="button"
          onClick={() => setShowProWorkbench(true)}
          className="fixed bottom-20 right-4 z-40 inline-flex items-center gap-2 rounded-full border border-amber-400/50 bg-zinc-950/90 px-4 py-2.5 text-sm font-semibold text-amber-300 shadow-[0_12px_35px_rgba(0,0,0,0.55)] backdrop-blur-xl transition hover:scale-[1.03] hover:border-amber-300 hover:bg-amber-400 hover:text-zinc-950 active:scale-95 md:bottom-6 md:right-6"
          title="Buka Studio Pro: HSL 8-Warna, Clarity/Bokeh, Auto-Enhance, Layer Teks & Logo"
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span>Pro Lab</span>
          <span className="rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-200">
            HSL
          </span>
        </button>
      )}
      {showProWorkbench && exportTargetUrl && (
        <ProPhotoWorkbenchModal
          imageUrl={exportTargetUrl}
          onClose={() => setShowProWorkbench(false)}
          onApply={(dataUrl) => {
            setLocalOfflineUrl(dataUrl);
            setEditTarget('result');
            setViewMode('compare');
            setShowProWorkbench(false);
          }}
        />
      )}
      {showCrop && exportTargetUrl && (
        <div className="fixed inset-0 z-[60] flex">
          <ImageEditor
            image={exportTargetUrl}
            onCancel={() => setShowCrop(false)}
            onSave={async (pixelCrop) => {
              const cropped = await getCroppedImg(exportTargetUrl, pixelCrop, exportFilter);
              const blob = await fetch(cropped).then((r) => r.blob());
              void processIncomingFile(new File([blob], `cropped-${Date.now()}.jpg`, { type: 'image/jpeg' }));
              setShowCrop(false);
              showToast('Foto dipotong!');
            }}
          />
        </div>
      )}
    </div>
  );
}