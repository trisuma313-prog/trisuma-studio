'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutTemplate,
  Scissors,
  SlidersHorizontal,
  Subtitles,
  Music,
  Crop,
  Plus,
  Play,
  Pause,
  Sparkles,
  Check,
  Trash2,
  Copy,
  FlipHorizontal2,
  RotateCw,
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  Upload,
  Gauge,
  SplitSquareHorizontal,
  Undo2,
  Redo2,
  Download,
  Camera,
  Type,
  X,
  Loader2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Film,
  Move,
  AlertCircle,
} from 'lucide-react';
import type { RoomTemplateItem } from './StudioRoomWorkspace';
import {
  PRO_SOUNDTRACKS,
  generateWaveformBars,
  startProceduralSoundtrack,
  type ActiveAudioEngine,
} from '@/lib/offline-audio-synth';
import VideoFxAudioPanel from './VideoFxAudioPanel';
import { applyVideoFxStack, createExportAudioMixer, getScaledDimensions, renderTransitionOverlay, type ExtendedTransition, type ExportResolutionPreset, type LocalAudioTrack, type VideoFxLayer, type SrtCue, EXTENDED_TRANSITIONS, getAnimatedTextTransform, type AdvancedOverlayAnim, type ImageOverlayLayer } from '@/lib/video-fx-audio-engine';

export type VideoEditorTab =
  | 'templates'
  | 'editor'
  | 'filters'
  | 'captions'
  | 'soundtracks'
  | 'aspect-ratio';

export type AspectRatioOption = 'Original' | '16:9' | '9:16' | '1:1' | '2.39:1';
export type ClipTransition = 'cut' | 'crossfade' | 'zoom' | 'flash' | 'slide';
export type ClipMotion = 'none' | 'zoom-in' | 'zoom-out' | 'pan-left' | 'pan-right';
export type OverlayAnim = AdvancedOverlayAnim;

export interface TimelineClip {
  id: string;
  label: string;
  durationSec: number;
  color: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  speed?: number;
  volume?: number;
  muted?: boolean;
  flipX?: boolean;
  rotate?: number;
  transition?: ExtendedTransition;
  motion?: ClipMotion;
  fadeIn?: boolean;
  fadeOut?: boolean;
  trimStart?: number;
}

export interface VideoTextOverlay {
  id: string;
  text: string;
  startSec: number;
  endSec: number;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  bgOpacity: number;
  animation: OverlayAnim;
}

interface VideoColorGrade {
  brightness: number;
  contrast: number;
  saturate: number;
  warmth: number;
  hue: number;
  vignette: number;
  fade: number;
  grain: number;
}

interface VideoHistoryEntry {
  clips: TimelineClip[];
  textOverlays: VideoTextOverlay[];
  grade: VideoColorGrade;
  activeFilter: string;
  aspectRatio: AspectRatioOption;
  soundtrack: string;
}

type MediaImgMap = Record<string, HTMLImageElement>;
type MediaVidMap = Record<string, HTMLVideoElement>;

export interface ProOfflineEditorProps {
  initialTemplate?: RoomTemplateItem | null;
  initialPrompt?: string;
  onCancel: () => void;
  onSave: (payload: {
    aspectRatio: AspectRatioOption;
    filter: string;
    soundtrack: string;
    captionText: string;
    creditsOpening: string;
    creditsClosing: string;
    clips: TimelineClip[];
    prompt: string;
  }) => void;
}

const DEFAULT_GRADE: VideoColorGrade = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  warmth: 0,
  hue: 0,
  vignette: 0,
  fade: 0,
  grain: 0,
};

const BOTTOM_TABS: Array<{
  key: VideoEditorTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'templates', label: 'Templates', icon: LayoutTemplate },
  { key: 'editor', label: 'Editor', icon: Scissors },
  { key: 'filters', label: 'Warna', icon: SlidersHorizontal },
  { key: 'captions', label: 'Teks', icon: Subtitles },
  { key: 'soundtracks', label: 'Audio', icon: Music },
  { key: 'aspect-ratio', label: 'Rasio', icon: Crop },
];

const ASPECT_CONFIG: Record<AspectRatioOption, { label: string; desc: string; w: number; h: number }> = {
  Original: { label: 'Original 4:3', desc: 'Dokumentasi & presentasi', w: 960, h: 720 },
  '16:9': { label: '16:9 YouTube', desc: 'Landscape Full HD', w: 1280, h: 720 },
  '9:16': { label: '9:16 Reels / TikTok', desc: 'Vertikal Shorts & Status WA', w: 720, h: 1280 },
  '1:1': { label: '1:1 Feed', desc: 'Persegi Instagram & katalog', w: 960, h: 960 },
  '2.39:1': { label: '2.39:1 Cinema', desc: 'Anamorphic layar lebar', w: 1280, h: 536 },
};

const FILTER_PRESETS = [
  { id: 'none', label: 'Normal', css: 'none', swatch: '#71717a' },
  { id: 'warm', label: 'Golden', css: 'sepia(0.24) saturate(1.28) brightness(1.05)', swatch: '#f59e0b' },
  { id: 'teal-orange', label: 'Teal Cine', css: 'contrast(1.16) saturate(1.18) hue-rotate(-8deg)', swatch: '#06b6d4' },
  { id: 'moody', label: 'Moody', css: 'contrast(1.22) brightness(0.88) saturate(0.82)', swatch: '#6366f1' },
  { id: 'vivid', label: 'Vivid Pop', css: 'saturate(1.48) contrast(1.1)', swatch: '#ec4899' },
  { id: 'film', label: 'Analog', css: 'contrast(1.08) sepia(0.16) hue-rotate(-5deg)', swatch: '#eab308' },
  { id: 'cool', label: 'Arctic', css: 'hue-rotate(12deg) saturate(1.08) brightness(1.05)', swatch: '#38bdf8' },
  { id: 'matte', label: 'Soft Matte', css: 'contrast(0.9) brightness(1.06) saturate(0.9)', swatch: '#a1a1aa' },
  { id: 'vintage', label: 'Vintage 90', css: 'sepia(0.42) contrast(0.95) brightness(1.04)', swatch: '#d97706' },
  { id: 'bw', label: 'Mono Noir', css: 'grayscale(1) contrast(1.24)', swatch: '#e4e4e7' },
];

const QUICK_TEMPLATES = [
  {
    id: 't-reels-promo',
    label: 'Reels / TikTok Promo',
    desc: '9:16 • Vivid • Lo-Fi • Teks Hook',
    filter: 'vivid',
    soundtrack: 'sunset-lofi',
    ratio: '9:16' as AspectRatioOption,
    hookText: 'STOP SCROLL! Lihat Ini',
    transition: 'zoom' as ClipTransition,
    motion: 'zoom-in' as ClipMotion,
  },
  {
    id: 't-cine',
    label: 'Cinema Trailer',
    desc: '2.39:1 • Teal Cine • Epik',
    filter: 'teal-orange',
    soundtrack: 'cinematic-rise',
    ratio: '2.39:1' as AspectRatioOption,
    hookText: 'SEGERA HADIR',
    transition: 'crossfade' as ClipTransition,
    motion: 'zoom-out' as ClipMotion,
  },
  {
    id: 't-vlog',
    label: 'Daily Vlog Hangat',
    desc: '16:9 • Golden • Acoustic',
    filter: 'warm',
    soundtrack: 'acoustic-day',
    ratio: '16:9' as AspectRatioOption,
    hookText: 'Cerita Hari Ini',
    transition: 'slide' as ClipTransition,
    motion: 'pan-right' as ClipMotion,
  },
  {
    id: 't-mono',
    label: 'Classic Mono Story',
    desc: '1:1 • Mono Noir • Night Synth',
    filter: 'bw',
    soundtrack: 'night-synth',
    ratio: '1:1' as AspectRatioOption,
    hookText: 'Momen Abadi',
    transition: 'flash' as ClipTransition,
    motion: 'zoom-in' as ClipMotion,
  },
];

const SPEED_OPTIONS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];
const MOTION_OPTIONS: Array<{ key: ClipMotion; label: string }> = [
  { key: 'none', label: 'Diam' },
  { key: 'zoom-in', label: 'Zoom In' },
  { key: 'zoom-out', label: 'Zoom Out' },
  { key: 'pan-left', label: 'Pan Kiri' },
  { key: 'pan-right', label: 'Pan Kanan' },
];
const CLIP_COLORS = [
  'from-sky-500 to-blue-700',
  'from-rose-500 to-pink-700',
  'from-emerald-500 to-teal-700',
  'from-violet-500 to-indigo-700',
  'from-amber-500 to-orange-700',
];
const CLIP_BG_HEX: Record<string, [string, string]> = {
  'from-sky-500 to-blue-700': ['#0ea5e9', '#1d4ed8'],
  'from-rose-500 to-pink-700': ['#f43f5e', '#be185d'],
  'from-emerald-500 to-teal-700': ['#10b981', '#0f766e'],
  'from-violet-500 to-indigo-700': ['#8b5cf6', '#4338ca'],
  'from-amber-500 to-orange-700': ['#f59e0b', '#c2410c'],
};

function formatTime(sec: number): string {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  const d = Math.floor((s % 1) * 10);
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}.${d}`;
}

function isTypingElement(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawMediaCover(
  ctx: CanvasRenderingContext2D,
  media: HTMLImageElement | HTMLVideoElement,
  mw: number,
  mh: number,
  cw: number,
  ch: number
) {
  if (mw <= 0 || mh <= 0) return;
  const srcRatio = mw / mh;
  const dstRatio = cw / ch;
  let sx = 0;
  let sy = 0;
  let sw = mw;
  let sh = mh;
  if (srcRatio > dstRatio) {
    sw = mh * dstRatio;
    sx = (mw - sw) / 2;
  } else {
    sh = mw / dstRatio;
    sy = (mh - sh) / 2;
  }
  ctx.drawImage(media, sx, sy, sw, sh, -cw / 2, -ch / 2, cw, ch);
}

function buildFilterString(presetId: string, g: VideoColorGrade): string {
  const parts: string[] = [];
  const base = FILTER_PRESETS.find((f) => f.id === presetId)?.css ?? 'none';
  if (base !== 'none') parts.push(base);
  if (g.brightness !== 100) parts.push(`brightness(${g.brightness}%)`);
  if (g.contrast !== 100) parts.push(`contrast(${g.contrast}%)`);
  if (g.saturate !== 100) parts.push(`saturate(${g.saturate}%)`);
  if (g.warmth !== 0) parts.push(`sepia(${g.warmth}%)`);
  if (g.hue !== 0) parts.push(`hue-rotate(${g.hue}deg)`);
  return parts.length > 0 ? parts.join(' ') : 'none';
}

function createGrainTile(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const tile = document.createElement('canvas');
  tile.width = 128;
  tile.height = 128;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;
  const data = tctx.createImageData(128, 128);
  let seed = 9187;
  for (let i = 0; i < data.data.length; i += 4) {
    seed = Math.imul(seed ^ (seed >>> 13), 1274126177) + 1013904223;
    const v = (seed >>> 24) & 255;
    data.data[i] = v;
    data.data[i + 1] = v;
    data.data[i + 2] = v;
    data.data[i + 3] = 48;
  }
  tctx.putImageData(data, 0, 0);
  return tile;
}

export default function ProOfflineEditor({
  initialTemplate,
  initialPrompt = '',
  onCancel,
  onSave,
}: ProOfflineEditorProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rulerRef = useRef<HTMLDivElement | null>(null);
  const imgCacheRef = useRef<MediaImgMap>({});
  const vidCacheRef = useRef<MediaVidMap>({});
  const grainTileRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<ActiveAudioEngine | null>(null);
  const [localAudioTracks, setLocalAudioTracks] = useState<LocalAudioTrack[]>([]);
  const [fxLayers, setFxLayers] = useState<VideoFxLayer[]>([]);
  const [imageOverlays, setImageOverlays] = useState<ImageOverlayLayer[]>([]);
  const [selectedTransition, setSelectedTransition] = useState<ExtendedTransition>('crossfade');
  const [resolutionPreset, setResolutionPreset] = useState<ExportResolutionPreset>('720p');
  const fxLayersRef = useRef<VideoFxLayer[]>(fxLayers);
  const imageOverlaysRef = useRef<ImageOverlayLayer[]>(imageOverlays);
  const overlayImgCacheRef = useRef<Record<string, HTMLImageElement>>({});
  const localAudioTracksRef = useRef<LocalAudioTrack[]>(localAudioTracks);
  const resolutionPresetRef = useRef<ExportResolutionPreset>(resolutionPreset);
  const localAudioElsRef = useRef<Record<string, HTMLAudioElement>>({});
  useEffect(() => { fxLayersRef.current = fxLayers; }, [fxLayers]);
  useEffect(() => {
    imageOverlaysRef.current = imageOverlays;
    const cache = overlayImgCacheRef.current;
    const keep = new Set(imageOverlays.map((ov) => ov.id));
    for (const id of Object.keys(cache)) {
      if (!keep.has(id)) delete cache[id];
    }
    for (const ov of imageOverlays) {
      if (!cache[ov.id] || cache[ov.id].src !== ov.url) {
        const img = new window.Image();
        img.onload = () => setMediaTick((n) => n + 1);
        img.src = ov.url;
        cache[ov.id] = img;
      }
    }
  }, [imageOverlays]);
  useEffect(() => { localAudioTracksRef.current = localAudioTracks; }, [localAudioTracks]);
  useEffect(() => { resolutionPresetRef.current = resolutionPreset; }, [resolutionPreset]);
  const musicVolumeRef = useRef(75);
  const musicMutedRef = useRef(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const exportCancelRef = useRef(false);
  const createdUrlsRef = useRef<string[]>([]);
  const pendingHistRef = useRef<VideoHistoryEntry | null>(null);
  const draggingOverlayRef = useRef<{ id: string; offX: number; offY: number } | null>(null);
  const scrubbingRef = useRef(false);

  const [activeTab, setActiveTab] = useState<VideoEditorTab>('editor');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [timelineZoom, setTimelineZoom] = useState(64); // px per second

  const [aspectRatio, setAspectRatio] = useState<AspectRatioOption>('9:16');
  const [activeFilter, setActiveFilter] = useState<string>('none');
  const [grade, setGrade] = useState<VideoColorGrade>(DEFAULT_GRADE);
  const [soundtrack, setSoundtrack] = useState<string>('sunset-lofi');
  const [musicVolume, setMusicVolume] = useState(75);
  const [musicMuted, setMusicMuted] = useState(false);
  const [prompt, setPrompt] = useState<string>(initialTemplate?.prompt ?? initialPrompt);

  // Credits & Watermark
  const [captionMode, setCaptionMode] = useState<'add' | 'credits' | 'wm'>('add');
  const [creditsOpening, setCreditsOpening] = useState<string>(initialTemplate?.title ?? '');
  const [creditsClosing, setCreditsClosing] = useState<string>('TRISUMA STUDIO');
  const [showWatermark, setShowWatermark] = useState(true);
  const [watermarkText, setWatermarkText] = useState('Made with TRISUMA STUDIO');

  // Clips timeline
  const [clips, setClips] = useState<TimelineClip[]>([
    {
      id: 'clip-1',
      label: 'Opening',
      durationSec: 4,
      color: CLIP_COLORS[0],
      speed: 1,
      volume: 100,
      muted: false,
      flipX: false,
      rotate: 0,
      transition: 'cut',
      motion: 'zoom-in',
      fadeIn: true,
      fadeOut: false,
      trimStart: 0,
    },
    {
      id: 'clip-2',
      label: 'Scene 2',
      durationSec: 4.5,
      color: CLIP_COLORS[1],
      speed: 1,
      volume: 100,
      muted: false,
      flipX: false,
      rotate: 0,
      transition: 'crossfade',
      motion: 'pan-right',
      fadeIn: false,
      fadeOut: false,
      trimStart: 0,
    },
    {
      id: 'clip-3',
      label: 'Outro',
      durationSec: 3.5,
      color: CLIP_COLORS[2],
      speed: 1,
      volume: 100,
      muted: false,
      flipX: false,
      rotate: 0,
      transition: 'zoom',
      motion: 'zoom-out',
      fadeIn: false,
      fadeOut: true,
      trimStart: 0,
    },
  ]);
  const [selectedClipId, setSelectedClipId] = useState<string>('clip-1');

  // Multi-Text Overlays Track
  const [textOverlays, setTextOverlays] = useState<VideoTextOverlay[]>([
    {
      id: 'txt-init-1',
      text: initialTemplate?.title ?? '',
      startSec: 0.5,
      endSec: 4.0,
      x: 0.5,
      y: 0.8,
      fontSize: 46,
      color: '#ffffff',
      bgOpacity: 55,
      animation: 'slide-up',
    },
  ]);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string>('txt-init-1');

  // History Undo/Redo
  const [historyPast, setHistoryPast] = useState<VideoHistoryEntry[]>([]);
  const [historyFuture, setHistoryFuture] = useState<VideoHistoryEntry[]>([]);

  // Export State
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportError, setExportError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [mediaTick, setMediaTick] = useState(0);

  const flashToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Grain tile init once
  useEffect(() => {
    grainTileRef.current = createGrainTile();
  }, []);

  // Revoke object URLs & stop audio on unmount
  useEffect(() => {
    const urlsRef = createdUrlsRef;
    return () => {
      audioRef.current?.stop();
      audioRef.current = null;
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      for (const u of urlsRef.current) {
        try {
          URL.revokeObjectURL(u);
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const totalDuration = useMemo(
    () =>
      Math.max(
        1,
        clips.reduce((acc, clip) => acc + Math.max(0.5, clip.durationSec / (clip.speed ?? 1)), 0)
      ),
    [clips]
  );

  const clipSegments = useMemo(() => {
    let cursor = 0;
    return clips.map((clip) => {
      const effectiveDur = Math.max(0.5, clip.durationSec / (clip.speed ?? 1));
      const start = cursor;
      const end = cursor + effectiveDur;
      cursor = end;
      return { clip, start, end, effectiveDur };
    });
  }, [clips]);

  const selectedClip = useMemo(
    () => clips.find((c) => c.id === selectedClipId) ?? clips[0],
    [clips, selectedClipId]
  );

  const selectedOverlay = useMemo(
    () => textOverlays.find((t) => t.id === selectedOverlayId) ?? null,
    [textOverlays, selectedOverlayId]
  );

  const waveformBars = useMemo(() => generateWaveformBars(soundtrack, 96), [soundtrack]);

  // Keep latest state in ref for smooth 60fps canvas rendering & export
  const stateRef = useRef({
    clips,
    clipSegments,
    totalDuration,
    aspectRatio,
    activeFilter,
    grade,
    textOverlays,
    creditsOpening,
    creditsClosing,
    showWatermark,
    watermarkText,
    selectedOverlayId,
    musicVolume,
    musicMuted,
  });

  useEffect(() => {
    stateRef.current = {
      clips,
      clipSegments,
      totalDuration,
      aspectRatio,
      activeFilter,
      grade,
      textOverlays,
      creditsOpening,
      creditsClosing,
      showWatermark,
      watermarkText,
      selectedOverlayId,
      musicVolume,
      musicMuted,
    };
  });

  // Sync media elements cache when clips change
  useEffect(() => {
    const imgCache = imgCacheRef.current;
    const vidCache = vidCacheRef.current;

    for (const clip of clips) {
      if (!clip.mediaUrl) continue;
      if (clip.mediaType === 'image') {
        const existing = imgCache[clip.id];
        if (!existing || existing.dataset.srcUrl !== clip.mediaUrl) {
          const im = new Image();
          if (clip.mediaUrl.startsWith('http')) im.crossOrigin = 'anonymous';
          im.dataset.srcUrl = clip.mediaUrl;
          im.onload = () => setMediaTick((n) => n + 1);
          im.src = clip.mediaUrl;
          imgCache[clip.id] = im;
        }
      } else if (clip.mediaType === 'video') {
        const existing = vidCache[clip.id];
        if (!existing || existing.dataset.srcUrl !== clip.mediaUrl) {
          const vid = document.createElement('video');
          vid.playsInline = true;
          vid.preload = 'auto';
          if (clip.mediaUrl.startsWith('http')) vid.crossOrigin = 'anonymous';
          vid.dataset.srcUrl = clip.mediaUrl;
          vid.muted = Boolean(clip.muted);
          vid.src = clip.mediaUrl;
          vid.onloadeddata = () => setMediaTick((n) => n + 1);
          vid.onloadedmetadata = () => {
            if (vid.duration && Number.isFinite(vid.duration) && vid.duration > 0.5 && !vid.dataset.durSynced) {
              vid.dataset.durSynced = '1';
              const autoDur = Math.max(1, Math.min(60, Number(vid.duration.toFixed(1))));
              setClips((prev) => prev.map((c) => (c.id === clip.id ? { ...c, durationSec: autoDur } : c)));
            }
          };
          vidCache[clip.id] = vid;
        }
      }
    }
  }, [clips]);

  // History helpers
  const snapshotCurrent = useCallback(
    (): VideoHistoryEntry => ({
      clips: clips.map((c) => ({ ...c })),
      textOverlays: textOverlays.map((t) => ({ ...t })),
      grade: { ...grade },
      activeFilter,
      aspectRatio,
      soundtrack,
    }),
    [activeFilter, aspectRatio, clips, grade, soundtrack, textOverlays]
  );

  const pushHistory = useCallback(
    (entry?: VideoHistoryEntry) => {
      const snap = entry ?? snapshotCurrent();
      setHistoryPast((prev) => [...prev.slice(-29), snap]);
      setHistoryFuture([]);
    },
    [snapshotCurrent]
  );

  const beginSliderEdit = () => {
    if (!pendingHistRef.current) pendingHistRef.current = snapshotCurrent();
  };

  const endSliderEdit = () => {
    if (pendingHistRef.current) {
      pushHistory(pendingHistRef.current);
      pendingHistRef.current = null;
    }
  };

  const handleUndo = useCallback(() => {
    if (historyPast.length === 0) return;
    const prev = historyPast[historyPast.length - 1];
    setHistoryPast((list) => list.slice(0, -1));
    setHistoryFuture((list) => [snapshotCurrent(), ...list.slice(0, 29)]);
    setClips(prev.clips);
    setTextOverlays(prev.textOverlays);
    setGrade(prev.grade);
    setActiveFilter(prev.activeFilter);
    setAspectRatio(prev.aspectRatio);
    setSoundtrack(prev.soundtrack);
  }, [historyPast, snapshotCurrent]);

  const handleRedo = useCallback(() => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    setHistoryFuture((list) => list.slice(1));
    setHistoryPast((list) => [...list.slice(-29), snapshotCurrent()]);
    setClips(next.clips);
    setTextOverlays(next.textOverlays);
    setGrade(next.grade);
    setActiveFilter(next.activeFilter);
    setAspectRatio(next.aspectRatio);
    setSoundtrack(next.soundtrack);
  }, [historyFuture, snapshotCurrent]);

  // Core Canvas Frame Renderer
  const renderFrameAt = useCallback((timeSec: number, forExport: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const st = stateRef.current;
    const baseDim = ASPECT_CONFIG[st.aspectRatio] ?? ASPECT_CONFIG['9:16'];
    const dim = forExport
      ? getScaledDimensions(baseDim.w, baseDim.h, resolutionPresetRef.current)
      : baseDim;
    if (canvas.width !== dim.w || canvas.height !== dim.h) {
      canvas.width = dim.w;
      canvas.height = dim.h;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.save();
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, w, h);

    // Find active segment
    const segs = st.clipSegments;
    let activeIdx = 0;
    for (let i = 0; i < segs.length; i++) {
      if (timeSec < segs[i].end) {
        activeIdx = i;
        break;
      }
      activeIdx = i;
    }
    const seg = segs[activeIdx];
    if (seg) {
      const { clip, start, effectiveDur } = seg;
      const offset = Math.max(0, Math.min(effectiveDur, timeSec - start));
      const prog = effectiveDur > 0 ? offset / effectiveDur : 0;
      const transDur = Math.min(0.45, effectiveDur * 0.35);
      const inTransition = activeIdx > 0 && offset < transDur && (clip.transition ?? 'cut') !== 'cut';
      const tNorm = transDur > 0 ? offset / transDur : 1;

      const filterCss = buildFilterString(st.activeFilter, st.grade);

      const drawClipContent = (
        c: TimelineClip,
        motionProg: number,
        alpha: number,
        extraScale = 1,
        extraTx = 0,
        extraTy = 0,
        extraRotDeg = 0,
        extraBlurPx = 0
      ) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        const blurStr = extraBlurPx > 0.2 ? `blur(${extraBlurPx.toFixed(1)}px)` : '';
        ctx.filter = !filterCss || filterCss === 'none' ? (blurStr || 'none') : (blurStr ? `${filterCss} ${blurStr}` : filterCss);

        let mScale = extraScale;
        let mTx = extraTx;
        const motion = c.motion ?? 'none';
        if (motion === 'zoom-in') mScale *= 1 + motionProg * 0.14;
        else if (motion === 'zoom-out') mScale *= 1.14 - motionProg * 0.14;
        else if (motion === 'pan-left') {
          mScale *= 1.12;
          mTx += (0.5 - motionProg) * w * 0.08;
        } else if (motion === 'pan-right') {
          mScale *= 1.12;
          mTx += (motionProg - 0.5) * w * 0.08;
        }

        ctx.translate(w / 2 + mTx, h / 2 + extraTy);
        ctx.rotate((((c.rotate ?? 0) + extraRotDeg) * Math.PI) / 180);
        ctx.scale((c.flipX ? -1 : 1) * mScale, mScale);

        const imgEl = imgCacheRef.current[c.id];
        const vidEl = vidCacheRef.current[c.id];
        if (c.mediaType === 'video' && vidEl && vidEl.readyState >= 2) {
          drawMediaCover(ctx, vidEl, vidEl.videoWidth || w, vidEl.videoHeight || h, w, h);
        } else if (c.mediaType === 'image' && imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
          drawMediaCover(ctx, imgEl, imgEl.naturalWidth, imgEl.naturalHeight, w, h);
        } else {
          const colors = CLIP_BG_HEX[c.color] ?? ['#1e293b', '#0f172a'];
          const grad = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
          grad.addColorStop(0, colors[0]);
          grad.addColorStop(1, colors[1]);
          ctx.fillStyle = grad;
          ctx.fillRect(-w / 2, -h / 2, w, h);

          ctx.filter = 'none';
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.font = `700 ${Math.round(Math.min(w, h) * 0.075)}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(c.label.toUpperCase(), 0, -Math.round(Math.min(w, h) * 0.02));
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.font = `500 ${Math.round(Math.min(w, h) * 0.028)}px system-ui, sans-serif`;
          ctx.fillText('Upload Foto / Video di tab Editor', 0, Math.round(Math.min(w, h) * 0.06));
        }
        ctx.restore();
      };

      // Handle transition from previous clip
      if (inTransition && segs[activeIdx - 1]) {
        const prevClip = segs[activeIdx - 1].clip;
        renderTransitionOverlay({
          ctx,
          w,
          h,
          transition: (clip.transition ?? 'cut') as ExtendedTransition,
          tNorm,
          drawPrev: (alpha, scale = 1, tx = 0, ty = 0, rotDeg = 0, blurPx = 0) =>
            drawClipContent(prevClip, 1, alpha, scale, tx, ty, rotDeg, blurPx),
          drawCurr: (alpha, scale = 1, tx = 0, ty = 0, rotDeg = 0, blurPx = 0) =>
            drawClipContent(clip, prog, alpha, scale, tx, ty, rotDeg, blurPx),
        });
      } else {
        drawClipContent(clip, prog, 1);
      }

      // Per-clip Fade In / Fade Out
      let darkAlpha = 0;
      if (clip.fadeIn && offset < 0.55) {
        darkAlpha = Math.max(darkAlpha, 1 - offset / 0.55);
      }
      if (clip.fadeOut && effectiveDur - offset < 0.55) {
        darkAlpha = Math.max(darkAlpha, 1 - (effectiveDur - offset) / 0.55);
      }
      if (darkAlpha > 0) {
        ctx.fillStyle = `rgba(0,0,0,${Math.min(1, darkAlpha)})`;
        ctx.fillRect(0, 0, w, h);
      }
    }

    // Atmosphere: Matte Fade, Grain, Vignette
    if (st.grade.fade > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighten';
      ctx.fillStyle = `rgba(30,30,42,${(st.grade.fade / 100) * 0.65})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
    if (st.grade.grain > 0 && grainTileRef.current) {
      const pat = ctx.createPattern(grainTileRef.current, 'repeat');
      if (pat) {
        ctx.save();
        ctx.globalCompositeOperation = 'overlay';
        ctx.globalAlpha = Math.min(0.6, st.grade.grain / 100);
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
    }
    if (st.grade.vignette > 0) {
      const cx = w / 2;
      const cy = h / 2;
      const outerR = Math.hypot(cx, cy);
      const vg = ctx.createRadialGradient(cx, cy, outerR * 0.32, cx, cy, outerR);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, `rgba(0,0,0,${Math.min(0.9, (st.grade.vignette / 100) * 0.85)})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);
    }

    // Opening / Closing Credits
    const scaleRef = Math.min(w, h) / 720;
    if (st.creditsOpening.trim() && timeSec < 2.2) {
      const alpha = timeSec < 0.4 ? timeSec / 0.4 : timeSec > 1.7 ? Math.max(0, (2.2 - timeSec) / 0.5) : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fef3c7';
      ctx.font = `800 ${Math.round(44 * scaleRef)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.creditsOpening.trim().toUpperCase(), w / 2, h * 0.44);
      ctx.restore();
    }
    if (st.creditsClosing.trim() && timeSec > st.totalDuration - 2.2 && st.totalDuration > 3) {
      const rem = st.totalDuration - timeSec;
      const alpha = rem > 1.8 ? (2.2 - rem) / 0.4 : Math.max(0, Math.min(1, rem / 0.3));
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = 'rgba(0,0,0,0.68)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fbbf24';
      ctx.font = `800 ${Math.round(38 * scaleRef)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.creditsClosing.trim().toUpperCase(), w / 2, h * 0.5);
      ctx.restore();
    }

    // Timed Image / Sticker / Logo Overlays (PiP)
    for (const imgOv of imageOverlaysRef.current) {
      if (timeSec < imgOv.startSec || timeSec > imgOv.endSec) continue;
      const el = overlayImgCacheRef.current[imgOv.id];
      if (!el || !el.complete || el.naturalWidth <= 0) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, imgOv.opacity / 100));
      ctx.translate(imgOv.x * w, imgOv.y * h);
      ctx.rotate((imgOv.rotate * Math.PI) / 180);
      const maxBox = Math.min(w, h) * 0.35 * Math.max(0.1, imgOv.scale);
      const ratio = el.naturalWidth / el.naturalHeight;
      const dw = ratio >= 1 ? maxBox : maxBox * ratio;
      const dh = ratio >= 1 ? maxBox / ratio : maxBox;
      ctx.drawImage(el, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
    }

    // Timed Multi-Text Overlays
    for (const ov of st.textOverlays) {
      if (!ov.text.trim()) continue;
      if (timeSec < ov.startSec || timeSec > ov.endSec) continue;
      const local = timeSec - ov.startSec;
      const dur = Math.max(0.2, ov.endSec - ov.startSec);
      const animTx = getAnimatedTextTransform({
        text: ov.text,
        animation: ov.animation,
        localSec: local,
        durSec: dur,
        scaleRef,
      });

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, animTx.alpha));
      ctx.translate(ov.x * w + animTx.jitterX, ov.y * h + animTx.yOff);
      ctx.scale(animTx.scale, animTx.scale);
      const fs = Math.max(14, Math.round(ov.fontSize * scaleRef));
      ctx.font = `800 ${fs}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lines = animTx.displayText.split('\n');
      const lh = fs * 1.24;
      const maxW = Math.max(...lines.map((ln) => ctx.measureText(ln).width), fs);
      const boxH = lines.length * lh + fs * 0.6;
      const boxW = maxW + fs * 0.9;

      if (ov.bgOpacity > 0) {
        ctx.fillStyle = `rgba(9,9,11,${ov.bgOpacity / 100})`;
        drawRoundedRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, fs * 0.35);
        ctx.fill();
      }
      if (animTx.glow) {
        ctx.shadowColor = ov.color;
        ctx.shadowBlur = 18 * scaleRef;
      } else {
        ctx.shadowColor = 'rgba(0,0,0,0.65)';
        ctx.shadowBlur = 8 * scaleRef;
      }
      ctx.fillStyle = ov.color;
      const topY = -((lines.length - 1) * lh) / 2;
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], 0, topY + i * lh);
      }

      if (!forExport && st.selectedOverlayId === ov.id) {
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(251,191,36,0.9)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        drawRoundedRect(ctx, -boxW / 2 - 4, -boxH / 2 - 4, boxW + 8, boxH + 8, fs * 0.35);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Watermark Pill
    if (st.showWatermark && st.watermarkText.trim()) {
      const wmFs = Math.max(12, Math.round(16 * scaleRef));
      ctx.font = `600 ${wmFs}px system-ui, sans-serif`;
      const tw = ctx.measureText(st.watermarkText.trim()).width;
      const bw = tw + wmFs * 1.5;
      const bh = wmFs * 1.9;
      const wx = w - bw - Math.round(18 * scaleRef);
      const wy = h - bh - Math.round(18 * scaleRef);
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      drawRoundedRect(ctx, wx, wy, bw, bh, bh / 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.watermarkText.trim(), wx + wmFs * 0.75, wy + bh / 2);
    }

    applyVideoFxStack(ctx, canvas.width, canvas.height, timeSec, fxLayersRef.current);
    ctx.restore();
  }, []);

  // Sync HTMLVideoElement playback positions to current timeline time
  const syncVideosAt = useCallback((timeSec: number, playing: boolean) => {
    const st = stateRef.current;
    const activeSeg = st.clipSegments.find((s) => timeSec < s.end) ?? st.clipSegments[st.clipSegments.length - 1];
    for (const seg of st.clipSegments) {
      const vid = vidCacheRef.current[seg.clip.id];
      if (!vid) continue;
      if (activeSeg && seg.clip.id === activeSeg.clip.id) {
        const local = Math.max(0, timeSec - seg.start);
        const speed = seg.clip.speed ?? 1;
        const targetTime = (seg.clip.trimStart ?? 0) + local * speed;
        vid.playbackRate = Math.max(0.25, Math.min(4, speed));
        vid.muted = Boolean(seg.clip.muted);
        vid.volume = Math.min(1, Math.max(0, (seg.clip.volume ?? 100) / 100));
        if (Math.abs(vid.currentTime - targetTime) > (playing ? 0.25 : 0.06)) {
          try {
            vid.currentTime = Math.min(vid.duration || targetTime, targetTime);
          } catch {
            // ignore seek errors before metadata ready
          }
        }
        if (playing && vid.paused) {
          void vid.play().catch(() => {});
        } else if (!playing && !vid.paused) {
          vid.pause();
        }
      } else if (!vid.paused) {
        vid.pause();
      }
    }
  }, []);

  // Draw preview frame whenever scrubbed/edited
  useEffect(() => {
    if (isExporting) return;
    syncVideosAt(currentTime, isPlaying);
    renderFrameAt(currentTime, false);
  }, [
    currentTime,
    isPlaying,
    isExporting,
    clips,
    aspectRatio,
    activeFilter,
    grade,
    textOverlays,
    creditsOpening,
    creditsClosing,
    showWatermark,
    watermarkText,
    selectedOverlayId,
    mediaTick,
    renderFrameAt,
    syncVideosAt,
  ]);

  // Smooth 60fps Playback loop + Procedural Soundtrack
  useEffect(() => {
    if (!isPlaying || isExporting) {
      audioRef.current?.stop();
      audioRef.current = null;
      return;
    }

    audioRef.current = startProceduralSoundtrack(soundtrack, musicVolumeRef.current, musicMutedRef.current, false);
    let lastTs = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        if (next >= stateRef.current.totalDuration) {
          setIsPlaying(false);
          return 0;
        }
        return Number(next.toFixed(3));
      });
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      audioRef.current?.stop();
      audioRef.current = null;
    };
  }, [isPlaying, isExporting, soundtrack]);

  useEffect(() => {
    musicVolumeRef.current = musicVolume;
    musicMutedRef.current = musicMuted;
    audioRef.current?.setVolume(musicVolume);
    audioRef.current?.setMuted(musicMuted);
  }, [musicVolume, musicMuted]);

  // Sinkron pool HTMLAudioElement untuk live preview Audio Lokal & Voiceover
  useEffect(() => {
    const map = localAudioElsRef.current;
    const keepIds = new Set(localAudioTracks.map((t) => t.id));
    for (const id of Object.keys(map)) {
      if (!keepIds.has(id)) {
        try {
          map[id].pause();
          map[id].src = '';
        } catch {
          // ignore
        }
        delete map[id];
      }
    }
    for (const tr of localAudioTracks) {
      if (!map[tr.id]) {
        const el = new Audio(tr.url);
        el.preload = 'auto';
        map[tr.id] = el;
      }
      const el = map[tr.id];
      el.muted = tr.muted;
      el.loop = tr.loop;
    }
  }, [localAudioTracks]);

  useEffect(() => {
    const els = localAudioElsRef.current;
    return () => {
      for (const el of Object.values(els)) {
        try {
          el.pause();
          el.src = '';
        } catch {
          // ignore
        }
      }
    };
  }, []);

  useEffect(() => {
    const map = localAudioElsRef.current;
    const shouldPlay = isPlaying && !isExporting;
    for (const tr of localAudioTracks) {
      const el = map[tr.id];
      if (!el) continue;
      const playLen = Math.max(0.1, tr.trimEnd - tr.trimStart);
      const relTime = currentTime - tr.startSec;
      const inRange = relTime >= 0 && (tr.loop || relTime < playLen);
      if (shouldPlay && !tr.muted && inRange) {
        const targetPos = tr.loop
          ? tr.trimStart + (relTime % playLen)
          : tr.trimStart + relTime;
        const clampedPos = Math.max(0, Math.min(Math.max(0, tr.durationSec - 0.05), targetPos));
        if (el.paused || Math.abs(el.currentTime - clampedPos) > 0.4) {
          try {
            el.currentTime = clampedPos;
          } catch {
            // metadata belum siap
          }
        }
        let env = 1;
        if (tr.fadeIn > 0 && relTime < tr.fadeIn) {
          env = Math.min(env, Math.max(0, relTime / tr.fadeIn));
        }
        if (!tr.loop && tr.fadeOut > 0 && playLen - relTime < tr.fadeOut) {
          env = Math.min(env, Math.max(0, (playLen - relTime) / tr.fadeOut));
        }
        el.volume = Math.max(0, Math.min(1, (tr.volume / 100) * env));
        el.muted = false;
        if (el.paused) {
          void el.play().catch(() => {});
        }
      } else if (!el.paused) {
        el.pause();
      }
    }
  }, [currentTime, isPlaying, isExporting, localAudioTracks]);

  // Clip actions
  const updateSelectedClip = (patch: Partial<TimelineClip>) => {
    if (!selectedClip) return;
    setClips((prev) => prev.map((c) => (c.id === selectedClip.id ? { ...c, ...patch } : c)));
  };

  const handleUploadMedia = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    pushHistory();
    const newClips: TimelineClip[] = Array.from(files).map((file, idx) => {
      const isVideo = file.type.startsWith('video/');
      const url = URL.createObjectURL(file);
      createdUrlsRef.current.push(url);
      return {
        id: `clip-${Date.now()}-${idx}`,
        label: file.name.replace(/\.[^/.]+$/, '').slice(0, 14) || `Media ${clips.length + idx + 1}`,
        durationSec: isVideo ? 6 : 4,
        color: CLIP_COLORS[(clips.length + idx) % CLIP_COLORS.length],
        mediaUrl: url,
        mediaType: isVideo ? 'video' : 'image',
        speed: 1,
        volume: 100,
        muted: false,
        flipX: false,
        rotate: 0,
        transition: 'crossfade',
        motion: isVideo ? 'none' : 'zoom-in',
        fadeIn: false,
        fadeOut: false,
        trimStart: 0,
      };
    });
    setClips((prev) => [...prev, ...newClips]);
    setSelectedClipId(newClips[0].id);
    flashToast(`${newClips.length} media ditambahkan ke timeline!`);
  };

  const handleAddBlankClip = () => {
    pushHistory();
    const nextNum = clips.length + 1;
    const clip: TimelineClip = {
      id: `clip-${Date.now()}`,
      label: `Scene ${nextNum}`,
      durationSec: 4,
      color: CLIP_COLORS[clips.length % CLIP_COLORS.length],
      speed: 1,
      volume: 100,
      muted: false,
      flipX: false,
      rotate: 0,
      transition: 'crossfade',
      motion: 'zoom-in',
      fadeIn: false,
      fadeOut: false,
      trimStart: 0,
    };
    setClips((prev) => [...prev, clip]);
    setSelectedClipId(clip.id);
  };

  const handleSplitClip = useCallback(() => {
    // Split tepat di garis playhead jika memungkinkan; selain itu di tengah klip terpilih
    const hitSeg = clipSegments.find(
      (s) => currentTime > s.start + 0.45 && currentTime < s.end - 0.45
    );
    const targetClip = hitSeg ? hitSeg.clip : selectedClip;
    if (!targetClip || targetClip.durationSec < 1) {
      flashToast('Klip terlalu pendek untuk di-split (minimal 1 detik).');
      return;
    }
    pushHistory();
    const speed = targetClip.speed ?? 1;
    const localSourceCut = hitSeg
      ? Number(((currentTime - hitSeg.start) * speed).toFixed(2))
      : Number((targetClip.durationSec / 2).toFixed(2));
    const halfA = Math.max(0.5, localSourceCut);
    const halfB = Math.max(0.5, Number((targetClip.durationSec - halfA).toFixed(2)));
    const idx = clips.findIndex((c) => c.id === targetClip.id);
    if (idx === -1) return;

    const partA: TimelineClip = { ...targetClip, durationSec: halfA, fadeOut: false };
    const partB: TimelineClip = {
      ...targetClip,
      id: `clip-${Date.now()}`,
      label: `${targetClip.label} (B)`,
      durationSec: halfB,
      trimStart: Number(((targetClip.trimStart ?? 0) + halfA).toFixed(2)),
      transition: 'cut',
      fadeIn: false,
    };
    const next = [...clips];
    next.splice(idx, 1, partA, partB);
    setClips(next);
    setSelectedClipId(partB.id);
    flashToast(hitSeg ? 'Klip di-split tepat di posisi playhead!' : 'Klip dibagi menjadi 2 bagian.');
  }, [clipSegments, clips, currentTime, flashToast, pushHistory, selectedClip]);

  const handleDuplicateClip = () => {
    if (!selectedClip) return;
    pushHistory();
    const idx = clips.findIndex((c) => c.id === selectedClip.id);
    const copy: TimelineClip = {
      ...selectedClip,
      id: `clip-${Date.now()}`,
      label: `${selectedClip.label} copy`,
    };
    const next = [...clips];
    next.splice(idx + 1, 0, copy);
    setClips(next);
    setSelectedClipId(copy.id);
  };

  const handleMoveClip = (dir: -1 | 1) => {
    if (!selectedClip) return;
    const idx = clips.findIndex((c) => c.id === selectedClip.id);
    const target = idx + dir;
    if (target < 0 || target >= clips.length) return;
    pushHistory();
    const next = [...clips];
    [next[idx], next[target]] = [next[target], next[idx]];
    setClips(next);
  };

  const handleRemoveClip = useCallback(
    (id: string) => {
      if (clips.length <= 1) {
        flashToast('Minimal harus tersisa 1 klip di timeline.');
        return;
      }
      pushHistory();
      const next = clips.filter((c) => c.id !== id);
      setClips(next);
      setSelectedClipId(next[0].id);
    },
    [clips, flashToast, pushHistory]
  );

  // Overlay actions
  const handleAddOverlay = () => {
    pushHistory();
    const start = Number(Math.max(0, Math.min(totalDuration - 1.5, currentTime)).toFixed(1));
    const end = Number(Math.min(totalDuration, start + 3).toFixed(1));
    const ov: VideoTextOverlay = {
      id: `txt-${Date.now()}`,
      text: 'Teks Promo Baru',
      startSec: start,
      endSec: Math.max(start + 1, end),
      x: 0.5,
      y: 0.72,
      fontSize: 44,
      color: '#ffffff',
      bgOpacity: 60,
      animation: 'pop',
    };
    setTextOverlays((prev) => [...prev, ov]);
    setSelectedOverlayId(ov.id);
    setActiveTab('captions');
    setCaptionMode('add');
    flashToast('Teks ditambahkan — seret langsung di preview video!');
  };

  const updateSelectedOverlay = (patch: Partial<VideoTextOverlay>) => {
    if (!selectedOverlayId) return;
    setTextOverlays((prev) => prev.map((t) => (t.id === selectedOverlayId ? { ...t, ...patch } : t)));
  };

  const handleRemoveOverlay = useCallback(
    (id: string) => {
      pushHistory();
      setTextOverlays((prev) => prev.filter((t) => t.id !== id));
      if (selectedOverlayId === id) setSelectedOverlayId('');
    },
    [pushHistory, selectedOverlayId]
  );

  // Export PNG Frame
  const handleExportFrame = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderFrameAt(currentTime, true);
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          flashToast('Gagal mengekspor frame PNG.');
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `trisuma-frame-${Date.now()}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        renderFrameAt(currentTime, false);
        flashToast('Frame HD PNG berhasil diunduh!');
      },
      'image/png',
      1.0
    );
  };

  // Real Client-Side Video Export (WebM / MP4 + Web Audio)
  const handleExportVideo = async () => {
    const canvas = canvasRef.current;
    if (!canvas || isExporting) return;
    if (typeof window.MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function') {
      setExportError('Browser ini belum mendukung perekaman kanvas MediaRecorder. Coba gunakan Chrome/Edge terbaru.');
      return;
    }

    setExportError(null);
    setIsPlaying(false);
    setIsExporting(true);
    setExportProgress(0);
    exportCancelRef.current = false;

    const mimeCandidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4',
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

    const dur = stateRef.current.totalDuration;
    setCurrentTime(0);
    syncVideosAt(0, true);
    renderFrameAt(0, true);

    const canvasStream = canvas.captureStream(30);
    const mixer = await createExportAudioMixer({
      videoElements: Object.values(vidCacheRef.current),
      localTracks: localAudioTracksRef.current,
      soundtrackId: soundtrack,
      synthVolumePct: musicVolumeRef.current,
      synthMuted: musicMutedRef.current,
      totalDurationSec: dur,
    });
    const tracks = [...canvasStream.getVideoTracks()];
    if (mixer.stream) {
      tracks.push(...mixer.stream.getAudioTracks());
    }
    const combinedStream = new MediaStream(tracks);

    const videoBitsPerSecond =
      resolutionPresetRef.current === '480p'
        ? 2500000
        : resolutionPresetRef.current === '1080p'
        ? 8000000
        : 4500000;

    const chunks: Blob[] = [];
    let recorder: MediaRecorder;
    try {
      recorder = mimeType
        ? new MediaRecorder(combinedStream, { mimeType, videoBitsPerSecond })
        : new MediaRecorder(combinedStream);
    } catch (err) {
      mixer.stop();
      for (const tr of canvasStream.getTracks()) tr.stop();
      setIsExporting(false);
      setExportError(err instanceof Error ? err.message : 'Gagal memulai MediaRecorder.');
      return;
    }

    recorderRef.current = recorder;
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const donePromise = new Promise<void>((resolve) => {
      recorder.onstop = () => resolve();
    });

    recorder.start(250);

    const startWall = performance.now();
    await new Promise<void>((resolve) => {
      const step = () => {
        if (exportCancelRef.current) {
          resolve();
          return;
        }
        const elapsed = (performance.now() - startWall) / 1000;
        const clamped = Math.min(dur, elapsed);
        setCurrentTime(Number(clamped.toFixed(2)));
        setExportProgress(Math.min(100, Math.round((clamped / dur) * 100)));
        syncVideosAt(clamped, true);
        renderFrameAt(clamped, true);
        if (elapsed >= dur) {
          resolve();
          return;
        }
        window.requestAnimationFrame(step);
      };
      window.requestAnimationFrame(step);
    });

    syncVideosAt(0, false);
    if (recorder.state !== 'inactive') recorder.stop();
    mixer.stop();
    await donePromise;
    for (const tr of canvasStream.getTracks()) tr.stop();
    recorderRef.current = null;
    setIsExporting(false);
    setExportProgress(0);
    renderFrameAt(0, false);

    if (exportCancelRef.current) {
      flashToast('Export video dibatalkan.');
      return;
    }

    const finalType = mimeType.includes('mp4') ? 'video/mp4' : 'video/webm';
    const ext = finalType === 'video/mp4' ? 'mp4' : 'webm';
    const blob = new Blob(chunks, { type: finalType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trisuma-video-${Date.now()}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    const warnNote = mixer.warnings.length > 0 ? ` (catatan audio: ${mixer.warnings.length})` : '';
    flashToast(`Video berhasil diekspor: .${ext.toUpperCase()} (${(blob.size / (1024 * 1024)).toFixed(2)} MB)!${warnNote}`);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isExporting || isTypingElement(e.target)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key.toLowerCase() === 's' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        handleSplitClip();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsPlaying(false);
        setCurrentTime((t) => Math.max(0, Number((t - (e.shiftKey ? 1 : 0.2)).toFixed(2))));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsPlaying(false);
        setCurrentTime((t) => Math.min(totalDuration, Number((t + (e.shiftKey ? 1 : 0.2)).toFixed(2))));
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedOverlayId && textOverlays.some((t) => t.id === selectedOverlayId)) {
          handleRemoveOverlay(selectedOverlayId);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleRedo,
    handleRemoveOverlay,
    handleSplitClip,
    handleUndo,
    isExporting,
    selectedOverlayId,
    textOverlays,
    totalDuration,
  ]);

  // Direct Drag Text Overlay on Canvas
  const getCanvasNorm = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: Math.max(0.05, Math.min(0.95, (clientX - rect.left) / rect.width)),
      y: Math.max(0.05, Math.min(0.95, (clientY - rect.top) / rect.height)),
    };
  };

  const handleCanvasDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasNorm(e.clientX, e.clientY);
    if (!pt) return;
    const hit = [...textOverlays].reverse().find(
      (ov) =>
        ov.text.trim() &&
        currentTime >= ov.startSec &&
        currentTime <= ov.endSec &&
        Math.abs(pt.x - ov.x) < 0.22 &&
        Math.abs(pt.y - ov.y) < 0.1
    );
    if (hit) {
      setSelectedOverlayId(hit.id);
      setActiveTab('captions');
      pendingHistRef.current = snapshotCurrent();
      draggingOverlayRef.current = { id: hit.id, offX: hit.x - pt.x, offY: hit.y - pt.y };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const handleCanvasMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = draggingOverlayRef.current;
    if (!drag) return;
    const pt = getCanvasNorm(e.clientX, e.clientY);
    if (!pt) return;
    const nx = Math.abs(pt.x + drag.offX - 0.5) < 0.025 ? 0.5 : Math.max(0.05, Math.min(0.95, pt.x + drag.offX));
    const ny = Math.abs(pt.y + drag.offY - 0.5) < 0.025 ? 0.5 : Math.max(0.05, Math.min(0.95, pt.y + drag.offY));
    setTextOverlays((prev) => prev.map((t) => (t.id === drag.id ? { ...t, x: nx, y: ny } : t)));
  };

  const handleCanvasUp = () => {
    if (draggingOverlayRef.current) {
      draggingOverlayRef.current = null;
      endSliderEdit();
    }
  };

  // Timeline Ruler Scrub
  const scrubAtClientX = (clientX: number) => {
    const el = rulerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, clientX - rect.left);
    const t = Math.max(0, Math.min(totalDuration, x / timelineZoom));
    setIsPlaying(false);
    setCurrentTime(Number(t.toFixed(2)));
  };

  const handleSaveProject = () => {
    const primaryCaption =
      textOverlays.find((o) => o.text.trim())?.text.trim() ?? '';
    onSave({
      aspectRatio,
      filter: activeFilter,
      soundtrack,
      captionText: primaryCaption,
      creditsOpening,
      creditsClosing,
      clips,
      prompt,
    });
  };

  const timelineWidthPx = Math.max(420, Math.ceil((totalDuration + 1) * timelineZoom));
  const tickCount = Math.ceil(totalDuration) + 1;

  return (
    <div className="flex min-h-[calc(100vh-80px)] flex-col bg-zinc-950 text-zinc-100 rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
      <input
        ref={fileRef}
        type="file"
        accept="image/*,video/*"
        multiple
        onChange={(e) => {
          handleUploadMedia(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* TOP STUDIO BAR */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-zinc-950/95 px-3 py-2 sm:px-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 text-xs font-medium text-zinc-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Kembali</span>
          </button>
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold text-white">
              <Film className="h-4 w-4 text-amber-400" />
              <span>Video Studio Pro</span>
              <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                {aspectRatio}
              </span>
            </div>
            <p className="hidden text-[10px] text-zinc-400 sm:block">
              Multi-Track Timeline · Transisi · Web Audio Synth · Export Video Offline
            </p>
          </div>
        </div>

        {/* Center Undo/Redo */}
        <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 p-0.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={historyPast.length === 0}
            title="Undo (Ctrl+Z)"
            className="inline-flex h-7 w-7 items-center justify-center rounded text-zinc-300 hover:bg-white/10 disabled:opacity-30"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={historyFuture.length === 0}
            title="Redo (Ctrl+Shift+Z)"
            className="inline-flex h-7 w-7 items-center justify-center rounded text-zinc-300 hover:bg-white/10 disabled:opacity-30"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleExportFrame}
            disabled={isExporting}
            title="Export frame saat ini ke PNG HD"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 text-xs font-medium text-zinc-200 hover:bg-white/10 disabled:opacity-40"
          >
            <Camera className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Frame PNG</span>
          </button>
          <button
            type="button"
            onClick={() => void handleExportVideo()}
            disabled={isExporting}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-orange-400 px-3 text-xs font-bold text-zinc-950 shadow hover:brightness-105 disabled:opacity-50"
          >
            {isExporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            <span>{isExporting ? `Export ${exportProgress}%` : 'Export Video'}</span>
          </button>
          <button
            type="button"
            onClick={handleSaveProject}
            disabled={isExporting}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-40"
          >
            <Check className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Simpan</span>
          </button>
        </div>
      </header>

      {/* EXPORT BANNER */}
      {isExporting && (
        <div className="flex items-center justify-between gap-3 border-b border-amber-400/30 bg-amber-500/15 px-4 py-2 text-xs text-amber-200">
          <div className="flex items-center gap-2 flex-1">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Merekam video real-time ({exportProgress}%) — mohon jangan tutup tab...</span>
            <div className="hidden sm:block h-1.5 w-40 overflow-hidden rounded-full bg-black/40">
              <div className="h-full bg-amber-400 transition-all" style={{ width: `${exportProgress}%` }} />
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              exportCancelRef.current = true;
            }}
            className="rounded border border-amber-300/40 px-2 py-0.5 text-[11px] font-semibold hover:bg-amber-400 hover:text-zinc-950"
          >
            Batal
          </button>
        </div>
      )}

      {exportError && (
        <div className="flex items-center gap-2 border-b border-red-500/30 bg-red-950/60 px-4 py-2 text-xs text-red-200">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
          <span className="flex-1">{exportError}</span>
          <button type="button" onClick={() => setExportError(null)} className="text-red-300 hover:text-white">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* MIDDLE: STAGE + INSPECTOR */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Preview Stage */}
        <div
          className="relative flex min-h-[260px] flex-1 flex-col items-center justify-center bg-[#09090b] p-3 select-none"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.05) 1px, transparent 0)',
            backgroundSize: '20px 20px',
          }}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handleCanvasDown}
            onPointerMove={handleCanvasMove}
            onPointerUp={handleCanvasUp}
            onPointerCancel={handleCanvasUp}
            className="max-h-[42vh] max-w-full w-auto h-auto rounded-lg border border-white/15 bg-black shadow-[0_20px_60px_rgba(0,0,0,0.8)] cursor-grab active:cursor-grabbing lg:max-h-[48vh]"
          />

          {/* Transport Bar */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/10 bg-zinc-900/90 px-3 py-1.5 backdrop-blur-md">
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setCurrentTime(0);
              }}
              className="rounded-full p-1 text-zinc-400 hover:bg-white/10 hover:text-white"
              title="Ke Awal"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              disabled={isExporting}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-400 text-zinc-950 shadow hover:bg-amber-300 disabled:opacity-40"
              title="Play / Pause (Space)"
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
            </button>
            <span className="font-mono text-xs tabular-nums text-zinc-200">
              {formatTime(currentTime)} <span className="text-zinc-500">/ {formatTime(totalDuration)}</span>
            </span>
            <button
              type="button"
              onClick={handleSplitClip}
              disabled={isExporting}
              title="Split Klip di Playhead (S)"
              className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:bg-white/15"
            >
              <SplitSquareHorizontal className="h-3 w-3 text-amber-400" />
              <span>Split</span>
            </button>
            <button
              type="button"
              onClick={() => setMusicMuted((m) => !m)}
              title="Mute / Unmute Musik"
              className="rounded-full p-1 text-zinc-300 hover:bg-white/10"
            >
              {musicMuted ? <VolumeX className="h-3.5 w-3.5 text-red-400" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-400" />}
            </button>
          </div>

          {toast && (
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 rounded-full border border-amber-400/40 bg-zinc-900/95 px-3.5 py-1 text-xs font-medium text-amber-200 shadow-lg">
              {toast}
            </div>
          )}
          <div className="pointer-events-none absolute bottom-2 right-3 hidden items-center gap-1 text-[10px] text-zinc-500 sm:flex">
            <Move className="h-3 w-3" />
            <span>Seret teks langsung di kanvas</span>
          </div>
        </div>

        {/* Right / Bottom Inspector Panel */}
        <aside className="flex max-h-[300px] w-full flex-col border-t border-white/10 bg-zinc-950/95 lg:max-h-[52vh] lg:w-[340px] lg:border-t-0 lg:border-l">
          <div className="min-h-0 flex-1 overflow-y-auto p-3 space-y-3">
            {activeTab === 'templates' && (
              <div className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wide text-amber-300">Template Cepat 1-Klik</div>
                <div className="grid grid-cols-1 gap-2">
                  {QUICK_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        pushHistory();
                        setAspectRatio(tpl.ratio);
                        setActiveFilter(tpl.filter);
                        setSoundtrack(tpl.soundtrack);
                        setClips((prev) => prev.map((c) => ({ ...c, transition: tpl.transition, motion: tpl.motion })));
                        setTextOverlays([
                          {
                            id: `txt-${Date.now()}`,
                            text: tpl.hookText,
                            startSec: 0.4,
                            endSec: Math.min(totalDuration, 3.8),
                            x: 0.5,
                            y: 0.78,
                            fontSize: 48,
                            color: '#ffffff',
                            bgOpacity: 60,
                            animation: 'pop',
                          },
                        ]);
                        flashToast(`Template "${tpl.label}" diterapkan!`);
                      }}
                      className="rounded-xl border border-white/10 bg-white/5 p-3 text-left transition hover:border-amber-400/50 hover:bg-amber-400/10"
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-white">
                        <span>{tpl.label}</span>
                        <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                      </div>
                      <p className="mt-0.5 text-[11px] text-zinc-400">{tpl.desc}</p>
                    </button>
                  ))}
                </div>
                <div className="space-y-1.5 pt-1">
                  <label className="text-[11px] font-semibold text-zinc-300">Catatan / Prompt AI Video</label>
                  <textarea
                    rows={3}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Tulis skrip adegan atau arah gaya video..."
                    className="w-full rounded-lg border border-white/10 bg-black/40 p-2 text-xs text-white outline-none focus:border-amber-400"
                  />
                </div>
              </div>
            )}

            {activeTab === 'editor' && selectedClip && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-amber-300 truncate">
                    Klip: {selectedClip.label}
                  </span>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => handleMoveClip(-1)} title="Geser Kiri" className="rounded border border-white/10 bg-white/5 p-1 hover:bg-white/15">
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => handleMoveClip(1)} title="Geser Kanan" className="rounded border border-white/10 bg-white/5 p-1 hover:bg-white/15">
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={handleDuplicateClip} title="Duplikat" className="rounded border border-white/10 bg-white/5 p-1 hover:bg-white/15">
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => handleRemoveClip(selectedClip.id)} title="Hapus" className="rounded border border-red-500/30 bg-red-500/10 p-1 text-red-300 hover:bg-red-500/25">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/15 py-2 text-[11px] font-semibold text-amber-200 hover:bg-amber-400 hover:text-zinc-950"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload Media</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAddBlankClip}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 py-2 text-[11px] font-semibold text-zinc-200 hover:bg-white/15"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>+ Scene Warna</span>
                  </button>
                </div>

                {/* Durasi / Trim */}
                <div className="space-y-1 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-zinc-300">Durasi Klip</span>
                    <span className="font-mono text-amber-300">{selectedClip.durationSec.toFixed(1)}s</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={30}
                    step={0.5}
                    value={selectedClip.durationSec}
                    onPointerDown={beginSliderEdit}
                    onPointerUp={endSliderEdit}
                    onChange={(e) => updateSelectedClip({ durationSec: Number(e.target.value) })}
                    className="h-1.5 w-full cursor-pointer accent-amber-400"
                  />
                </div>

                {/* Speed */}
                <div className="space-y-1.5 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                  <div className="flex items-center justify-between text-[11px] text-zinc-300">
                    <span className="flex items-center gap-1"><Gauge className="h-3 w-3 text-amber-400" /> Kecepatan</span>
                    <span className="font-mono text-amber-300">{selectedClip.speed ?? 1}×</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {SPEED_OPTIONS.map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => {
                          pushHistory();
                          updateSelectedClip({ speed: sp });
                        }}
                        className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${
                          (selectedClip.speed ?? 1) === sp
                            ? 'border-amber-400 bg-amber-400 text-zinc-950'
                            : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                        }`}
                      >
                        {sp}×
                      </button>
                    ))}
                  </div>
                </div>

                {/* Transisi & Gerak */}
                <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                  <div className="text-[11px] font-semibold text-zinc-300">Transisi Masuk</div>
                  <div className="grid grid-cols-4 gap-1">
                    {EXTENDED_TRANSITIONS.map((tr) => (
                      <button
                        key={tr.key}
                        type="button"
                        title={`${tr.category}: ${tr.label}`}
                        onClick={() => updateSelectedClip({ transition: tr.key })}
                        className={`truncate rounded border px-1 py-1 text-[10px] font-semibold ${
                          (selectedClip.transition ?? 'cut') === tr.key
                            ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                            : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                        }`}
                      >
                        {tr.label}
                      </button>
                    ))}
                  </div>
                  <div className="text-[11px] font-semibold text-zinc-300 pt-1">Gerak Kamera (Ken Burns)</div>
                  <div className="grid grid-cols-3 gap-1">
                    {MOTION_OPTIONS.map((m) => (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => updateSelectedClip({ motion: m.key })}
                        className={`rounded border py-1 text-[10px] font-semibold ${
                          (selectedClip.motion ?? 'none') === m.key
                            ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                            : 'border-white/10 bg-white/5 text-zinc-300'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Transform + Fade + Audio Klip */}
                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateSelectedClip({ flipX: !selectedClip.flipX })}
                    className={`flex flex-col items-center gap-0.5 rounded-lg border py-1.5 text-[10px] ${
                      selectedClip.flipX ? 'border-amber-400 bg-amber-400/15 text-amber-200' : 'border-white/10 bg-white/5 text-zinc-300'
                    }`}
                  >
                    <FlipHorizontal2 className="h-3.5 w-3.5" />
                    <span>Flip</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelectedClip({ rotate: ((selectedClip.rotate ?? 0) + 90) % 360 })}
                    className="flex flex-col items-center gap-0.5 rounded-lg border border-white/10 bg-white/5 py-1.5 text-[10px] text-zinc-300 hover:bg-white/15"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    <span>Putar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelectedClip({ fadeIn: !selectedClip.fadeIn })}
                    className={`flex flex-col items-center gap-0.5 rounded-lg border py-1.5 text-[10px] ${
                      selectedClip.fadeIn ? 'border-emerald-400 bg-emerald-400/15 text-emerald-200' : 'border-white/10 bg-white/5 text-zinc-300'
                    }`}
                  >
                    <span className="font-bold">IN</span>
                    <span>Fade</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelectedClip({ fadeOut: !selectedClip.fadeOut })}
                    className={`flex flex-col items-center gap-0.5 rounded-lg border py-1.5 text-[10px] ${
                      selectedClip.fadeOut ? 'border-emerald-400 bg-emerald-400/15 text-emerald-200' : 'border-white/10 bg-white/5 text-zinc-300'
                    }`}
                  >
                    <span className="font-bold">OUT</span>
                    <span>Fade</span>
                  </button>
                </div>

                {selectedClip.mediaType === 'video' && (
                  <div className="space-y-1 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-zinc-300">Volume Klip Asli</span>
                      <button
                        type="button"
                        onClick={() => updateSelectedClip({ muted: !selectedClip.muted })}
                        className="text-[10px] font-semibold text-amber-300"
                      >
                        {selectedClip.muted ? 'Muted' : `${selectedClip.volume ?? 100}%`}
                      </button>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={selectedClip.volume ?? 100}
                      onChange={(e) => updateSelectedClip({ volume: Number(e.target.value), muted: false })}
                      className="h-1.5 w-full cursor-pointer accent-emerald-400"
                    />
                  </div>
                )}
              </div>
            )}

            {activeTab === 'filters' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-amber-300">LUT Sinematik</span>
                  <button
                    type="button"
                    onClick={() => {
                      pushHistory();
                      setActiveFilter('none');
                      setGrade(DEFAULT_GRADE);
                    }}
                    className="text-[10px] text-zinc-400 hover:text-amber-300"
                  >
                    Reset Semua
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {FILTER_PRESETS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        pushHistory();
                        setActiveFilter(f.id);
                      }}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-[11px] font-semibold transition ${
                        activeFilter === f.id
                          ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                          : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: f.swatch }} />
                      <span className="truncate">{f.label}</span>
                    </button>
                  ))}
                </div>
                <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                  {[
                    { k: 'brightness' as const, label: 'Brightness', min: 50, max: 160, unit: '%' },
                    { k: 'contrast' as const, label: 'Contrast', min: 50, max: 180, unit: '%' },
                    { k: 'saturate' as const, label: 'Saturation', min: 0, max: 200, unit: '%' },
                    { k: 'warmth' as const, label: 'Warmth', min: 0, max: 80, unit: '%' },
                    { k: 'hue' as const, label: 'Hue Shift', min: -90, max: 90, unit: '°' },
                    { k: 'fade' as const, label: 'Matte Fade', min: 0, max: 100, unit: '%' },
                    { k: 'grain' as const, label: 'Film Grain', min: 0, max: 100, unit: '%' },
                    { k: 'vignette' as const, label: 'Vignette', min: 0, max: 100, unit: '%' },
                  ].map((s) => (
                    <div key={s.k} className="space-y-0.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-zinc-300">{s.label}</span>
                        <span className="font-mono text-amber-300">{grade[s.k]}{s.unit}</span>
                      </div>
                      <input
                        type="range"
                        min={s.min}
                        max={s.max}
                        value={grade[s.k]}
                        onPointerDown={beginSliderEdit}
                        onPointerUp={endSliderEdit}
                        onChange={(e) => setGrade((prev) => ({ ...prev, [s.k]: Number(e.target.value) }))}
                        className="h-1.5 w-full cursor-pointer accent-amber-400"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'captions' && (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-white/5 p-1">
                  {[
                    { id: 'add' as const, label: 'Teks' },
                    { id: 'credits' as const, label: 'Credits' },
                    { id: 'wm' as const, label: 'Watermark' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setCaptionMode(m.id)}
                      className={`rounded-md py-1 text-[11px] font-semibold ${
                        captionMode === m.id ? 'bg-amber-400 text-zinc-950' : 'text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {captionMode === 'add' && (
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={handleAddOverlay}
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/15 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-400 hover:text-zinc-950"
                    >
                      <Type className="h-3.5 w-3.5" />
                      <span>+ Tambah Teks di {formatTime(currentTime)}</span>
                    </button>

                    {textOverlays.length > 0 && (
                      <div className="space-y-1">
                        {textOverlays.map((ov) => (
                          <div
                            key={ov.id}
                            className={`flex items-center justify-between rounded-lg border px-2 py-1.5 text-[11px] ${
                              selectedOverlayId === ov.id
                                ? 'border-amber-400 bg-amber-400/15 text-white'
                                : 'border-white/10 bg-white/5 text-zinc-300'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedOverlayId(ov.id);
                                setCurrentTime(ov.startSec);
                              }}
                              className="flex-1 truncate text-left"
                            >
                              {ov.text || '(kosong)'}{' '}
                              <span className="text-[10px] text-zinc-500">
                                {ov.startSec.toFixed(1)}s–{ov.endSec.toFixed(1)}s
                              </span>
                            </button>
                            <button type="button" onClick={() => handleRemoveOverlay(ov.id)} className="ml-2 text-zinc-400 hover:text-red-400">
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {selectedOverlay && (
                      <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                        <textarea
                          rows={2}
                          value={selectedOverlay.text}
                          onChange={(e) => updateSelectedOverlay({ text: e.target.value })}
                          placeholder="Tulis teks / hook / subtitle..."
                          className="w-full rounded-lg border border-white/10 bg-black/40 p-2 text-xs text-white outline-none focus:border-amber-400"
                        />
                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <label className="space-y-0.5 text-zinc-300">
                            <span>Mulai (dtk)</span>
                            <input
                              type="number"
                              step={0.1}
                              min={0}
                              max={totalDuration}
                              value={selectedOverlay.startSec}
                              onChange={(e) => updateSelectedOverlay({ startSec: Math.max(0, Number(e.target.value)) })}
                              className="w-full rounded border border-white/10 bg-black/40 px-2 py-1 text-white"
                            />
                          </label>
                          <label className="space-y-0.5 text-zinc-300">
                            <span>Selesai (dtk)</span>
                            <input
                              type="number"
                              step={0.1}
                              min={0.5}
                              max={totalDuration}
                              value={selectedOverlay.endSec}
                              onChange={(e) =>
                                updateSelectedOverlay({
                                  endSec: Math.min(totalDuration, Math.max(selectedOverlay.startSec + 0.5, Number(e.target.value))),
                                })
                              }
                              className="w-full rounded border border-white/10 bg-black/40 px-2 py-1 text-white"
                            />
                          </label>
                        </div>
                        <div className="grid grid-cols-4 gap-1">
                          {(['none', 'fade', 'pop', 'slide-up', 'typewriter', 'bounce', 'neon', 'glitch', 'zoom-in'] as OverlayAnim[]).map((an) => (
                            <button
                              key={an}
                              type="button"
                              onClick={() => updateSelectedOverlay({ animation: an })}
                              className={`rounded border py-1 text-[10px] font-semibold capitalize ${
                                selectedOverlay.animation === an
                                  ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                                  : 'border-white/10 bg-white/5 text-zinc-300'
                              }`}
                            >
                              {an}
                            </button>
                          ))}
                        </div>
                        <div className="grid grid-cols-2 gap-2 items-center">
                          <label className="flex items-center gap-2 text-[11px] text-zinc-300">
                            <span>Warna</span>
                            <input
                              type="color"
                              value={selectedOverlay.color}
                              onChange={(e) => updateSelectedOverlay({ color: e.target.value })}
                              className="h-6 w-10 cursor-pointer rounded border border-white/10 bg-transparent"
                            />
                          </label>
                          <label className="space-y-0.5 text-[10px] text-zinc-300">
                            <span>Ukuran {selectedOverlay.fontSize}</span>
                            <input
                              type="range"
                              min={20}
                              max={96}
                              value={selectedOverlay.fontSize}
                              onChange={(e) => updateSelectedOverlay({ fontSize: Number(e.target.value) })}
                              className="h-1 w-full accent-amber-400"
                            />
                          </label>
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex justify-between text-[10px] text-zinc-300">
                            <span>Opasitas Latar Pill</span>
                            <span>{selectedOverlay.bgOpacity}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={95}
                            value={selectedOverlay.bgOpacity}
                            onChange={(e) => updateSelectedOverlay({ bgOpacity: Number(e.target.value) })}
                            className="h-1.5 w-full accent-amber-400"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {captionMode === 'credits' && (
                  <div className="space-y-2.5">
                    <label className="block space-y-1 text-[11px] text-zinc-300">
                      <span>Judul Pembuka (0–2.2 detik awal)</span>
                      <input
                        type="text"
                        value={creditsOpening}
                        onChange={(e) => setCreditsOpening(e.target.value)}
                        placeholder="Misal: PROMO SPESIAL HARI INI"
                        className="w-full rounded-lg border border-white/10 bg-black/40 px-2.5 py-2 text-xs text-white outline-none focus:border-amber-400"
                      />
                    </label>
                    <label className="block space-y-1 text-[11px] text-zinc-300">
                      <span>Closing Credits (2.2 detik terakhir)</span>
                      <input
                        type="text"
                        value={creditsClosing}
                        onChange={(e) => setCreditsClosing(e.target.value)}
                        placeholder="TRISUMA STUDIO"
                        className="w-full rounded-lg border border-white/10 bg-black/40 px-2.5 py-2 text-xs text-white outline-none focus:border-amber-400"
                      />
                    </label>
                  </div>
                )}

                {captionMode === 'wm' && (
                  <div className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    <label className="flex items-center gap-2 text-xs text-white">
                      <input
                        type="checkbox"
                        checked={showWatermark}
                        onChange={(e) => setShowWatermark(e.target.checked)}
                        className="accent-amber-400"
                      />
                      <span>Tampilkan Watermark Brand</span>
                    </label>
                    <input
                      type="text"
                      value={watermarkText}
                      onChange={(e) => setWatermarkText(e.target.value)}
                      disabled={!showWatermark}
                      className="w-full rounded-lg border border-white/10 bg-black/40 px-2.5 py-2 text-xs text-white disabled:opacity-40"
                    />
                  </div>
                )}
              </div>
            )}

            {activeTab === 'soundtracks' && (
              <div className="space-y-3">
                <div className="space-y-1 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-zinc-300">Volume Soundtrack Synth</span>
                    <span className="font-mono text-amber-300">{musicMuted ? 'Muted' : `${musicVolume}%`}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={musicVolume}
                    onChange={(e) => {
                      setMusicVolume(Number(e.target.value));
                      setMusicMuted(false);
                    }}
                    className="h-1.5 w-full cursor-pointer accent-amber-400"
                  />
                </div>
                <div className="space-y-1.5">
                  {PRO_SOUNDTRACKS.map((track) => {
                    const active = soundtrack === track.id;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => {
                          pushHistory();
                          setSoundtrack(track.id);
                          flashToast(`Audio "${track.title}" dipilih — tekan Play untuk dengarkan!`);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                          active
                            ? 'border-amber-400 bg-amber-400/15 text-white'
                            : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-bold">{track.title}</div>
                          <div className="text-[10px] text-zinc-400">{track.mood}{track.bpm > 0 ? ` • ${track.bpm} BPM` : ''}</div>
                        </div>
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: track.accent }} />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'aspect-ratio' && (
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wide text-amber-300">Rasio Kanvas Output</div>
                {(Object.keys(ASPECT_CONFIG) as AspectRatioOption[]).map((key) => {
                  const cfg = ASPECT_CONFIG[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        pushHistory();
                        setAspectRatio(key);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition ${
                        aspectRatio === key
                          ? 'border-amber-400 bg-amber-400/15 text-white'
                          : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-bold">{cfg.label}</div>
                        <div className="text-[10px] text-zinc-400">{cfg.desc} ({cfg.w}×{cfg.h}px)</div>
                      </div>
                      {aspectRatio === key && <Check className="h-4 w-4 text-amber-400" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* BOTTOM MULTI-TRACK TIMELINE */}
      <section className="border-t border-white/10 bg-zinc-950/98 px-3 py-2">
        <div className="mb-1.5 flex items-center justify-between text-[10px] text-zinc-400">
          <div className="flex items-center gap-2">
            <span className="font-bold uppercase tracking-wider text-zinc-300">Multi-Track Timeline</span>
            <span className="hidden sm:inline text-zinc-500">Shortcut: Space Play · S Split · Ctrl+Z Undo</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setTimelineZoom((z) => Math.max(32, z - 16))}
              aria-label="Perkecil Timeline"
              className="rounded p-1 hover:bg-white/10"
            >
              <ZoomOut className="h-3 w-3" />
            </button>
            <span className="font-mono text-[10px]">{timelineZoom}px/s</span>
            <button
              type="button"
              onClick={() => setTimelineZoom((z) => Math.min(160, z + 16))}
              aria-label="Perbesar Timeline"
              className="rounded p-1 hover:bg-white/10"
            >
              <ZoomIn className="h-3 w-3" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="relative select-none" style={{ width: `${timelineWidthPx}px` }}>
            {/* Time Ruler (Scrubbable) */}
            <div
              ref={rulerRef}
              onPointerDown={(e) => {
                scrubbingRef.current = true;
                scrubAtClientX(e.clientX);
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // ignore
                }
              }}
              onPointerMove={(e) => {
                if (scrubbingRef.current) scrubAtClientX(e.clientX);
              }}
              onPointerUp={() => {
                scrubbingRef.current = false;
              }}
              className="relative h-5 cursor-ew-resize border-b border-white/10 bg-zinc-900/60"
            >
              {Array.from({ length: tickCount }).map((_, sec) => (
                <div
                  key={sec}
                  className="absolute top-0 flex flex-col items-start"
                  style={{ left: `${sec * timelineZoom}px` }}
                >
                  <div className="h-2.5 w-px bg-white/30" />
                  <span className="pl-0.5 font-mono text-[9px] text-zinc-500">{sec}s</span>
                </div>
              ))}
            </div>

            {/* Track 1: Video / Media */}
            <div className="relative mt-1 flex h-11 items-center rounded bg-zinc-900/40">
              {clipSegments.map(({ clip, start, effectiveDur }) => {
                const isSel = clip.id === selectedClip?.id;
                return (
                  <button
                    key={clip.id}
                    type="button"
                    onClick={() => {
                      setSelectedClipId(clip.id);
                      setActiveTab('editor');
                    }}
                    className={`absolute top-0.5 bottom-0.5 flex flex-col justify-between overflow-hidden rounded-md border bg-gradient-to-r px-2 py-1 text-left transition ${clip.color} ${
                      isSel ? 'border-amber-300 ring-1 ring-amber-300 z-10' : 'border-white/20 opacity-90 hover:opacity-100'
                    }`}
                    style={{
                      left: `${start * timelineZoom}px`,
                      width: `${Math.max(24, effectiveDur * timelineZoom - 2)}px`,
                    }}
                  >
                    <span className="truncate text-[10px] font-bold text-white drop-shadow">{clip.label}</span>
                    <div className="flex items-center justify-between text-[9px] text-white/85">
                      <span>{effectiveDur.toFixed(1)}s</span>
                      <span className="uppercase">{clip.transition && clip.transition !== 'cut' ? clip.transition : ''}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Track 2: Text Overlays */}
            <div className="relative mt-1 h-6 rounded bg-zinc-900/40">
              {textOverlays.map((ov) => (
                <button
                  key={ov.id}
                  type="button"
                  onClick={() => {
                    setSelectedOverlayId(ov.id);
                    setActiveTab('captions');
                    setCaptionMode('add');
                    setCurrentTime(ov.startSec);
                  }}
                  className={`absolute top-0.5 bottom-0.5 flex items-center overflow-hidden rounded border px-1.5 text-[9px] font-semibold ${
                    selectedOverlayId === ov.id
                      ? 'border-amber-400 bg-amber-500/35 text-amber-100'
                      : 'border-cyan-400/40 bg-cyan-500/20 text-cyan-200'
                  }`}
                  style={{
                    left: `${ov.startSec * timelineZoom}px`,
                    width: `${Math.max(24, (ov.endSec - ov.startSec) * timelineZoom)}px`,
                  }}
                >
                  <span className="truncate">{ov.text || 'Teks'}</span>
                </button>
              ))}
            </div>

            {/* Track 3: Audio Waveform */}
            <div
              onClick={() => setActiveTab('soundtracks')}
              className="relative mt-1 flex h-6 cursor-pointer items-center gap-[2px] overflow-hidden rounded bg-emerald-950/35 px-1 border border-emerald-500/20"
              style={{ width: `${Math.max(40, totalDuration * timelineZoom)}px` }}
            >
              {soundtrack === 'none' ? (
                <span className="text-[9px] text-zinc-500">Tanpa soundtrack</span>
              ) : (
                waveformBars.map((bar, i) => (
                  <span
                    key={i}
                    className={`flex-1 rounded-full ${musicMuted ? 'bg-zinc-600/40' : 'bg-emerald-400/65'}`}
                    style={{ height: `${Math.round(bar * 85)}%` }}
                  />
                ))
              )}
            </div>

            {/* Playhead Line */}
            <div
              className="pointer-events-none absolute top-0 bottom-0 z-20 w-0.5 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]"
              style={{ left: `${currentTime * timelineZoom}px` }}
            >
              <div className="absolute -top-0.5 -left-[5px] h-2.5 w-3 rounded-b bg-amber-400" />
            </div>
          </div>
        </div>
      </section>

      {/* BOTTOM 6-TAB BAR */}
      <nav className="grid grid-cols-6 border-t border-white/10 bg-black/95 px-1 py-1.5">
        {BOTTOM_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[10px] font-semibold transition ${
                isActive ? 'bg-amber-400/15 text-amber-300' : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
      <div className="border-t border-white/10 bg-black/80 px-3 py-3">
        <VideoFxAudioPanel
          totalDurationSec={Math.max(1, Number(totalDuration) || 10)}
          audioTracks={localAudioTracks}
          onAudioTracksChange={setLocalAudioTracks}
          fxLayers={fxLayers}
          onFxLayersChange={(next) => { setFxLayers(next); setMediaTick((n) => n + 1); }}
          imageOverlays={imageOverlays}
          onImageOverlaysChange={(next) => { setImageOverlays(next); setMediaTick((n) => n + 1); }}
          selectedTransition={selectedTransition}
          onTransitionChange={(next) => {
            setSelectedTransition(next);
            setClips((prev) =>
              prev.map((c, idx) =>
                idx > 0 ? { ...c, transition: next as TimelineClip['transition'] } : c
              )
            );
            flashToast(`Transisi "${next}" diterapkan ke semua potongan klip.`);
          }}
          resolutionPreset={resolutionPreset}
          onResolutionChange={setResolutionPreset}
          onImportSrt={(cues: SrtCue[]) => {
            if (cues.length === 0) {
              flashToast('File SRT kosong atau format tidak valid.');
              return;
            }
            const imported: VideoTextOverlay[] = cues.map((cue, idx) => ({
              id: `srt-${Date.now()}-${idx}`,
              text: cue.text,
              startSec: Number(cue.startSec.toFixed(2)),
              endSec: Number(Math.max(cue.startSec + 0.5, cue.endSec).toFixed(2)),
              x: 0.5,
              y: 0.84,
              fontSize: 34,
              color: '#ffffff',
              bgOpacity: 0.65,
              animation: 'fade',
            }));
            setTextOverlays((prev) => [...prev, ...imported]);
            flashToast(`${imported.length} subtitle SRT ditambahkan ke timeline!`);
          }}
          srtCuesForExport={textOverlays.map((o) => ({ startSec: o.startSec, endSec: o.endSec, text: o.text }))}
        />
      </div>
    </div>
  );
}