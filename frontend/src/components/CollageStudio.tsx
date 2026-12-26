'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Upload,
  Download,
  Trash2,
  RotateCcw,
  RotateCw,
  ArrowLeftRight,
  ZoomIn,
  Sparkles,
  Type,
  SlidersHorizontal,
  LayoutGrid,
  FlipHorizontal2,
  Undo2,
  Redo2,
  Copy,
  Plus,
  Check,
  Move,
  ImagePlus,
  Palette,
  X,
  AlignLeft,
  AlignCenter,
  AlignRight,
} from 'lucide-react';

type LayoutId =
  | '2-col'
  | '2-row'
  | '2-hero-left'
  | '3-col'
  | '3-hero'
  | '4-grid'
  | '4-hero'
  | '4-strip'
  | '5-editorial'
  | '6-grid'
  | '6-hero'
  | '7-gallery'
  | '9-grid';

type Box = [number, number, number, number];

interface LayoutDef {
  id: LayoutId;
  label: string;
  slots: number;
  boxes: Box[];
}

interface FilterDef {
  id: string;
  label: string;
  css: string;
  swatch: string;
}

interface RatioDef {
  id: string;
  label: string;
  w: number;
  h: number;
}

interface SlotData {
  url: string | null;
  fit: 'cover' | 'contain';
  zoom: number;
  panX: number; // -100..100
  panY: number; // -100..100
  rotate: number;
  flipX: boolean;
  brightness: number;
  contrast: number;
  saturate: number;
  filterId: string; // 'global' or FilterDef.id
}

interface TextLayer {
  id: string;
  text: string;
  x: number; // 0..1
  y: number; // 0..1
  fontSize: number;
  fontFamily: 'sans' | 'serif' | 'mono';
  color: string;
  bgColor: string;
  bgOpacity: number; // 0..100
  align: 'left' | 'center' | 'right';
  bold: boolean;
  shadow: boolean;
}

interface CollageSnapshot {
  layoutId: LayoutId;
  ratioId: string;
  slots: SlotData[];
  gap: number;
  radius: number;
  padding: number;
  shadow: number;
  bgMode: 'solid' | 'gradient';
  bgColor: string;
  bgColor2: string;
  frameBorder: number;
  frameColor: string;
  filterId: string;
  texts: TextLayer[];
  showWatermark: boolean;
  watermarkText: string;
}

interface CachedRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const MAX_SLOTS = 9;
const MAX_EXPORT_EDGE = 3840;

const LAYOUTS: LayoutDef[] = [
  { id: '2-col', label: '2 Samping', slots: 2, boxes: [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]] },
  { id: '2-row', label: '2 Tumpuk', slots: 2, boxes: [[0, 0, 1, 0.5], [0, 0.5, 1, 0.5]] },
  { id: '2-hero-left', label: '2 Hero', slots: 2, boxes: [[0, 0, 0.65, 1], [0.65, 0, 0.35, 1]] },
  { id: '3-col', label: '3 Kolom', slots: 3, boxes: [[0, 0, 1 / 3, 1], [1 / 3, 0, 1 / 3, 1], [2 / 3, 0, 1 / 3, 1]] },
  { id: '3-hero', label: '3 Sinema', slots: 3, boxes: [[0, 0, 1, 0.58], [0, 0.58, 0.5, 0.42], [0.5, 0.58, 0.5, 0.42]] },
  { id: '4-grid', label: '4 Grid', slots: 4, boxes: [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]] },
  {
    id: '4-hero',
    label: '4 Hero',
    slots: 4,
    boxes: [[0, 0, 0.62, 1], [0.62, 0, 0.38, 1 / 3], [0.62, 1 / 3, 0.38, 1 / 3], [0.62, 2 / 3, 0.38, 1 / 3]],
  },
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
    id: '7-gallery',
    label: '7 Galeri',
    slots: 7,
    boxes: [
      [0, 0, 0.5, 0.45], [0.5, 0, 0.5, 0.45],
      [0, 0.45, 0.5, 0.275], [0.5, 0.45, 0.5, 0.275],
      [0, 0.725, 1 / 3, 0.275], [1 / 3, 0.725, 1 / 3, 0.275], [2 / 3, 0.725, 1 / 3, 0.275],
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

const FILTERS: FilterDef[] = [
  { id: 'normal', label: 'Asli', css: 'none', swatch: '#71717a' },
  { id: 'bright', label: 'Cerah', css: 'brightness(110%) contrast(106%) saturate(114%)', swatch: '#fde047' },
  { id: 'warm', label: 'Hangat', css: 'sepia(22%) saturate(118%) brightness(104%)', swatch: '#fb923c' },
  { id: 'golden', label: 'Golden', css: 'sepia(28%) saturate(132%) brightness(106%) contrast(104%)', swatch: '#f59e0b' },
  { id: 'teal-orange', label: 'Teal Cine', css: 'contrast(118%) saturate(120%) hue-rotate(-8deg)', swatch: '#06b6d4' },
  { id: 'cinema', label: 'Sinematik', css: 'contrast(118%) saturate(108%) sepia(14%)', swatch: '#6366f1' },
  { id: 'moody', label: 'Moody', css: 'contrast(124%) brightness(90%) saturate(82%)', swatch: '#475569' },
  { id: 'vivid', label: 'Vivid', css: 'saturate(148%) contrast(110%)', swatch: '#ec4899' },
  { id: 'bw', label: 'B&W', css: 'grayscale(100%) contrast(120%)', swatch: '#e4e4e7' },
  { id: 'vintage', label: 'Vintage', css: 'sepia(38%) contrast(96%) brightness(106%)', swatch: '#d97706' },
];

const BG_PRESETS = [
  { id: 'white', label: 'Putih', c1: '#ffffff', c2: '#e2e8f0' },
  { id: 'cream', label: 'Krem', c1: '#f5efe6', c2: '#e7d9c4' },
  { id: 'sage', label: 'Sage', c1: '#eef1ef', c2: '#cbd5cd' },
  { id: 'rose', label: 'Blush', c1: '#fff1f2', c2: '#fecdd3' },
  { id: 'amber', label: 'Sunset', c1: '#fef3c7', c2: '#fdba74' },
  { id: 'slate', label: 'Slate', c1: '#1e293b', c2: '#0f172a' },
  { id: 'charcoal', label: 'Charcoal', c1: '#27272a', c2: '#09090b' },
  { id: 'obsidian', label: 'Obsidian', c1: '#0e1110', c2: '#1f2937' },
];

const RATIOS: RatioDef[] = [
  { id: '1:1', label: '1:1 Feed', w: 1200, h: 1200 },
  { id: '4:5', label: '4:5 IG', w: 1080, h: 1350 },
  { id: '9:16', label: '9:16 Story', w: 1080, h: 1920 },
  { id: '16:9', label: '16:9 Wide', w: 1920, h: 1080 },
  { id: '4:3', label: '4:3 Klasik', w: 1440, h: 1080 },
  { id: '3:2', label: '3:2 Foto', w: 1500, h: 1000 },
];

function createEmptySlot(): SlotData {
  return {
    url: null,
    fit: 'cover',
    zoom: 1,
    panX: 0,
    panY: 0,
    rotate: 0,
    flipX: false,
    brightness: 100,
    contrast: 100,
    saturate: 100,
    filterId: 'global',
  };
}

function createEmptySlots(): SlotData[] {
  return Array.from({ length: MAX_SLOTS }, () => createEmptySlot());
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

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
}

function getFontCss(family: TextLayer['fontFamily']): string {
  if (family === 'serif') return 'Georgia, "Times New Roman", serif';
  if (family === 'mono') return 'ui-monospace, SFMono-Regular, Menlo, monospace';
  return 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
}

function buildSlotFilter(globalFilterId: string, slot: SlotData): string {
  const targetId = slot.filterId === 'global' ? globalFilterId : slot.filterId;
  const preset = FILTERS.find((f) => f.id === targetId)?.css ?? 'none';
  const parts: string[] = [];
  if (preset !== 'none') parts.push(preset);
  if (slot.brightness !== 100) parts.push(`brightness(${slot.brightness}%)`);
  if (slot.contrast !== 100) parts.push(`contrast(${slot.contrast}%)`);
  if (slot.saturate !== 100) parts.push(`saturate(${slot.saturate}%)`);
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export default function CollageStudio() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const batchFileRef = useRef<HTMLInputElement | null>(null);
  const slotFileRef = useRef<HTMLInputElement | null>(null);
  const imgCacheRef = useRef<Record<string, HTMLImageElement>>({});
  const createdUrlsRef = useRef<string[]>([]);
  const slotRectsRef = useRef<CachedRect[]>([]);
  const textHitBoxesRef = useRef<Record<string, CachedRect>>({});
  const pendingUploadSlotRef = useRef<number | null>(null);
  const pendingHistRef = useRef<CollageSnapshot | null>(null);

  const dragRef = useRef<
    | { kind: 'text'; id: string; offX: number; offY: number }
    | { kind: 'pan'; slotIdx: number; startX: number; startY: number; origPanX: number; origPanY: number }
    | null
  >(null);

  const [panelTab, setPanelTab] = useState<'layout' | 'slot' | 'gaya' | 'teks'>('layout');
  const [layoutId, setLayoutId] = useState<LayoutId>('5-editorial');
  const [ratioId, setRatioId] = useState<string>('4:5');
  const [slots, setSlots] = useState<SlotData[]>(() => createEmptySlots());
  const [selectedIdx, setSelectedIdx] = useState<number | null>(0);
  const [swapFromIdx, setSwapFromIdx] = useState<number | null>(null);
  const [dropHoverIdx, setDropHoverIdx] = useState<number | null>(null);

  // Gaya & Frame
  const [gap, setGap] = useState(14);
  const [padding, setPadding] = useState(18);
  const [radius, setRadius] = useState(18);
  const [shadow, setShadow] = useState(18);
  const [bgMode, setBgMode] = useState<'solid' | 'gradient'>('solid');
  const [bgColor, setBgColor] = useState('#f5efe6');
  const [bgColor2, setBgColor2] = useState('#e7d9c4');
  const [frameBorder, setFrameBorder] = useState(0);
  const [frameColor, setFrameColor] = useState('#ffffff');
  const [filterId, setFilterId] = useState('normal');

  // Multi-Text & Watermark
  const [texts, setTexts] = useState<TextLayer[]>([]);
  const [selectedTextId, setSelectedTextId] = useState<string>('');
  const [showWatermark, setShowWatermark] = useState(false);
  const [watermarkText, setWatermarkText] = useState('Made with TRISUMA STUDIO');

  // Export
  const [exportFormat, setExportFormat] = useState<'png' | 'jpeg' | 'webp'>('png');
  const [exportScale, setExportScale] = useState<1 | 1.5 | 2>(1);
  const [exportQuality, setExportQuality] = useState(92);
  const [exporting, setExporting] = useState(false);

  // Snap guides while dragging text
  const [snapGuide, setSnapGuide] = useState<{ cx: boolean; cy: boolean }>({ cx: false, cy: false });

  // Undo / Redo
  const [historyPast, setHistoryPast] = useState<CollageSnapshot[]>([]);
  const [historyFuture, setHistoryFuture] = useState<CollageSnapshot[]>([]);

  const [imgTick, setImgTick] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const flashToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const urlsRef = createdUrlsRef;
    return () => {
      for (const u of urlsRef.current) {
        try {
          URL.revokeObjectURL(u);
        } catch {
          // ignore revoke error
        }
      }
    };
  }, []);

  const layout = useMemo(
    () => LAYOUTS.find((l) => l.id === layoutId) ?? LAYOUTS[0],
    [layoutId]
  );

  const ratio = useMemo(
    () => RATIOS.find((r) => r.id === ratioId) ?? RATIOS[1],
    [ratioId]
  );

  const filledCount = useMemo(
    () => slots.slice(0, layout.slots).filter((s) => Boolean(s.url)).length,
    [slots, layout.slots]
  );

  const selectedSlot = selectedIdx !== null && selectedIdx < layout.slots ? slots[selectedIdx] : null;
  const selectedText = texts.find((t) => t.id === selectedTextId) ?? null;

  const snapshotCurrent = useCallback(
    (): CollageSnapshot => ({
      layoutId,
      ratioId,
      slots: slots.map((s) => ({ ...s })),
      gap,
      radius,
      padding,
      shadow,
      bgMode,
      bgColor,
      bgColor2,
      frameBorder,
      frameColor,
      filterId,
      texts: texts.map((t) => ({ ...t })),
      showWatermark,
      watermarkText,
    }),
    [
      bgColor,
      bgColor2,
      bgMode,
      filterId,
      frameBorder,
      frameColor,
      gap,
      layoutId,
      padding,
      radius,
      ratioId,
      shadow,
      showWatermark,
      slots,
      texts,
      watermarkText,
    ]
  );

  const pushHistory = useCallback(
    (entry?: CollageSnapshot) => {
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

  const applySnapshot = useCallback((s: CollageSnapshot) => {
    setLayoutId(s.layoutId);
    setRatioId(s.ratioId);
    setSlots(s.slots.map((item) => ({ ...item })));
    setGap(s.gap);
    setRadius(s.radius);
    setPadding(s.padding);
    setShadow(s.shadow);
    setBgMode(s.bgMode);
    setBgColor(s.bgColor);
    setBgColor2(s.bgColor2);
    setFrameBorder(s.frameBorder);
    setFrameColor(s.frameColor);
    setFilterId(s.filterId);
    setTexts(s.texts.map((t) => ({ ...t })));
    setShowWatermark(s.showWatermark);
    setWatermarkText(s.watermarkText);
  }, []);

  const handleUndo = useCallback(() => {
    if (historyPast.length === 0) return;
    const prev = historyPast[historyPast.length - 1];
    setHistoryPast((p) => p.slice(0, -1));
    setHistoryFuture((f) => [snapshotCurrent(), ...f.slice(0, 29)]);
    applySnapshot(prev);
  }, [applySnapshot, historyPast, snapshotCurrent]);

  const handleRedo = useCallback(() => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    setHistoryFuture((f) => f.slice(1));
    setHistoryPast((p) => [...p.slice(-29), snapshotCurrent()]);
    applySnapshot(next);
  }, [applySnapshot, historyFuture, snapshotCurrent]);

  // Preload images into cache asynchronously (ESLint safe)
  useEffect(() => {
    const cache = imgCacheRef.current;
    for (const s of slots) {
      if (!s.url) continue;
      if (!cache[s.url]) {
        const im = new Image();
        if (s.url.startsWith('http')) im.crossOrigin = 'anonymous';
        im.onload = () => setImgTick((t) => t + 1);
        im.src = s.url;
        cache[s.url] = im;
      }
    }
  }, [slots]);

  // Core Canvas Renderer (reused for live preview & HD export)
  const renderToCanvas = useCallback(
    (targetCanvas: HTMLCanvasElement, scaleMultiplier: number, forExport: boolean) => {
      const baseW = ratio.w;
      const baseH = ratio.h;
      const maxRequested = Math.max(baseW, baseH) * scaleMultiplier;
      const safeScale =
        maxRequested > MAX_EXPORT_EDGE ? MAX_EXPORT_EDGE / Math.max(baseW, baseH) : scaleMultiplier;

      const cw = Math.round(baseW * safeScale);
      const ch = Math.round(baseH * safeScale);
      if (targetCanvas.width !== cw || targetCanvas.height !== ch) {
        targetCanvas.width = cw;
        targetCanvas.height = ch;
      }
      const ctx = targetCanvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);

      // Background
      if (bgMode === 'gradient') {
        const grad = ctx.createLinearGradient(0, 0, cw, ch);
        grad.addColorStop(0, bgColor);
        grad.addColorStop(1, bgColor2);
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = bgColor;
      }
      ctx.fillRect(0, 0, cw, ch);

      const padPx = padding * safeScale;
      const gapPx = gap * safeScale;
      const radPx = radius * safeScale;
      const borderPx = frameBorder * safeScale;
      const shadowPx = shadow * safeScale;

      const innerW = Math.max(10, cw - padPx * 2);
      const innerH = Math.max(10, ch - padPx * 2);

      const newSlotRects: CachedRect[] = [];
      const newHitBoxes: Record<string, CachedRect> = {};

      // Draw Slots
      for (let i = 0; i < layout.slots; i++) {
        const box = layout.boxes[i];
        const halfGap = gapPx / 2;
        const leftGap = box[0] > 0.001 ? halfGap : 0;
        const topGap = box[1] > 0.001 ? halfGap : 0;
        const rightGap = box[0] + box[2] < 0.999 ? halfGap : 0;
        const bottomGap = box[1] + box[3] < 0.999 ? halfGap : 0;

        const rx = padPx + box[0] * innerW + leftGap;
        const ry = padPx + box[1] * innerH + topGap;
        const rw = Math.max(10, box[2] * innerW - leftGap - rightGap);
        const rh = Math.max(10, box[3] * innerH - topGap - bottomGap);

        newSlotRects.push({ x: rx / cw, y: ry / ch, w: rw / cw, h: rh / ch });

        const slot = slots[i];
        const img = slot?.url ? imgCacheRef.current[slot.url] : undefined;
        const imgReady = Boolean(img && img.complete && img.naturalWidth > 0);

        // Drop shadow behind rounded card
        if (shadowPx > 0 && imgReady) {
          ctx.save();
          ctx.shadowColor = 'rgba(0,0,0,0.32)';
          ctx.shadowBlur = shadowPx;
          ctx.shadowOffsetY = shadowPx * 0.25;
          ctx.fillStyle = frameBorder > 0 ? frameColor : bgColor;
          drawRoundedRect(ctx, rx, ry, rw, rh, radPx);
          ctx.fill();
          ctx.restore();
        }

        // Clipped image / placeholder
        ctx.save();
        drawRoundedRect(ctx, rx, ry, rw, rh, radPx);
        ctx.clip();

        if (slot && img && imgReady) {
          ctx.fillStyle = bgColor;
          ctx.fillRect(rx, ry, rw, rh);

          ctx.filter = buildSlotFilter(filterId, slot);
          ctx.translate(rx + rw / 2, ry + rh / 2);

          const natW = img.naturalWidth;
          const natH = img.naturalHeight;
          const swapAxes = Math.abs(slot.rotate % 180) === 90;
          const effW = swapAxes ? rh : rw;
          const effH = swapAxes ? rw : rh;

          const baseScale =
            slot.fit === 'contain'
              ? Math.min(effW / natW, effH / natH)
              : Math.max(effW / natW, effH / natH);
          const drawW = natW * baseScale * slot.zoom;
          const drawH = natH * baseScale * slot.zoom;

          const shiftX = (slot.panX / 100) * Math.max(0, (drawW - effW) * 0.65 + effW * 0.18);
          const shiftY = (slot.panY / 100) * Math.max(0, (drawH - effH) * 0.65 + effH * 0.18);

          ctx.translate(shiftX, shiftY);
          ctx.rotate((slot.rotate * Math.PI) / 180);
          ctx.scale(slot.flipX ? -1 : 1, 1);
          ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
          ctx.filter = 'none';
        } else {
          ctx.fillStyle = 'rgba(113,113,122,0.16)';
          ctx.fillRect(rx, ry, rw, rh);
          if (!forExport) {
            ctx.strokeStyle =
              dropHoverIdx === i ? '#f59e0b' : 'rgba(161,161,170,0.45)';
            ctx.lineWidth = Math.max(2, 2.5 * safeScale);
            ctx.setLineDash([10 * safeScale, 8 * safeScale]);
            drawRoundedRect(ctx, rx + 6 * safeScale, ry + 6 * safeScale, rw - 12 * safeScale, rh - 12 * safeScale, Math.max(4, radPx - 4));
            ctx.stroke();
            ctx.setLineDash([]);

            const fs = Math.max(16, Math.round(Math.min(rw, rh) * 0.11));
            ctx.fillStyle = dropHoverIdx === i ? '#f59e0b' : 'rgba(113,113,122,0.85)';
            ctx.font = `700 ${fs}px system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`+ Foto ${i + 1}`, rx + rw / 2, ry + rh / 2);
          }
        }
        ctx.restore();

        // Optional Frame Border
        if (borderPx > 0) {
          ctx.save();
          ctx.strokeStyle = frameColor;
          ctx.lineWidth = borderPx;
          drawRoundedRect(ctx, rx + borderPx / 2, ry + borderPx / 2, rw - borderPx, rh - borderPx, radPx);
          ctx.stroke();
          ctx.restore();
        }

        // Selection / Swap Outline (preview only)
        if (!forExport) {
          if (swapFromIdx === i) {
            ctx.save();
            ctx.strokeStyle = '#06b6d4';
            ctx.lineWidth = Math.max(4, 6 * safeScale);
            drawRoundedRect(ctx, rx + 3, ry + 3, rw - 6, rh - 6, radPx);
            ctx.stroke();
            ctx.restore();
          } else if (selectedIdx === i && !selectedTextId) {
            ctx.save();
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = Math.max(3, 5 * safeScale);
            drawRoundedRect(ctx, rx + 2.5, ry + 2.5, rw - 5, rh - 5, radPx);
            ctx.stroke();
            ctx.restore();
          } else if (dropHoverIdx === i && imgReady) {
            ctx.save();
            ctx.fillStyle = 'rgba(245,158,11,0.22)';
            drawRoundedRect(ctx, rx, ry, rw, rh, radPx);
            ctx.fill();
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = Math.max(4, 6 * safeScale);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // Snap Center Guidelines while dragging text
      if (!forExport && (snapGuide.cx || snapGuide.cy)) {
        ctx.save();
        ctx.strokeStyle = 'rgba(251,191,36,0.85)';
        ctx.lineWidth = Math.max(2, 2.5 * safeScale);
        ctx.setLineDash([8 * safeScale, 6 * safeScale]);
        if (snapGuide.cx) {
          ctx.beginPath();
          ctx.moveTo(cw / 2, 0);
          ctx.lineTo(cw / 2, ch);
          ctx.stroke();
        }
        if (snapGuide.cy) {
          ctx.beginPath();
          ctx.moveTo(0, ch / 2);
          ctx.lineTo(cw, ch / 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Text Overlays
      const fontRatio = Math.min(cw, ch) / 960;
      for (const layer of texts) {
        if (!layer.text.trim()) continue;
        const fs = Math.max(18, Math.round(layer.fontSize * fontRatio));
        const lh = fs * 1.24;
        const lines = layer.text.split('\n');
        ctx.save();
        ctx.font = `${layer.bold ? '800' : '500'} ${fs}px ${getFontCss(layer.fontFamily)}`;
        ctx.textAlign = layer.align;
        ctx.textBaseline = 'middle';

        const maxLineW = Math.max(...lines.map((ln) => ctx.measureText(ln).width), fs);
        const padX = fs * 0.45;
        const padY = fs * 0.28;
        const boxW = maxLineW + padX * 2;
        const boxH = lines.length * lh + padY * 2;
        const cx = layer.x * cw;
        const cy = layer.y * ch;
        const bx = cx - boxW / 2;
        const by = cy - boxH / 2;

        if (!forExport) {
          newHitBoxes[layer.id] = { x: bx / cw, y: by / ch, w: boxW / cw, h: boxH / ch };
        }

        if (layer.bgOpacity > 0) {
          ctx.save();
          ctx.globalAlpha = layer.bgOpacity / 100;
          ctx.fillStyle = layer.bgColor;
          drawRoundedRect(ctx, bx, by, boxW, boxH, fs * 0.3);
          ctx.fill();
          ctx.restore();
        }

        if (layer.shadow) {
          ctx.shadowColor = 'rgba(0,0,0,0.55)';
          ctx.shadowBlur = 10 * fontRatio;
          ctx.shadowOffsetY = 3 * fontRatio;
        }
        ctx.fillStyle = layer.color;

        const textAnchorX =
          layer.align === 'left'
            ? bx + padX
            : layer.align === 'right'
            ? bx + boxW - padX
            : cx;
        const firstLineY = cy - ((lines.length - 1) * lh) / 2;
        for (let i = 0; i < lines.length; i++) {
          ctx.fillText(lines[i], textAnchorX, firstLineY + i * lh);
        }

        if (!forExport && selectedTextId === layer.id) {
          ctx.shadowBlur = 0;
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = Math.max(2, 3 * safeScale);
          ctx.setLineDash([8 * safeScale, 5 * safeScale]);
          drawRoundedRect(ctx, bx - 6, by - 6, boxW + 12, boxH + 12, fs * 0.32);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Watermark Pill
      if (showWatermark && watermarkText.trim()) {
        const wmFs = Math.max(14, Math.round(20 * fontRatio));
        ctx.save();
        ctx.font = `600 ${wmFs}px system-ui, sans-serif`;
        const txt = watermarkText.trim();
        const tw = ctx.measureText(txt).width;
        const bw = tw + wmFs * 1.4;
        const bh = wmFs * 1.85;
        const wx = cw - bw - Math.round(24 * fontRatio);
        const wy = ch - bh - Math.round(24 * fontRatio);
        ctx.fillStyle = 'rgba(9,9,11,0.52)';
        drawRoundedRect(ctx, wx, wy, bw, bh, bh / 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.94)';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, wx + wmFs * 0.7, wy + bh / 2);
        ctx.restore();
      }

      ctx.restore();

      if (!forExport) {
        slotRectsRef.current = newSlotRects;
        textHitBoxesRef.current = newHitBoxes;
      }
    },
    [
      bgColor,
      bgColor2,
      bgMode,
      dropHoverIdx,
      filterId,
      frameBorder,
      frameColor,
      gap,
      layout,
      padding,
      radius,
      ratio,
      selectedIdx,
      selectedTextId,
      shadow,
      showWatermark,
      slots,
      snapGuide,
      swapFromIdx,
      texts,
      watermarkText,
    ]
  );

  // Live Canvas Sync (no setState inside effect)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderToCanvas(canvas, 1, false);
  }, [renderToCanvas, imgTick]);

  // Upload Helpers
  const assignFilesToSlots = (files: FileList | null, targetSlotIdx?: number) => {
    if (!files || files.length === 0) return;
    const valid = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (valid.length === 0) {
      flashToast('Pilih file gambar (JPG, PNG, WebP).');
      return;
    }

    pushHistory();
    const urls = valid.map((file) => {
      const u = URL.createObjectURL(file);
      createdUrlsRef.current.push(u);
      return u;
    });

    setSlots((prev) => {
      const next = prev.map((s) => ({ ...s }));
      if (targetSlotIdx !== undefined && urls.length === 1) {
        next[targetSlotIdx] = { ...createEmptySlot(), url: urls[0] };
      } else {
        let cursor = targetSlotIdx ?? 0;
        for (const u of urls) {
          let chosen = -1;
          if (targetSlotIdx !== undefined && cursor < layout.slots) {
            chosen = cursor++;
          } else {
            chosen = next.findIndex((s, idx) => idx < layout.slots && !s.url);
            if (chosen === -1) {
              chosen = cursor % layout.slots;
              cursor++;
            }
          }
          next[chosen] = { ...createEmptySlot(), url: u };
        }
      }
      return next;
    });

    if (targetSlotIdx !== undefined) {
      setSelectedIdx(targetSlotIdx);
      setSelectedTextId('');
    }
    flashToast(`${urls.length} foto masuk ke kolase!`);
  };

  const updateSelectedSlot = (patch: Partial<SlotData>) => {
    if (selectedIdx === null) return;
    setSlots((prev) => prev.map((s, idx) => (idx === selectedIdx ? { ...s, ...patch } : s)));
  };

  const clearSlot = (idx: number) => {
    pushHistory();
    setSlots((prev) => prev.map((s, i) => (i === idx ? createEmptySlot() : s)));
  };

  const handleSwapOrSelectSlot = (idx: number) => {
    if (swapFromIdx !== null) {
      if (swapFromIdx !== idx) {
        pushHistory();
        setSlots((prev) => {
          const next = [...prev];
          const temp = next[swapFromIdx];
          next[swapFromIdx] = next[idx];
          next[idx] = temp;
          return next;
        });
        flashToast(`Slot ${swapFromIdx + 1} ↔ Slot ${idx + 1} ditukar!`);
      }
      setSwapFromIdx(null);
      setSelectedIdx(idx);
      setSelectedTextId('');
      return;
    }

    setSelectedIdx(idx);
    setSelectedTextId('');
    if (!slots[idx]?.url) {
      pendingUploadSlotRef.current = idx;
      slotFileRef.current?.click();
    } else {
      setPanelTab('slot');
    }
  };

  // Text Overlay Helpers
  const handleAddText = () => {
    pushHistory();
    const layer: TextLayer = {
      id: `txt-${Date.now()}`,
      text: 'Judul Kolase',
      x: 0.5,
      y: texts.length === 0 ? 0.86 : 0.14 + (texts.length % 3) * 0.1,
      fontSize: 54,
      fontFamily: 'sans',
      color: '#ffffff',
      bgColor: '#09090b',
      bgOpacity: 60,
      align: 'center',
      bold: true,
      shadow: true,
    };
    setTexts((prev) => [...prev, layer]);
    setSelectedTextId(layer.id);
    setPanelTab('teks');
    flashToast('Teks ditambahkan — seret langsung di kanvas!');
  };

  const updateSelectedText = (patch: Partial<TextLayer>) => {
    if (!selectedTextId) return;
    setTexts((prev) => prev.map((t) => (t.id === selectedTextId ? { ...t, ...patch } : t)));
  };

  const removeText = useCallback(
    (id: string) => {
      pushHistory();
      setTexts((prev) => prev.filter((t) => t.id !== id));
      if (selectedTextId === id) setSelectedTextId('');
    },
    [pushHistory, selectedTextId]
  );

  // Canvas Pointer Coordinates
  const getCanvasNorm = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
      w: rect.width,
      h: rect.height,
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasNorm(e.clientX, e.clientY);
    if (!pt) return;

    // 1. Cek hit teks (paling atas dulu)
    for (let i = texts.length - 1; i >= 0; i--) {
      const layer = texts[i];
      const box = textHitBoxesRef.current[layer.id];
      if (!box) continue;
      if (pt.x >= box.x && pt.x <= box.x + box.w && pt.y >= box.y && pt.y <= box.y + box.h) {
        setSelectedTextId(layer.id);
        setPanelTab('teks');
        pendingHistRef.current = snapshotCurrent();
        dragRef.current = { kind: 'text', id: layer.id, offX: layer.x - pt.x, offY: layer.y - pt.y };
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        return;
      }
    }

    // 2. Cek hit slot foto
    const hitIdx = slotRectsRef.current.findIndex(
      (r) => pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h
    );
    if (hitIdx !== -1) {
      if (swapFromIdx !== null) {
        handleSwapOrSelectSlot(hitIdx);
        return;
      }
      setSelectedTextId('');
      setSelectedIdx(hitIdx);
      const targetSlot = slots[hitIdx];
      if (targetSlot?.url) {
        setPanelTab('slot');
        pendingHistRef.current = snapshotCurrent();
        dragRef.current = {
          kind: 'pan',
          slotIdx: hitIdx,
          startX: e.clientX,
          startY: e.clientY,
          origPanX: targetSlot.panX,
          origPanY: targetSlot.panY,
        };
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      } else {
        pendingUploadSlotRef.current = hitIdx;
        slotFileRef.current?.click();
      }
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (drag.kind === 'text') {
      const pt = getCanvasNorm(e.clientX, e.clientY);
      if (!pt) return;
      let nx = pt.x + drag.offX;
      let ny = pt.y + drag.offY;
      const snapX = Math.abs(nx - 0.5) < 0.022;
      const snapY = Math.abs(ny - 0.5) < 0.022;
      if (snapX) nx = 0.5;
      if (snapY) ny = 0.5;
      setSnapGuide({ cx: snapX, cy: snapY });
      const clampX = Math.max(0.05, Math.min(0.95, nx));
      const clampY = Math.max(0.05, Math.min(0.95, ny));
      setTexts((prev) => prev.map((t) => (t.id === drag.id ? { ...t, x: clampX, y: clampY } : t)));
    } else if (drag.kind === 'pan') {
      const dx = (e.clientX - drag.startX) * 0.45;
      const dy = (e.clientY - drag.startY) * 0.45;
      const nextX = Math.max(-100, Math.min(100, Math.round(drag.origPanX + dx)));
      const nextY = Math.max(-100, Math.min(100, Math.round(drag.origPanY + dy)));
      setSlots((prev) =>
        prev.map((s, idx) => (idx === drag.slotIdx ? { ...s, panX: nextX, panY: nextY } : s))
      );
    }
  };

  const handleCanvasPointerUp = () => {
    if (dragRef.current) {
      dragRef.current = null;
      setSnapGuide({ cx: false, cy: false });
      endSliderEdit();
    }
  };

  // Native File Drag & Drop onto Canvas
  const handleCanvasDragOver = (e: React.DragEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const pt = getCanvasNorm(e.clientX, e.clientY);
    if (!pt) return;
    const hitIdx = slotRectsRef.current.findIndex(
      (r) => pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h
    );
    setDropHoverIdx(hitIdx !== -1 ? hitIdx : null);
  };

  const handleCanvasDrop = (e: React.DragEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const pt = getCanvasNorm(e.clientX, e.clientY);
    const hitIdx = pt
      ? slotRectsRef.current.findIndex(
          (r) => pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h
        )
      : -1;
    setDropHoverIdx(null);
    assignFilesToSlots(e.dataTransfer.files, hitIdx !== -1 ? hitIdx : undefined);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedTextId) {
        e.preventDefault();
        removeText(selectedTextId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRedo, handleUndo, removeText, selectedTextId]);

  // Export HD Blob
  const renderExportBlob = async (format: 'png' | 'jpeg' | 'webp'): Promise<Blob | null> => {
    const off = document.createElement('canvas');
    renderToCanvas(off, exportScale, true);
    const mime =
      format === 'jpeg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png';
    const q = format === 'png' ? 1 : exportQuality / 100;
    return await new Promise<Blob | null>((resolve) => {
      off.toBlob((blob) => resolve(blob), mime, q);
    });
  };

  const handleDownload = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const blob = await renderExportBlob(exportFormat);
      if (!blob) {
        flashToast('Gagal merender file kolase.');
        return;
      }
      const ext = exportFormat === 'jpeg' ? 'jpg' : exportFormat;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `trisuma-kolase-${layout.id}-${Date.now()}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 2500);
      flashToast(
        `Berhasil ekspor ${ext.toUpperCase()} (${(blob.size / (1024 * 1024)).toFixed(2)} MB)!`
      );
    } finally {
      setExporting(false);
    }
  };

  const handleCopyClipboard = async () => {
    if (typeof ClipboardItem === 'undefined' || !navigator.clipboard?.write) {
      flashToast('Browser ini belum mendukung copy gambar langsung.');
      return;
    }
    setExporting(true);
    try {
      const blob = await renderExportBlob('png');
      if (!blob) {
        flashToast('Gagal membuat gambar clipboard.');
        return;
      }
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      flashToast('Kolase disalin ke clipboard — siap paste ke WA/Canva!');
    } catch {
      flashToast('Izin clipboard ditolak browser. Gunakan tombol Unduh.');
    } finally {
      setExporting(false);
    }
  };

  const handleResetAll = () => {
    pushHistory();
    setSlots(createEmptySlots());
    setTexts([]);
    setSelectedIdx(0);
    setSelectedTextId('');
    setSwapFromIdx(null);
    flashToast('Kanvas kolase direset.');
  };

  return (
    <div className="flex min-h-[calc(100vh-110px)] flex-col overflow-hidden rounded-2xl border border-white/10 bg-zinc-950 text-zinc-100 shadow-2xl">
      {/* Hidden File Inputs */}
      <input
        ref={batchFileRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => {
          assignFilesToSlots(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={slotFileRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          assignFilesToSlots(e.target.files, pendingUploadSlotRef.current ?? undefined);
          pendingUploadSlotRef.current = null;
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* TOP BAR */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-zinc-950/95 px-3 py-2.5 sm:px-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 text-zinc-950 shadow">
            <LayoutGrid className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold text-white">
              <span>Collage Studio Pro</span>
              <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                {filledCount}/{layout.slots} Foto
              </span>
            </div>
            <p className="hidden text-[10px] text-zinc-400 sm:block">
              Seret foto ke slot · Geser langsung di kanvas · Ctrl+Z Undo · Export PNG/JPG/WebP HD
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-0.5 rounded-lg border border-white/10 bg-white/5 p-0.5">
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

          <button
            type="button"
            onClick={() => batchFileRef.current?.click()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 text-xs font-semibold text-zinc-100 hover:bg-white/15"
          >
            <ImagePlus className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden sm:inline">Upload Banyak</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopyClipboard()}
            disabled={exporting}
            title="Salin PNG ke Clipboard"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 text-xs font-medium text-zinc-200 hover:bg-white/15 disabled:opacity-40"
          >
            <Copy className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Salin</span>
          </button>

          <button
            type="button"
            onClick={() => void handleDownload()}
            disabled={exporting}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-orange-400 px-3 text-xs font-bold text-zinc-950 shadow hover:brightness-105 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{exporting ? 'Merender...' : `Unduh ${exportFormat.toUpperCase()}`}</span>
          </button>
        </div>
      </header>

      {/* WORKSPACE */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* LIVE CANVAS STAGE */}
        <section
          className="relative flex min-h-[340px] flex-1 flex-col items-center justify-center bg-[#09090b] p-4 select-none"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.06) 1px, transparent 0)',
            backgroundSize: '20px 20px',
          }}
        >
          {swapFromIdx !== null && (
            <div className="mb-2 flex items-center gap-2 rounded-full border border-cyan-400/50 bg-cyan-500/20 px-3 py-1 text-xs font-semibold text-cyan-200">
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span>Klik slot tujuan untuk menukar dengan Slot {swapFromIdx + 1}</span>
              <button
                type="button"
                onClick={() => setSwapFromIdx(null)}
                className="rounded-full bg-cyan-400/20 p-0.5 hover:bg-cyan-400 hover:text-zinc-950"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}

          <canvas
            ref={canvasRef}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerCancel={handleCanvasPointerUp}
            onDragOver={handleCanvasDragOver}
            onDragLeave={() => setDropHoverIdx(null)}
            onDrop={handleCanvasDrop}
            className="max-h-[62vh] max-w-full w-auto h-auto rounded-lg shadow-[0_24px_70px_rgba(0,0,0,0.85)] cursor-grab active:cursor-grabbing"
          />

          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[11px] text-zinc-400">
            <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5">
              <Move className="h-3 w-3 text-amber-400" /> Drag foto untuk geser · Drag teks untuk pindah
            </span>
            <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-mono text-zinc-300">
              {Math.min(MAX_EXPORT_EDGE, Math.round(ratio.w * exportScale))}×
              {Math.min(MAX_EXPORT_EDGE, Math.round(ratio.h * exportScale))} px
            </span>
          </div>

          {toast && (
            <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 rounded-full border border-amber-400/40 bg-zinc-900/95 px-4 py-1.5 text-xs font-medium text-amber-200 shadow-lg">
              {toast}
            </div>
          )}
        </section>

        {/* INSPECTOR PANEL */}
        <aside className="flex w-full flex-col border-t border-white/10 bg-zinc-950/95 lg:w-[360px] lg:border-t-0 lg:border-l">
          {/* Tabs */}
          <div className="grid grid-cols-4 border-b border-white/10 bg-black/50 p-1">
            {[
              { id: 'layout' as const, label: 'Layout', icon: LayoutGrid },
              { id: 'slot' as const, label: 'Slot', icon: SlidersHorizontal },
              { id: 'gaya' as const, label: 'Gaya', icon: Palette },
              { id: 'teks' as const, label: 'Teks', icon: Type },
            ].map((t) => {
              const Icon = t.icon;
              const active = panelTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPanelTab(t.id)}
                  className={`flex flex-col items-center gap-0.5 rounded-lg py-1.5 text-[10px] font-semibold transition ${
                    active ? 'bg-amber-400/15 text-amber-300' : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Scrollable Body */}
          <div className="max-h-[42vh] flex-1 space-y-4 overflow-y-auto p-3.5 lg:max-h-none">
            {panelTab === 'layout' && (
              <>
                {/* Rasio */}
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-amber-300">
                    Rasio Kanvas
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {RATIOS.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          pushHistory();
                          setRatioId(r.id);
                        }}
                        className={`rounded-lg border px-2 py-2 text-[11px] font-semibold transition ${
                          ratioId === r.id
                            ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                            : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                        }`}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Grid Templates */}
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-amber-300">
                    Pilih Layout ({LAYOUTS.length})
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {LAYOUTS.map((l) => {
                      const active = layoutId === l.id;
                      return (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => {
                            pushHistory();
                            setLayoutId(l.id);
                            if (selectedIdx !== null && selectedIdx >= l.slots) setSelectedIdx(0);
                          }}
                          className={`flex flex-col items-center gap-1 rounded-xl border p-2 transition ${
                            active
                              ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                              : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          <div className="relative h-8 w-10 overflow-hidden rounded bg-zinc-900">
                            {l.boxes.map((b, bi) => (
                              <div
                                key={bi}
                                className={`absolute rounded-[1px] border border-zinc-950 ${
                                  active ? 'bg-amber-400/80' : 'bg-zinc-500/70'
                                }`}
                                style={{
                                  left: `${b[0] * 100}%`,
                                  top: `${b[1] * 100}%`,
                                  width: `${b[2] * 100}%`,
                                  height: `${b[3] * 100}%`,
                                }}
                              />
                            ))}
                          </div>
                          <span className="truncate text-[10px] font-semibold">{l.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Quick Slot Picker */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wide text-zinc-300">
                      Slot Foto
                    </span>
                    <button
                      type="button"
                      onClick={handleResetAll}
                      className="inline-flex items-center gap-1 text-[10px] text-zinc-400 hover:text-red-400"
                    >
                      <RotateCcw className="h-3 w-3" /> Reset Semua
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {Array.from({ length: layout.slots }).map((_, idx) => {
                      const hasImg = Boolean(slots[idx]?.url);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleSwapOrSelectSlot(idx)}
                          className={`rounded-lg border px-2 py-2 text-[11px] font-semibold transition ${
                            swapFromIdx === idx
                              ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                              : selectedIdx === idx && !selectedTextId
                              ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                              : hasImg
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                              : 'border-white/10 bg-white/5 text-zinc-400 hover:bg-white/10'
                          }`}
                        >
                          {hasImg ? `Foto ${idx + 1}` : `+ Slot ${idx + 1}`}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {panelTab === 'slot' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-amber-300">
                    Edit Slot {selectedIdx !== null ? selectedIdx + 1 : '-'}
                  </span>
                  {selectedIdx !== null && (
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          pendingUploadSlotRef.current = selectedIdx;
                          slotFileRef.current?.click();
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-400/40 bg-amber-400/15 px-2 py-1 text-[10px] font-semibold text-amber-200 hover:bg-amber-400 hover:text-zinc-950"
                      >
                        <Upload className="h-3 w-3" /> Ganti
                      </button>
                      <button
                        type="button"
                        onClick={() => setSwapFromIdx(selectedIdx)}
                        className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-2 py-1 text-[10px] font-semibold text-cyan-200 hover:bg-cyan-400 hover:text-zinc-950"
                      >
                        <ArrowLeftRight className="h-3 w-3" /> Tukar
                      </button>
                    </div>
                  )}
                </div>

                {!selectedSlot || !selectedSlot.url ? (
                  <button
                    type="button"
                    onClick={() => {
                      pendingUploadSlotRef.current = selectedIdx ?? 0;
                      slotFileRef.current?.click();
                    }}
                    className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-white/[0.03] py-8 text-xs text-zinc-400 hover:border-amber-400/60 hover:text-amber-200"
                  >
                    <Upload className="h-6 w-6" />
                    <span>Pilih atau unggah foto untuk slot ini</span>
                  </button>
                ) : (
                  <>
                    {/* Fit / Transform */}
                    <div className="grid grid-cols-4 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedSlot({ fit: selectedSlot.fit === 'cover' ? 'contain' : 'cover' })
                        }
                        className="rounded-lg border border-white/10 bg-white/5 py-1.5 text-[10px] font-semibold text-zinc-200 hover:bg-white/15"
                      >
                        {selectedSlot.fit === 'cover' ? 'Cover' : 'Utuh'}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSelectedSlot({ flipX: !selectedSlot.flipX })}
                        className={`flex items-center justify-center gap-1 rounded-lg border py-1.5 text-[10px] font-semibold ${
                          selectedSlot.flipX
                            ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                            : 'border-white/10 bg-white/5 text-zinc-300'
                        }`}
                      >
                        <FlipHorizontal2 className="h-3 w-3" /> Flip
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSelectedSlot({ rotate: (selectedSlot.rotate + 90) % 360 })}
                        className="flex items-center justify-center gap-1 rounded-lg border border-white/10 bg-white/5 py-1.5 text-[10px] font-semibold text-zinc-200 hover:bg-white/15"
                      >
                        <RotateCw className="h-3 w-3" /> Putar
                      </button>
                      <button
                        type="button"
                        onClick={() => selectedIdx !== null && clearSlot(selectedIdx)}
                        className="flex items-center justify-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 py-1.5 text-[10px] font-semibold text-red-300 hover:bg-red-500/25"
                      >
                        <Trash2 className="h-3 w-3" /> Hapus
                      </button>
                    </div>

                    {/* Zoom & Pan */}
                    <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                      <div className="space-y-0.5">
                        <div className="flex justify-between text-[11px]">
                          <span className="flex items-center gap-1 text-zinc-300">
                            <ZoomIn className="h-3 w-3 text-amber-400" /> Zoom
                          </span>
                          <span className="font-mono text-amber-300">{selectedSlot.zoom.toFixed(2)}×</span>
                        </div>
                        <input
                          type="range"
                          min={0.6}
                          max={3}
                          step={0.05}
                          value={selectedSlot.zoom}
                          onPointerDown={beginSliderEdit}
                          onPointerUp={endSliderEdit}
                          onChange={(e) => updateSelectedSlot({ zoom: Number(e.target.value) })}
                          className="h-1.5 w-full cursor-pointer accent-amber-400"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-0.5">
                          <div className="flex justify-between text-[10px] text-zinc-400">
                            <span>Geser X</span>
                            <span>{selectedSlot.panX}</span>
                          </div>
                          <input
                            type="range"
                            min={-100}
                            max={100}
                            value={selectedSlot.panX}
                            onPointerDown={beginSliderEdit}
                            onPointerUp={endSliderEdit}
                            onChange={(e) => updateSelectedSlot({ panX: Number(e.target.value) })}
                            className="h-1 w-full accent-amber-400"
                          />
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex justify-between text-[10px] text-zinc-400">
                            <span>Geser Y</span>
                            <span>{selectedSlot.panY}</span>
                          </div>
                          <input
                            type="range"
                            min={-100}
                            max={100}
                            value={selectedSlot.panY}
                            onPointerDown={beginSliderEdit}
                            onPointerUp={endSliderEdit}
                            onChange={(e) => updateSelectedSlot({ panY: Number(e.target.value) })}
                            className="h-1 w-full accent-amber-400"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Per-Slot Tone & Filter Override */}
                    <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-zinc-300">Koreksi Khusus Slot</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedSlot({
                              zoom: 1,
                              panX: 0,
                              panY: 0,
                              brightness: 100,
                              contrast: 100,
                              saturate: 100,
                              filterId: 'global',
                            })
                          }
                          className="text-[10px] text-zinc-400 hover:text-amber-300"
                        >
                          Reset
                        </button>
                      </div>
                      {[
                        { k: 'brightness' as const, label: 'Brightness', min: 50, max: 160 },
                        { k: 'contrast' as const, label: 'Contrast', min: 50, max: 180 },
                        { k: 'saturate' as const, label: 'Saturation', min: 0, max: 200 },
                      ].map((item) => (
                        <div key={item.k} className="space-y-0.5">
                          <div className="flex justify-between text-[10px]">
                            <span className="text-zinc-400">{item.label}</span>
                            <span className="font-mono text-amber-300">{selectedSlot[item.k]}%</span>
                          </div>
                          <input
                            type="range"
                            min={item.min}
                            max={item.max}
                            value={selectedSlot[item.k]}
                            onPointerDown={beginSliderEdit}
                            onPointerUp={endSliderEdit}
                            onChange={(e) => updateSelectedSlot({ [item.k]: Number(e.target.value) })}
                            className="h-1 w-full accent-amber-400"
                          />
                        </div>
                      ))}
                      <div className="space-y-1 pt-1">
                        <span className="text-[10px] text-zinc-400">Override Filter Slot</span>
                        <select
                          value={selectedSlot.filterId}
                          onChange={(e) => updateSelectedSlot({ filterId: e.target.value })}
                          className="w-full rounded-lg border border-white/10 bg-zinc-900 px-2 py-1.5 text-xs text-white outline-none focus:border-amber-400"
                        >
                          <option value="global">Ikuti Filter Global</option>
                          {FILTERS.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {panelTab === 'gaya' && (
              <div className="space-y-4">
                {/* Global LUT */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-amber-300">
                    <Sparkles className="h-3.5 w-3.5" /> Filter Global
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          pushHistory();
                          setFilterId(f.id);
                        }}
                        className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
                          filterId === f.id
                            ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                            : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                        }`}
                      >
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: f.swatch }} />
                        <span>{f.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Spacing & Frame */}
                <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                  {[
                    { label: 'Jarak (Gap)', val: gap, min: 0, max: 60, set: setGap, unit: 'px' },
                    { label: 'Padding Luar', val: padding, min: 0, max: 90, set: setPadding, unit: 'px' },
                    { label: 'Kelengkungan Sudut', val: radius, min: 0, max: 80, set: setRadius, unit: 'px' },
                    { label: 'Bayangan Kartu', val: shadow, min: 0, max: 50, set: setShadow, unit: 'px' },
                    { label: 'Border Polaroid', val: frameBorder, min: 0, max: 20, set: setFrameBorder, unit: 'px' },
                  ].map((s) => (
                    <div key={s.label} className="space-y-0.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-zinc-300">{s.label}</span>
                        <span className="font-mono text-amber-300">
                          {s.val}
                          {s.unit}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={s.min}
                        max={s.max}
                        value={s.val}
                        onPointerDown={beginSliderEdit}
                        onPointerUp={endSliderEdit}
                        onChange={(e) => s.set(Number(e.target.value))}
                        className="h-1.5 w-full cursor-pointer accent-amber-400"
                      />
                    </div>
                  ))}
                  {frameBorder > 0 && (
                    <label className="flex items-center justify-between pt-1 text-[11px] text-zinc-300">
                      <span>Warna Border</span>
                      <input
                        type="color"
                        value={frameColor}
                        onChange={(e) => setFrameColor(e.target.value)}
                        className="h-6 w-12 cursor-pointer rounded border border-white/10 bg-transparent"
                      />
                    </label>
                  )}
                </div>

                {/* Background */}
                <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-zinc-300">Latar Belakang</span>
                    <div className="flex rounded-md bg-black/40 p-0.5 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setBgMode('solid')}
                        className={`rounded px-2 py-0.5 font-semibold ${
                          bgMode === 'solid' ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400'
                        }`}
                      >
                        Solid
                      </button>
                      <button
                        type="button"
                        onClick={() => setBgMode('gradient')}
                        className={`rounded px-2 py-0.5 font-semibold ${
                          bgMode === 'gradient' ? 'bg-amber-400 text-zinc-950' : 'text-zinc-400'
                        }`}
                      >
                        Gradasi
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {BG_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          pushHistory();
                          setBgColor(p.c1);
                          setBgColor2(p.c2);
                        }}
                        className="flex flex-col items-center gap-1 rounded-lg border border-white/10 p-1 hover:border-amber-400"
                      >
                        <span
                          className="h-5 w-full rounded"
                          style={{
                            background:
                              bgMode === 'gradient'
                                ? `linear-gradient(135deg, ${p.c1}, ${p.c2})`
                                : p.c1,
                          }}
                        />
                        <span className="text-[9px] text-zinc-400">{p.label}</span>
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-3 pt-1 text-[11px] text-zinc-300">
                    <label className="flex items-center gap-1.5">
                      <span>Warna 1</span>
                      <input
                        type="color"
                        value={bgColor}
                        onChange={(e) => setBgColor(e.target.value)}
                        className="h-6 w-9 cursor-pointer rounded border border-white/10 bg-transparent"
                      />
                    </label>
                    {bgMode === 'gradient' && (
                      <label className="flex items-center gap-1.5">
                        <span>Warna 2</span>
                        <input
                          type="color"
                          value={bgColor2}
                          onChange={(e) => setBgColor2(e.target.value)}
                          className="h-6 w-9 cursor-pointer rounded border border-white/10 bg-transparent"
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>
            )}

            {panelTab === 'teks' && (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleAddText}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/15 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-400 hover:text-zinc-950"
                >
                  <Plus className="h-3.5 w-3.5" /> Tambah Layer Teks
                </button>

                {texts.length > 0 && (
                  <div className="space-y-1">
                    {texts.map((t) => (
                      <div
                        key={t.id}
                        className={`flex items-center justify-between rounded-lg border px-2 py-1.5 text-[11px] ${
                          selectedTextId === t.id
                            ? 'border-amber-400 bg-amber-400/15 text-white'
                            : 'border-white/10 bg-white/5 text-zinc-300'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedTextId(t.id)}
                          className="flex-1 truncate text-left"
                        >
                          {t.text || '(kosong)'}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeText(t.id)}
                          className="ml-2 text-zinc-400 hover:text-red-400"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {selectedText && (
                  <div className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                    <textarea
                      rows={2}
                      value={selectedText.text}
                      onChange={(e) => updateSelectedText({ text: e.target.value })}
                      placeholder="Tulis judul / harga / CTA..."
                      className="w-full rounded-lg border border-white/10 bg-black/40 p-2 text-xs text-white outline-none focus:border-amber-400"
                    />
                    <div className="grid grid-cols-3 gap-1">
                      {(['sans', 'serif', 'mono'] as const).map((ff) => (
                        <button
                          key={ff}
                          type="button"
                          onClick={() => updateSelectedText({ fontFamily: ff })}
                          className={`rounded border py-1 text-[10px] font-semibold uppercase ${
                            selectedText.fontFamily === ff
                              ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                              : 'border-white/10 bg-white/5 text-zinc-300'
                          }`}
                        >
                          {ff}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateSelectedText({ align: 'left' })}
                        className={`flex-1 rounded border py-1 flex justify-center ${
                          selectedText.align === 'left'
                            ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                            : 'border-white/10 bg-white/5 text-zinc-300'
                        }`}
                      >
                        <AlignLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSelectedText({ align: 'center' })}
                        className={`flex-1 rounded border py-1 flex justify-center ${
                          selectedText.align === 'center'
                            ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                            : 'border-white/10 bg-white/5 text-zinc-300'
                        }`}
                      >
                        <AlignCenter className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSelectedText({ align: 'right' })}
                        className={`flex-1 rounded border py-1 flex justify-center ${
                          selectedText.align === 'right'
                            ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                            : 'border-white/10 bg-white/5 text-zinc-300'
                        }`}
                      >
                        <AlignRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSelectedText({ bold: !selectedText.bold })}
                        className={`flex-1 rounded border py-1 text-[11px] font-extrabold ${
                          selectedText.bold
                            ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                            : 'border-white/10 bg-white/5 text-zinc-400'
                        }`}
                      >
                        B
                      </button>
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex justify-between text-[10px] text-zinc-300">
                        <span>Ukuran Font</span>
                        <span className="font-mono text-amber-300">{selectedText.fontSize}px</span>
                      </div>
                      <input
                        type="range"
                        min={20}
                        max={120}
                        value={selectedText.fontSize}
                        onChange={(e) => updateSelectedText({ fontSize: Number(e.target.value) })}
                        className="h-1.5 w-full accent-amber-400"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px] text-zinc-300">
                      <label className="flex items-center justify-between rounded border border-white/10 bg-black/30 px-2 py-1">
                        <span>Teks</span>
                        <input
                          type="color"
                          value={selectedText.color}
                          onChange={(e) => updateSelectedText({ color: e.target.value })}
                          className="h-5 w-7 cursor-pointer bg-transparent"
                        />
                      </label>
                      <label className="flex items-center justify-between rounded border border-white/10 bg-black/30 px-2 py-1">
                        <span>Latar</span>
                        <input
                          type="color"
                          value={selectedText.bgColor}
                          onChange={(e) => updateSelectedText({ bgColor: e.target.value })}
                          className="h-5 w-7 cursor-pointer bg-transparent"
                        />
                      </label>
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex justify-between text-[10px] text-zinc-300">
                        <span>Opasitas Latar</span>
                        <span>{selectedText.bgOpacity}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={selectedText.bgOpacity}
                        onChange={(e) => updateSelectedText({ bgOpacity: Number(e.target.value) })}
                        className="h-1.5 w-full accent-amber-400"
                      />
                    </div>
                    <label className="flex items-center gap-2 text-[11px] text-zinc-300">
                      <input
                        type="checkbox"
                        checked={selectedText.shadow}
                        onChange={(e) => updateSelectedText({ shadow: e.target.checked })}
                        className="accent-amber-400"
                      />
                      <span>Bayangan Teks</span>
                    </label>
                  </div>
                )}

                {/* Watermark */}
                <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                  <label className="flex items-center gap-2 text-xs font-medium text-white">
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
                    className="w-full rounded-lg border border-white/10 bg-black/40 px-2.5 py-1.5 text-xs text-white disabled:opacity-40"
                  />
                </div>
              </div>
            )}
          </div>

          {/* STICKY EXPORT SETTINGS FOOTER */}
          <div className="space-y-2 border-t border-white/10 bg-black/70 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-1">
                {(['png', 'jpeg', 'webp'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setExportFormat(fmt)}
                    className={`rounded-md border px-2 py-1 text-[10px] font-bold uppercase ${
                      exportFormat === fmt
                        ? 'border-amber-400 bg-amber-400 text-zinc-950'
                        : 'border-white/10 bg-white/5 text-zinc-300'
                    }`}
                  >
                    {fmt === 'jpeg' ? 'JPG' : fmt}
                  </button>
                ))}
              </div>
              <div className="flex gap-1">
                {([1, 1.5, 2] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setExportScale(sc)}
                    className={`rounded-md border px-2 py-1 text-[10px] font-bold ${
                      exportScale === sc
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : 'border-white/10 bg-white/5 text-zinc-300'
                    }`}
                  >
                    {sc}×
                  </button>
                ))}
              </div>
            </div>
            {exportFormat !== 'png' && (
              <div className="flex items-center gap-2 text-[10px] text-zinc-400">
                <span>Kualitas</span>
                <input
                  type="range"
                  min={70}
                  max={100}
                  value={exportQuality}
                  onChange={(e) => setExportQuality(Number(e.target.value))}
                  className="h-1 flex-1 accent-amber-400"
                />
                <span className="font-mono text-amber-300">{exportQuality}%</span>
              </div>
            )}
            <div className="flex items-center justify-between text-[10px] text-zinc-500">
              <span className="flex items-center gap-1">
                <Check className="h-3 w-3 text-emerald-400" /> Offline HD • Tanpa Upload Server
              </span>
              <span>Maks 3840px</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}