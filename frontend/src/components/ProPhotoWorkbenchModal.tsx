'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Undo2,
  Redo2,
  Download,
  Check,
  Sparkles,
  SlidersHorizontal,
  Palette,
  Layers,
  Type,
  Image as ImageIcon,
  Trash2,
  Eye,
  EyeOff,
  Copy,
  ArrowUp,
  ArrowDown,
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCcw,
  Save,
  Loader2,
  AlertCircle,
  ArrowLeftRight,
  SunMedium,
  Camera,
  Plus,
  Move,
  Wand2,
  Columns,
} from 'lucide-react';
import {
  DEFAULT_PRO_GRADE,
  HSL_CHANNELS,
  PRO_BLEND_OPTIONS,
  PRO_FONT_OPTIONS,
  PRO_LUT_PRESETS,
  type HistogramData,
  type HslChannelKey,
  type ProBlendMode,
  type ProColorGrade,
  type ProImageLayer,
  type ProOverlayLayer,
  type ProRecipe,
  type ProTextLayer,
  applyPresetToGrade,
  cloneGrade,
  computeAutoEnhanceGrade,
  computeCanvasHistogram,
  countProGradeChanges,
  createDefaultTextLayer,
  deleteCustomRecipe,
  exportProDataUrl,
  exportProImageBlob,
  loadCustomRecipes,
  renderGradedBaseToCanvas,
  renderOverlayLayers,
  saveCustomRecipe,
} from '@/lib/pro-canvas-engine';

export interface ProPhotoWorkbenchModalProps {
  imageUrl: string;
  onClose: () => void;
  onApply: (dataUrl: string) => void;
}

type InspectorTab = 'preset' | 'light' | 'detail' | 'hsl' | 'layer';
type ViewMode = 'split' | 'edited' | 'original';
type ExportFormat = 'image/png' | 'image/jpeg' | 'image/webp';

interface HistoryEntry {
  grade: ProColorGrade;
  layers: ProOverlayLayer[];
}

function cloneLayers(list: ProOverlayLayer[]): ProOverlayLayer[] {
  return list.map((l) => ({ ...l }));
}

function isTypingElement(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
}

interface ProSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  unit?: string;
  onChange: (next: number) => void;
  onStart: () => void;
  onEnd: () => void;
}

function ProSlider({
  label,
  value,
  min,
  max,
  step = 1,
  defaultValue = 0,
  unit = '',
  onChange,
  onStart,
  onEnd,
}: ProSliderProps) {
  const modified = value !== defaultValue;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <button
          type="button"
          onDoubleClick={() => {
            onStart();
            onChange(defaultValue);
            onEnd();
          }}
          title="Klik 2× untuk reset nilai"
          className={`text-left transition ${modified ? 'font-semibold text-amber-300' : 'text-zinc-300 hover:text-white'}`}
        >
          {label}
        </button>
        <div className="flex items-center gap-1.5">
          {modified && (
            <button
              type="button"
              onClick={() => {
                onStart();
                onChange(defaultValue);
                onEnd();
              }}
              aria-label={`Reset ${label}`}
              className="text-zinc-500 transition hover:text-amber-300"
            >
              <RotateCcw className="h-2.5 w-2.5" />
            </button>
          )}
          <span className={`font-mono text-[11px] tabular-nums ${modified ? 'text-amber-300' : 'text-zinc-400'}`}>
            {value > 0 && min < 0 ? `+${value}` : value}
            {unit}
          </span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onPointerDown={onStart}
        onPointerUp={onEnd}
        onKeyUp={onEnd}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-zinc-800 accent-amber-400"
      />
    </div>
  );
}

function MiniHistogram({ data }: { data: HistogramData | null }) {
  if (!data) {
    return (
      <div className="flex h-12 items-center justify-center rounded-lg border border-white/10 bg-black/40 text-[10px] text-zinc-500">
        Histogram memuat...
      </div>
    );
  }
  const toPath = (vals: number[]) => {
    const w = 100;
    const h = 36;
    const pts = vals.map((v, i) => {
      const x = (i / Math.max(1, vals.length - 1)) * w;
      const y = h - v * (h - 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return `M0,${h} L${pts.join(' L')} L${w},${h} Z`;
  };
  return (
    <div className="rounded-lg border border-white/10 bg-black/50 p-1.5">
      <svg viewBox="0 0 100 36" className="h-11 w-full" preserveAspectRatio="none" aria-label="RGB Histogram">
        <path d={toPath(data.r)} fill="rgba(239,68,68,0.32)" />
        <path d={toPath(data.g)} fill="rgba(34,197,94,0.30)" />
        <path d={toPath(data.b)} fill="rgba(59,130,246,0.32)" />
        <path d={toPath(data.luma)} fill="rgba(255,255,255,0.22)" stroke="rgba(255,255,255,0.55)" strokeWidth="0.6" />
      </svg>
    </div>
  );
}

export default function ProPhotoWorkbenchModal({
  imageUrl,
  onClose,
  onApply,
}: ProPhotoWorkbenchModalProps) {
  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pixelError, setPixelError] = useState<string | null>(null);

  const [grade, setGrade] = useState<ProColorGrade>(() => cloneGrade(DEFAULT_PRO_GRADE));
  const [layers, setLayers] = useState<ProOverlayLayer[]>([]);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [activePresetId, setActivePresetId] = useState<string>('original');
  const [activeTab, setActiveTab] = useState<InspectorTab>('preset');
  const [activeHslChannel, setActiveHslChannel] = useState<HslChannelKey>('orange');

  const [historyPast, setHistoryPast] = useState<HistoryEntry[]>([]);
  const [historyFuture, setHistoryFuture] = useState<HistoryEntry[]>([]);
  const pendingHistoryRef = useRef<HistoryEntry | null>(null);

  const [snapshot, setSnapshot] = useState<HistoryEntry | null>(null);
  const [recipes, setRecipes] = useState<ProRecipe[]>([]);
  const [recipeName, setRecipeName] = useState('');

  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [splitPos, setSplitPos] = useState(50);
  const [showGrid, setShowGrid] = useState(false);
  const [pickBokehFocus, setPickBokehFocus] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [snapGuide, setSnapGuide] = useState<{ x: boolean; y: boolean }>({ x: false, y: false });
  const [histogram, setHistogram] = useState<HistogramData | null>(null);

  const [showExport, setShowExport] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('image/jpeg');
  const [exportQuality, setExportQuality] = useState(92);
  const [exportMaxEdge, setExportMaxEdge] = useState(0);
  const [busyExport, setBusyExport] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const baseGradedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageCacheRef = useRef(new Map() as Map<string, HTMLImageElement>);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragRef = useRef<
    | null
    | { kind: 'split' }
    | { kind: 'pan'; startX: number; startY: number; origX: number; origY: number }
    | { kind: 'layer'; id: string; offX: number; offY: number }
  >(null);

  const [imageTick, setImageTick] = useState(0);
  const activeChanges = useMemo(() => countProGradeChanges(grade), [grade]);
  const selectedLayer = useMemo(
    () => layers.find((l) => l.id === selectedLayerId) ?? null,
    [layers, selectedLayerId]
  );

  const flashStatus = useCallback((msg: string) => {
    setStatusMsg(msg);
  }, []);

  useEffect(() => {
    if (!statusMsg) return;
    const t = window.setTimeout(() => setStatusMsg(null), 2600);
    return () => window.clearTimeout(t);
  }, [statusMsg]);

  useEffect(() => {
    setRecipes(loadCustomRecipes());
  }, []);

  // Load source image safely
  useEffect(() => {
    let active = true;
    setLoadError(null);
    setSourceImg(null);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!active) return;
      setSourceImg(img);
    };
    img.onerror = () => {
      if (!active) return;
      setLoadError(
        'Gagal memuat foto untuk Pro Lab (kemungkinan koneksi atau izin CORS). Unggah ulang file gambar langsung dari perangkatmu.'
      );
    };
    img.src = imageUrl;
    return () => {
      active = false;
    };
  }, [imageUrl]);

  // Cache uploaded sticker/logo images
  useEffect(() => {
    const cache = imageCacheRef.current;
    const liveIds = new Set(layers.map((l) => l.id));
    for (const key of Array.from(cache.keys())) {
      if (!liveIds.has(key)) cache.delete(key);
    }
    for (const layer of layers) {
      if (layer.kind === 'image' && !cache.has(layer.id)) {
        const im = new Image();
        im.onload = () => {
          cache.set(layer.id, im);
          setImageTick((n) => n + 1);
        };
        im.src = layer.dataUrl;
        cache.set(layer.id, im);
      }
    }
  }, [layers]);

  // Non-passive wheel zoom for clean console
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.14 : -0.14;
      setZoom((prev) => {
        const next = Math.max(0.4, Math.min(4, Number((prev + delta).toFixed(2))));
        if (next <= 1) setPan({ x: 0, y: 0 });
        return next;
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const pushHistory = useCallback((entry: HistoryEntry) => {
    setHistoryPast((prev) => [...prev.slice(-34), { grade: cloneGrade(entry.grade), layers: cloneLayers(entry.layers) }]);
    setHistoryFuture([]);
  }, []);

  const beginSliderEdit = useCallback(() => {
    if (!pendingHistoryRef.current) {
      pendingHistoryRef.current = { grade: cloneGrade(grade), layers: cloneLayers(layers) };
    }
  }, [grade, layers]);

  const endSliderEdit = useCallback(() => {
    if (pendingHistoryRef.current) {
      const start = pendingHistoryRef.current;
      pendingHistoryRef.current = null;
      if (
        JSON.stringify(start.grade) !== JSON.stringify(grade) ||
        JSON.stringify(start.layers) !== JSON.stringify(layers)
      ) {
        pushHistory(start);
      }
    }
  }, [grade, layers, pushHistory]);

  const handleUndo = useCallback(() => {
    if (historyPast.length === 0) return;
    const prev = historyPast[historyPast.length - 1];
    setHistoryPast((list) => list.slice(0, -1));
    setHistoryFuture((list) => [{ grade: cloneGrade(grade), layers: cloneLayers(layers) }, ...list.slice(0, 34)]);
    setGrade(cloneGrade(prev.grade));
    setLayers(cloneLayers(prev.layers));
    setActivePresetId('custom');
  }, [grade, historyPast, layers]);

  const handleRedo = useCallback(() => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    setHistoryFuture((list) => list.slice(1));
    setHistoryPast((list) => [...list.slice(-34), { grade: cloneGrade(grade), layers: cloneLayers(layers) }]);
    setGrade(cloneGrade(next.grade));
    setLayers(cloneLayers(next.layers));
    setActivePresetId('custom');
  }, [grade, historyFuture, layers]);

  // Fast preview pipeline: Pass 1 = graded base canvas (runs only when grade/source changes)
  const [baseTick, setBaseTick] = useState(0);
  useEffect(() => {
    if (!sourceImg) return;
    const raf = window.requestAnimationFrame(() => {
      try {
        const base = renderGradedBaseToCanvas(sourceImg, grade, 960);
        baseGradedCanvasRef.current = base;
        setPixelError(null);
        setHistogram(computeCanvasHistogram(base));
        setBaseTick((n) => n + 1);
      } catch (err) {
        setPixelError(err instanceof Error ? err.message : 'Gagal memproses filter piksel.');
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [sourceImg, grade]);

  // Pass 2 = 60fps compositor (base + overlay layers + Before/After split)
  useEffect(() => {
    const canvas = displayCanvasRef.current;
    const base = baseGradedCanvasRef.current;
    if (!canvas || !base || !sourceImg) return;
    if (canvas.width !== base.width || canvas.height !== base.height) {
      canvas.width = base.width;
      canvas.height = base.height;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (viewMode === 'original') {
      ctx.drawImage(sourceImg, 0, 0, canvas.width, canvas.height);
      return;
    }

    ctx.drawImage(base, 0, 0);
    renderOverlayLayers(ctx, canvas.width, canvas.height, layers, imageCacheRef.current);

    if (viewMode === 'split') {
      const splitX = Math.round(canvas.width * (splitPos / 100));
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, splitX, canvas.height);
      ctx.clip();
      ctx.drawImage(sourceImg, 0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
  }, [baseTick, sourceImg, layers, viewMode, splitPos, imageTick]);

  // Export & Apply handlers
  const handleDownload = useCallback(async () => {
    if (!sourceImg || busyExport) return;
    setBusyExport(true);
    try {
      const blob = await exportProImageBlob({
        sourceImg,
        grade,
        layers,
        imageCache: imageCacheRef.current,
        format: exportFormat,
        quality: exportQuality,
        maxEdge: exportMaxEdge,
      });
      const ext = exportFormat === 'image/png' ? 'png' : exportFormat === 'image/webp' ? 'webp' : 'jpg';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `trisuma-pro-${Date.now()}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setShowExport(false);
      flashStatus(`Berhasil ekspor ${ext.toUpperCase()} (${(blob.size / 1024).toFixed(0)} KB).`);
    } catch (err) {
      flashStatus(err instanceof Error ? err.message : 'Gagal ekspor gambar.');
    } finally {
      setBusyExport(false);
    }
  }, [busyExport, exportFormat, exportMaxEdge, exportQuality, flashStatus, grade, layers, sourceImg]);

  const handleApplyToStudio = useCallback(() => {
    if (!sourceImg || busyExport) return;
    setBusyExport(true);
    try {
      const dataUrl = exportProDataUrl(sourceImg, grade, layers, imageCacheRef.current, 2048);
      onApply(dataUrl);
    } catch (err) {
      flashStatus(err instanceof Error ? err.message : 'Gagal menerapkan hasil.');
      setBusyExport(false);
    }
  }, [busyExport, flashStatus, grade, layers, onApply, sourceImg]);

  const deleteLayer = useCallback(
    (id: string) => {
      pushHistory({ grade, layers });
      setLayers((prev) => prev.filter((l) => l.id !== id));
      if (selectedLayerId === id) setSelectedLayerId(null);
    },
    [grade, layers, pushHistory, selectedLayerId]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingElement(e.target)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void handleDownload();
      } else if (e.key === 'Escape') {
        if (showExport) setShowExport(false);
        else onClose();
      } else if (e.key === '0') {
        setZoom(1);
        setPan({ x: 0, y: 0 });
      } else if (e.key === '\\') {
        setViewMode((m) => (m === 'original' ? 'edited' : 'original'));
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedLayerId) {
        deleteLayer(selectedLayerId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteLayer, handleDownload, handleRedo, handleUndo, onClose, selectedLayerId, showExport]);

  // Pointer interaction on canvas (Split, Bokeh pick, Layer drag, Pan)
  const getNormCoords = (clientX: number, clientY: number) => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
      rect,
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const coords = getNormCoords(e.clientX, e.clientY);
    if (!coords) return;

    if (pickBokehFocus) {
      pushHistory({ grade, layers });
      setGrade((prev) => ({
        ...prev,
        bokehX: Number(coords.x.toFixed(3)),
        bokehY: Number(coords.y.toFixed(3)),
        bokehStrength: prev.bokehStrength > 0 ? prev.bokehStrength : 45,
      }));
      setPickBokehFocus(false);
      flashStatus('Titik fokus bokeh diperbarui.');
      return;
    }

    // Hit-test topmost visible layer near cursor
    const hit = [...layers].reverse().find((l) => {
      if (!l.visible) return false;
      const tolX = l.kind === 'image' ? Math.max(0.08, (l.scale / 100) * 0.5) : 0.16;
      const tolY = l.kind === 'image' ? Math.max(0.08, (l.scale / 100) * 0.5) : 0.08;
      return Math.abs(coords.x - l.x) <= tolX && Math.abs(coords.y - l.y) <= tolY;
    });

    if (hit) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      setSelectedLayerId(hit.id);
      setActiveTab('layer');
      pendingHistoryRef.current = { grade: cloneGrade(grade), layers: cloneLayers(layers) };
      dragRef.current = {
        kind: 'layer',
        id: hit.id,
        offX: hit.x - coords.x,
        offY: hit.y - coords.y,
      };
      return;
    }

    if (zoom > 1) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      dragRef.current = {
        kind: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        origX: pan.x,
        origY: pan.y,
      };
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (drag.kind === 'split') {
      const coords = getNormCoords(e.clientX, e.clientY);
      if (coords) setSplitPos(Math.max(4, Math.min(96, coords.x * 100)));
    } else if (drag.kind === 'pan') {
      setPan({ x: drag.origX + (e.clientX - drag.startX), y: drag.origY + (e.clientY - drag.startY) });
    } else if (drag.kind === 'layer') {
      const coords = getNormCoords(e.clientX, e.clientY);
      if (!coords) return;
      let nx = Math.max(0.03, Math.min(0.97, coords.x + drag.offX));
      let ny = Math.max(0.03, Math.min(0.97, coords.y + drag.offY));
      const snapX = Math.abs(nx - 0.5) < 0.022;
      const snapY = Math.abs(ny - 0.5) < 0.022;
      if (snapX) nx = 0.5;
      if (snapY) ny = 0.5;
      setSnapGuide({ x: snapX, y: snapY });
      setLayers((prev) => prev.map((l) => (l.id === drag.id ? { ...l, x: nx, y: ny } : l)));
    }
  };

  const handleCanvasPointerUp = () => {
    if (dragRef.current?.kind === 'layer') {
      setSnapGuide({ x: false, y: false });
      endSliderEdit();
    }
    dragRef.current = null;
  };

  const handleSplitHandleDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    dragRef.current = { kind: 'split' };
  };

  const handleSplitHandleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragRef.current?.kind !== 'split') return;
    const coords = getNormCoords(e.clientX, e.clientY);
    if (coords) setSplitPos(Math.max(4, Math.min(96, coords.x * 100)));
  };

  const handleSplitHandleUp = () => {
    dragRef.current = null;
  };

  // Layer helpers
  const addTextLayer = () => {
    pushHistory({ grade, layers });
    const next = createDefaultTextLayer('TRISUMA STUDIO');
    setLayers((prev) => [...prev, next]);
    setSelectedLayerId(next.id);
    flashStatus('Layer teks ditambahkan — seret langsung di kanvas!');
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      pushHistory({ grade, layers });
      const newLayer: ProImageLayer = {
        id: `img-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        kind: 'image',
        name: file.name.slice(0, 22),
        dataUrl,
        x: 0.5,
        y: 0.5,
        scale: 24,
        rotation: 0,
        opacity: 94,
        blendMode: 'source-over',
        visible: true,
      };
      setLayers((prev) => [...prev, newLayer]);
      setSelectedLayerId(newLayer.id);
      flashStatus('Logo / stiker ditambahkan — seret langsung di kanvas!');
    };
    reader.readAsDataURL(file);
  };

  const updateSelectedLayer = <T extends ProOverlayLayer>(patch: Partial<T>) => {
    if (!selectedLayerId) return;
    setLayers((prev) =>
      prev.map((l) => (l.id === selectedLayerId ? ({ ...l, ...patch } as ProOverlayLayer) : l))
    );
  };

  const moveLayer = (id: string, dir: 'up' | 'down') => {
    const idx = layers.findIndex((l) => l.id === id);
    if (idx === -1) return;
    const target = dir === 'up' ? idx + 1 : idx - 1;
    if (target < 0 || target >= layers.length) return;
    pushHistory({ grade, layers });
    const copy = [...layers];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setLayers(copy);
  };

  const duplicateLayer = (id: string) => {
    const found = layers.find((l) => l.id === id);
    if (!found) return;
    pushHistory({ grade, layers });
    const clone: ProOverlayLayer = {
      ...found,
      id: `${found.kind}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      x: Math.min(0.92, found.x + 0.04),
      y: Math.min(0.92, found.y + 0.04),
    };
    setLayers((prev) => [...prev, clone]);
    setSelectedLayerId(clone.id);
  };

  const handleAutoEnhance = () => {
    if (!sourceImg) return;
    pushHistory({ grade, layers });
    const next = computeAutoEnhanceGrade(sourceImg);
    setGrade(next);
    setActivePresetId('auto');
    flashStatus('Auto-Enhance piksel aktif — cek perubahannya di slider Before/After!');
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = PRO_LUT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    pushHistory({ grade, layers });
    setGrade(applyPresetToGrade(preset));
    setActivePresetId(preset.id);
  };

  const handleSaveRecipe = () => {
    const next = saveCustomRecipe(recipeName, grade);
    setRecipes(next);
    setRecipeName('');
    flashStatus('Resep warna tersimpan di browser.');
  };

  const handleCopyRecipeJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(grade, null, 2));
      flashStatus('Resep JSON disalin ke clipboard.');
    } catch {
      flashStatus('Gagal menyalin ke clipboard.');
    }
  };

  const handlePasteRecipeJson = async () => {
    try {
      const txt = await navigator.clipboard.readText();
      const parsed = JSON.parse(txt) as Partial<ProColorGrade>;
      if (typeof parsed !== 'object' || parsed === null) throw new Error('Format tidak valid');
      pushHistory({ grade, layers });
      const merged = cloneGrade(DEFAULT_PRO_GRADE);
      Object.assign(merged, parsed);
      if (parsed.hsl) {
        for (const ch of HSL_CHANNELS) {
          if (parsed.hsl[ch.key]) {
            merged.hsl[ch.key] = { ...merged.hsl[ch.key], ...parsed.hsl[ch.key] };
          }
        }
      }
      setGrade(merged);
      setActivePresetId('custom');
      flashStatus('Resep JSON berhasil diterapkan!');
    } catch {
      flashStatus('Clipboard tidak berisi resep JSON Pro Lab yang valid.');
    }
  };

  const updateScalar = <K extends keyof Omit<ProColorGrade, 'hsl'>>(key: K, val: ProColorGrade[K]) => {
    setActivePresetId('custom');
    setGrade((prev) => ({ ...prev, [key]: val }));
  };

  const updateHsl = (ch: HslChannelKey, field: 'h' | 's' | 'l', val: number) => {
    setActivePresetId('custom');
    setGrade((prev) => ({
      ...prev,
      hsl: {
        ...prev.hsl,
        [ch]: { ...prev.hsl[ch], [field]: val },
      },
    }));
  };

  const setSnapshotAB = () => {
    setSnapshot({ grade: cloneGrade(grade), layers: cloneLayers(layers) });
    flashStatus('Snapshot versi A tersimpan.');
  };

  const restoreSnapshotAB = () => {
    if (!snapshot) return;
    const current: HistoryEntry = { grade: cloneGrade(grade), layers: cloneLayers(layers) };
    setGrade(cloneGrade(snapshot.grade));
    setLayers(cloneLayers(snapshot.layers));
    setSnapshot(current);
    flashStatus('Beralih antara versi A dan B.');
  };

  const tabs: { id: InspectorTab; label: string; icon: React.ReactNode }[] = [
    { id: 'preset', label: 'Preset', icon: <Sparkles className="h-3.5 w-3.5" /> },
    { id: 'light', label: 'Cahaya', icon: <SunMedium className="h-3.5 w-3.5" /> },
    { id: 'detail', label: 'Detail', icon: <Camera className="h-3.5 w-3.5" /> },
    { id: 'hsl', label: 'HSL', icon: <Palette className="h-3.5 w-3.5" /> },
    { id: 'layer', label: 'Layer', icon: <Layers className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-zinc-950/98 text-zinc-100 backdrop-blur-xl">
      {/* Hidden PNG/Logo uploader */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleLogoFileChange}
        className="hidden"
      />

      {/* Top Studio Bar */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-zinc-950/95 px-3 py-2 sm:px-4">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Pro Lab"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-zinc-300 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
          <div>
            <div className="flex items-center gap-1.5 text-sm font-bold tracking-tight text-white">
              <SlidersHorizontal className="h-3.5 w-3.5 text-amber-400" />
              <span>TRISUMA Pro Lab</span>
              {activeChanges > 0 && (
                <span className="rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                  {activeChanges} aktif
                </span>
              )}
            </div>
            <p className="hidden text-[10px] text-zinc-400 sm:block">
              HSL 8-Channel · Split Tone · Clarity/Bokeh · Layer Teks &amp; Logo Drag-and-Drop
            </p>
          </div>
        </div>

        {/* Center Undo/Redo & Compare Controls */}
        <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 p-0.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={historyPast.length === 0}
            title="Undo (Ctrl+Z)"
            className="inline-flex h-7 w-7 items-center justify-center rounded text-zinc-300 transition hover:bg-white/10 disabled:opacity-30"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={historyFuture.length === 0}
            title="Redo (Ctrl+Shift+Z)"
            className="inline-flex h-7 w-7 items-center justify-center rounded text-zinc-300 transition hover:bg-white/10 disabled:opacity-30"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <div className="mx-0.5 h-4 w-px bg-white/10" />
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'split' ? 'edited' : m === 'edited' ? 'original' : 'split'))}
            title="Mode Tampilan: Split / Edit / Asli"
            className="inline-flex h-7 items-center gap-1 rounded px-2 text-[11px] font-medium text-zinc-200 transition hover:bg-white/10"
          >
            {viewMode === 'split' ? <Columns className="h-3.5 w-3.5 text-amber-400" /> : <Eye className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">
              {viewMode === 'split' ? 'Split' : viewMode === 'edited' ? 'Hasil' : 'Asli'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            title="Grid Rule of Thirds"
            className={`hidden h-7 items-center rounded px-2 text-[11px] font-medium transition sm:inline-flex ${
              showGrid ? 'bg-amber-400/20 text-amber-300' : 'text-zinc-300 hover:bg-white/10'
            }`}
          >
            3×3
          </button>
          <button
            type="button"
            onClick={snapshot ? restoreSnapshotAB : setSnapshotAB}
            title={snapshot ? 'Tukar Snapshot A/B' : 'Simpan Snapshot A'}
            className={`hidden h-7 items-center gap-1 rounded px-2 text-[11px] font-medium transition md:inline-flex ${
              snapshot ? 'bg-cyan-500/20 text-cyan-300' : 'text-zinc-300 hover:bg-white/10'
            }`}
          >
            <span>{snapshot ? 'Tukar A/B' : 'Snap A'}</span>
          </button>
        </div>

        {/* Right Actions */}
        <div className="relative flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleApplyToStudio}
            disabled={!sourceImg || busyExport}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-amber-400 px-3 text-xs font-bold text-zinc-950 transition hover:bg-amber-300 disabled:opacity-40"
          >
            {busyExport ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
            <span>Terapkan</span>
          </button>
          <button
            type="button"
            onClick={() => setShowExport((v) => !v)}
            disabled={!sourceImg}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 text-xs font-semibold text-white transition hover:bg-white/15 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export</span>
          </button>

          {showExport && (
            <div className="absolute right-0 top-10 z-30 w-64 space-y-3 rounded-xl border border-white/15 bg-zinc-900/98 p-3 shadow-2xl">
              <div className="flex items-center justify-between text-xs font-semibold text-white">
                <span>Export Pro HD</span>
                <button
                  type="button"
                  onClick={() => setShowExport(false)}
                  className="text-zinc-400 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['image/jpeg', 'image/png', 'image/webp'] as ExportFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setExportFormat(fmt)}
                    className={`rounded-md border py-1.5 text-[11px] font-semibold transition ${
                      exportFormat === fmt
                        ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                        : 'border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10'
                    }`}
                  >
                    {fmt === 'image/jpeg' ? 'JPG' : fmt === 'image/png' ? 'PNG' : 'WebP'}
                  </button>
                ))}
              </div>
              {exportFormat !== 'image/png' && (
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-zinc-300">
                    <span>Kualitas</span>
                    <span className="font-mono text-amber-300">{exportQuality}%</span>
                  </div>
                  <input
                    type="range"
                    min={65}
                    max={100}
                    value={exportQuality}
                    onChange={(e) => setExportQuality(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer accent-amber-400"
                  />
                </div>
              )}
              <div className="space-y-1">
                <span className="text-[11px] text-zinc-300">Resolusi Maksimal</span>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { label: 'Asli', val: 0 },
                    { label: '2K HD', val: 2048 },
                    { label: '4K', val: 3840 },
                  ].map((r) => (
                    <button
                      key={r.val}
                      type="button"
                      onClick={() => setExportMaxEdge(r.val)}
                      className={`rounded border py-1 text-[10px] font-semibold ${
                        exportMaxEdge === r.val
                          ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                          : 'border-white/10 bg-white/5 text-zinc-300'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleDownload()}
                disabled={busyExport}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-white py-2 text-xs font-bold text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-40"
              >
                {busyExport ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                <span>Download File</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Left/Center Interactive Canvas Viewport */}
        <div
          ref={viewportRef}
          className="relative flex min-h-[280px] flex-1 items-center justify-center overflow-hidden bg-[#09090b] p-3 select-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.06) 1px, transparent 0)',
            backgroundSize: '20px 20px',
          }}
        >
          {loadError ? (
            <div className="max-w-md rounded-xl border border-red-500/30 bg-red-950/50 p-4 text-center text-sm text-red-200">
              <AlertCircle className="mx-auto mb-2 h-6 w-6 text-red-400" />
              <p>{loadError}</p>
            </div>
          ) : !sourceImg ? (
            <div className="flex items-center gap-2 text-sm text-zinc-400">
              <Loader2 className="h-5 w-5 animate-spin text-amber-400" />
              <span>Menyiapkan kanvas piksel Pro Lab...</span>
            </div>
          ) : (
            <div
              className="relative inline-flex max-h-full max-w-full items-center justify-center shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: 'center center',
              }}
            >
              <canvas
                ref={displayCanvasRef}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerCancel={handleCanvasPointerUp}
                className={`max-h-[54vh] max-w-full rounded-md object-contain lg:max-h-[calc(100vh-120px)] ${
                  pickBokehFocus ? 'cursor-crosshair' : zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
                }`}
              />

              {/* Rule of Thirds Grid */}
              {showGrid && (
                <div className="pointer-events-none absolute inset-0 rounded-md">
                  <div className="absolute inset-y-0 left-1/3 w-px bg-white/30" />
                  <div className="absolute inset-y-0 left-2/3 w-px bg-white/30" />
                  <div className="absolute inset-x-0 top-1/3 h-px bg-white/30" />
                  <div className="absolute inset-x-0 top-2/3 h-px bg-white/30" />
                </div>
              )}

              {/* Snap Guides */}
              {snapGuide.x && <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-cyan-400" />}
              {snapGuide.y && <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-cyan-400" />}

              {/* Interactive Before/After Divider */}
              {viewMode === 'split' && (
                <div
                  className="pointer-events-none absolute inset-y-0 w-0.5 bg-amber-400/90 shadow-[0_0_12px_rgba(251,191,36,0.7)]"
                  style={{ left: `${splitPos}%` }}
                >
                  <button
                    type="button"
                    aria-label="Geser pembanding Asli dan Hasil"
                    onPointerDown={handleSplitHandleDown}
                    onPointerMove={handleSplitHandleMove}
                    onPointerUp={handleSplitHandleUp}
                    onPointerCancel={handleSplitHandleUp}
                    className="pointer-events-auto absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full border-2 border-white bg-amber-400 text-zinc-950 shadow-lg"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Badges */}
              {viewMode === 'split' && (
                <>
                  <span className="pointer-events-none absolute top-2 left-2 rounded bg-black/65 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">
                    Asli
                  </span>
                  <span className="pointer-events-none absolute top-2 right-2 rounded bg-amber-400/90 px-2 py-0.5 text-[10px] font-bold tracking-wide text-zinc-950 uppercase">
                    Pro Lab
                  </span>
                </>
              )}

              {pickBokehFocus && (
                <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-cyan-500/90 px-3 py-1 text-[11px] font-bold text-zinc-950 shadow-lg">
                  Klik titik fokus subjek di foto
                </div>
              )}
            </div>
          )}

          {/* Pixel Error Alert */}
          {pixelError && (
            <div className="absolute top-3 left-1/2 max-w-md -translate-x-1/2 rounded-lg border border-red-500/40 bg-red-950/90 px-3 py-2 text-xs text-red-200 shadow-lg">
              {pixelError}
            </div>
          )}

          {/* Toast */}
          {statusMsg && (
            <div className="absolute bottom-14 left-1/2 -translate-x-1/2 rounded-full border border-amber-400/40 bg-zinc-900/95 px-3.5 py-1.5 text-xs font-medium text-amber-200 shadow-xl">
              {statusMsg}
            </div>
          )}

          {/* Floating Zoom Controls */}
          <div className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full border border-white/10 bg-zinc-950/85 px-2 py-1 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.2).toFixed(2))))}
              aria-label="Perkecil zoom"
              className="p-1 text-zinc-300 hover:text-white"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[40px] text-center font-mono text-[11px] text-zinc-200">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(4, Number((z + 0.2).toFixed(2))))}
              aria-label="Perbesar zoom"
              className="p-1 text-zinc-300 hover:text-white"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              title="Fit Kanvas (0)"
              className="ml-0.5 rounded p-1 text-zinc-300 hover:bg-white/10 hover:text-white"
            >
              <Maximize2 className="h-3 w-3" />
            </button>
          </div>

          {selectedLayer && (
            <div className="absolute bottom-3 right-3 hidden items-center gap-1.5 rounded-full border border-white/10 bg-zinc-950/85 px-2.5 py-1 text-[10px] text-zinc-300 sm:flex">
              <Move className="h-3 w-3 text-amber-400" />
              <span>Seret layer aktif langsung di kanvas</span>
            </div>
          )}
        </div>

        {/* Right Desktop / Bottom Mobile Inspector */}
        <aside className="flex max-h-[44vh] w-full flex-col border-t border-white/10 bg-zinc-950/95 lg:max-h-none lg:w-[340px] lg:border-t-0 lg:border-l">
          {/* Histogram + Tabs */}
          <div className="space-y-2 border-b border-white/10 p-2.5">
            <div className="hidden sm:block">
              <MiniHistogram data={histogram} />
            </div>
            <div className="grid grid-cols-5 gap-1">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`flex flex-col items-center gap-1 rounded-lg py-1.5 text-[10px] font-semibold transition ${
                    activeTab === t.id
                      ? 'bg-amber-400 text-zinc-950 shadow'
                      : 'bg-white/5 text-zinc-300 hover:bg-white/10'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Tab Body */}
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
            {activeTab === 'preset' && (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={handleAutoEnhance}
                  disabled={!sourceImg}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 py-2.5 text-xs font-bold text-zinc-950 shadow-lg transition hover:brightness-105 disabled:opacity-40"
                >
                  <Wand2 className="h-4 w-4" />
                  <span>Auto-Enhance Analisis Piksel</span>
                </button>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-300">
                    <span>Preset LUT Komersial</span>
                    <button
                      type="button"
                      onClick={() => handleApplyPreset('original')}
                      className="text-[10px] text-zinc-400 hover:text-amber-300"
                    >
                      Reset Semua
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PRO_LUT_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleApplyPreset(p.id)}
                        className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition ${
                          activePresetId === p.id
                            ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                            : 'border-white/10 bg-white/5 text-zinc-200 hover:bg-white/10'
                        }`}
                      >
                        <span
                          className="h-3 w-3 shrink-0 rounded-full ring-1 ring-white/30"
                          style={{ backgroundColor: p.accent }}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-[11px] font-semibold">{p.name}</div>
                          <div className="text-[9px] text-zinc-400">{p.category}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Recipes */}
                <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-200">
                    <span>Resep Pribadi</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void handleCopyRecipeJson()}
                        title="Salin JSON Resep"
                        className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-zinc-300 hover:bg-white/10"
                      >
                        Salin
                      </button>
                      <button
                        type="button"
                        onClick={() => void handlePasteRecipeJson()}
                        title="Tempel JSON Resep"
                        className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-zinc-300 hover:bg-white/10"
                      >
                        Tempel
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={recipeName}
                      onChange={(e) => setRecipeName(e.target.value)}
                      placeholder="Nama resep (mis. Bakso Lumajang)"
                      className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/40 px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-amber-400"
                    />
                    <button
                      type="button"
                      onClick={handleSaveRecipe}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-amber-400 hover:text-zinc-950"
                    >
                      <Save className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {recipes.length > 0 && (
                    <div className="max-h-28 space-y-1 overflow-y-auto pt-1">
                      {recipes.map((r) => (
                        <div
                          key={r.id}
                          className="flex items-center justify-between rounded-md border border-white/5 bg-black/30 px-2 py-1"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              pushHistory({ grade, layers });
                              setGrade(cloneGrade(r.grade));
                              setActivePresetId('custom');
                              flashStatus(`Resep "${r.name}" diterapkan.`);
                            }}
                            className="truncate text-left text-[11px] text-zinc-200 hover:text-amber-300"
                          >
                            {r.name}
                          </button>
                          <button
                            type="button"
                            onClick={() => setRecipes(deleteCustomRecipe(r.id))}
                            aria-label={`Hapus ${r.name}`}
                            className="ml-2 text-zinc-500 hover:text-red-400"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'light' && (
              <div className="space-y-3.5">
                <div className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="text-[11px] font-bold tracking-wide text-amber-300 uppercase">Pencahayaan</div>
                  <ProSlider label="Exposure (EV)" value={grade.exposure} min={-200} max={200} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('exposure', v)} />
                  <ProSlider label="Contrast" value={grade.contrast} min={-100} max={100} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('contrast', v)} />
                  <ProSlider label="Highlights" value={grade.highlights} min={-100} max={100} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('highlights', v)} />
                  <ProSlider label="Shadows" value={grade.shadows} min={-100} max={100} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('shadows', v)} />
                  <ProSlider label="Whites" value={grade.whites} min={-100} max={100} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('whites', v)} />
                  <ProSlider label="Blacks" value={grade.blacks} min={-100} max={100} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('blacks', v)} />
                </div>
                <div className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="text-[11px] font-bold tracking-wide text-amber-300 uppercase">Warna Global</div>
                  <ProSlider label="Temperature" value={grade.temperature} min={-100} max={100} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('temperature', v)} />
                  <ProSlider label="Tint (Hijau/Magenta)" value={grade.tint} min={-100} max={100} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('tint', v)} />
                  <ProSlider label="Vibrance (Proteksi Kulit)" value={grade.vibrance} min={-100} max={100} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('vibrance', v)} />
                  <ProSlider label="Saturation" value={grade.saturation} min={-100} max={100} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('saturation', v)} />
                  <ProSlider label="Matte Fade" value={grade.fade} min={0} max={100} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('fade', v)} />
                </div>
              </div>
            )}

            {activeTab === 'detail' && (
              <div className="space-y-3.5">
                <div className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="text-[11px] font-bold tracking-wide text-amber-300 uppercase">Ketajaman &amp; Atmosfer</div>
                  <ProSlider label="Clarity (Midtone Pop)" value={grade.clarity} min={-50} max={100} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('clarity', v)} />
                  <ProSlider label="Dehaze (Anti Kabut)" value={grade.dehaze} min={-50} max={100} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('dehaze', v)} />
                  <ProSlider label="Sharpen (3×3 Kernel)" value={grade.sharpen} min={0} max={100} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('sharpen', v)} />
                  <ProSlider label="Vignette" value={grade.vignette} min={0} max={100} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('vignette', v)} />
                  <ProSlider label="Film Grain" value={grade.grain} min={0} max={100} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('grain', v)} />
                </div>

                <div className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold tracking-wide text-cyan-300 uppercase">Bokeh / Fokus Radial</span>
                    <button
                      type="button"
                      onClick={() => setPickBokehFocus((v) => !v)}
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold transition ${
                        pickBokehFocus
                          ? 'border-cyan-400 bg-cyan-400 text-zinc-950'
                          : 'border-white/15 bg-white/5 text-cyan-200 hover:bg-white/10'
                      }`}
                    >
                      {pickBokehFocus ? 'Klik Kanvas...' : 'Pilih Titik Fokus'}
                    </button>
                  </div>
                  <ProSlider label="Kekuatan Blur" value={grade.bokehStrength} min={0} max={100} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('bokehStrength', v)} />
                  <ProSlider label="Radius Tajam" value={grade.bokehRadius} min={10} max={80} defaultValue={42} unit="%" onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('bokehRadius', v)} />
                </div>
              </div>
            )}

            {activeTab === 'hsl' && (
              <div className="space-y-3.5">
                <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="text-[11px] font-bold tracking-wide text-amber-300 uppercase">HSL 8-Warna Selektif</div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {HSL_CHANNELS.map((ch) => {
                      const val = grade.hsl[ch.key];
                      const active = activeHslChannel === ch.key;
                      const changed = val.h !== 0 || val.s !== 0 || val.l !== 0;
                      return (
                        <button
                          key={ch.key}
                          type="button"
                          onClick={() => setActiveHslChannel(ch.key)}
                          className={`relative flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[10px] font-semibold transition ${
                            active
                              ? 'border-white bg-white/15 text-white'
                              : 'border-white/10 bg-black/30 text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: ch.swatch }} />
                          <span className="truncate">{ch.label}</span>
                          {changed && <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-amber-400" />}
                        </button>
                      );
                    })}
                  </div>
                  <div className="space-y-2.5 pt-1">
                    <ProSlider
                      label={`Hue (${HSL_CHANNELS.find((c) => c.key === activeHslChannel)?.label})`}
                      value={grade.hsl[activeHslChannel].h}
                      min={-45}
                      max={45}
                      unit="°"
                      onStart={beginSliderEdit}
                      onEnd={endSliderEdit}
                      onChange={(v) => updateHsl(activeHslChannel, 'h', v)}
                    />
                    <ProSlider
                      label="Saturation"
                      value={grade.hsl[activeHslChannel].s}
                      min={-100}
                      max={100}
                      onStart={beginSliderEdit}
                      onEnd={endSliderEdit}
                      onChange={(v) => updateHsl(activeHslChannel, 's', v)}
                    />
                    <ProSlider
                      label="Luminance"
                      value={grade.hsl[activeHslChannel].l}
                      min={-100}
                      max={100}
                      onStart={beginSliderEdit}
                      onEnd={endSliderEdit}
                      onChange={(v) => updateHsl(activeHslChannel, 'l', v)}
                    />
                  </div>
                </div>

                <div className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="text-[11px] font-bold tracking-wide text-amber-300 uppercase">Split Toning (Sinematik)</div>
                  <ProSlider label="Shadow Hue" value={grade.splitShadowHue} min={0} max={360} defaultValue={215} unit="°" onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('splitShadowHue', v)} />
                  <ProSlider label="Shadow Intensity" value={grade.splitShadowSat} min={0} max={100} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('splitShadowSat', v)} />
                  <ProSlider label="Highlight Hue" value={grade.splitHighlightHue} min={0} max={360} defaultValue={38} unit="°" onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('splitHighlightHue', v)} />
                  <ProSlider label="Highlight Intensity" value={grade.splitHighlightSat} min={0} max={100} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateScalar('splitHighlightSat', v)} />
                </div>
              </div>
            )}

            {activeTab === 'layer' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={addTextLayer}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/15 py-2 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-400 hover:text-zinc-950"
                  >
                    <Type className="h-3.5 w-3.5" />
                    <span>+ Teks / WM</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-cyan-400/40 bg-cyan-400/15 py-2 text-[11px] font-semibold text-cyan-200 transition hover:bg-cyan-400 hover:text-zinc-950"
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>+ Logo / PNG</span>
                  </button>
                </div>

                {/* Layer Stack (topmost first) */}
                {layers.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-4 text-center text-[11px] text-zinc-400">
                    <Plus className="mx-auto mb-1 h-4 w-4 text-zinc-500" />
                    Tambahkan teks watermark, headline promo, atau logo PNG — lalu seret langsung di kanvas.
                  </div>
                ) : (
                  <div className="space-y-1">
                    {[...layers].reverse().map((l) => (
                      <div
                        key={l.id}
                        className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] transition ${
                          selectedLayerId === l.id
                            ? 'border-amber-400 bg-amber-400/15 text-white'
                            : 'border-white/10 bg-white/5 text-zinc-300'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedLayerId(l.id)}
                          className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                        >
                          {l.kind === 'text' ? <Type className="h-3 w-3 shrink-0 text-amber-300" /> : <ImageIcon className="h-3 w-3 shrink-0 text-cyan-300" />}
                          <span className="truncate">{l.kind === 'text' ? l.text || '(kosong)' : l.name}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setLayers((prev) => prev.map((it) => (it.id === l.id ? { ...it, visible: !it.visible } : it)))
                          }
                          aria-label="Toggle visibility"
                          className="p-0.5 text-zinc-400 hover:text-white"
                        >
                          {l.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                        </button>
                        <button type="button" onClick={() => moveLayer(l.id, 'up')} aria-label="Naikkan layer" className="p-0.5 text-zinc-400 hover:text-white">
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button type="button" onClick={() => moveLayer(l.id, 'down')} aria-label="Turunkan layer" className="p-0.5 text-zinc-400 hover:text-white">
                          <ArrowDown className="h-3 w-3" />
                        </button>
                        <button type="button" onClick={() => duplicateLayer(l.id)} aria-label="Duplikat layer" className="p-0.5 text-zinc-400 hover:text-white">
                          <Copy className="h-3 w-3" />
                        </button>
                        <button type="button" onClick={() => deleteLayer(l.id)} aria-label="Hapus layer" className="p-0.5 text-zinc-400 hover:text-red-400">
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Contextual Layer Properties */}
                {selectedLayer && (
                  <div className="space-y-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                    {selectedLayer.kind === 'text' ? (
                      <>
                        <textarea
                          rows={2}
                          value={selectedLayer.text}
                          onChange={(e) => updateSelectedLayer<ProTextLayer>({ text: e.target.value })}
                          placeholder="Tulis teks / watermark..."
                          className="w-full rounded-lg border border-white/10 bg-black/40 p-2 text-xs text-white outline-none focus:border-amber-400"
                        />
                        <div className="grid grid-cols-2 gap-1.5">
                          <select
                            value={selectedLayer.fontFamily}
                            onChange={(e) => updateSelectedLayer<ProTextLayer>({ fontFamily: e.target.value })}
                            className="rounded-lg border border-white/10 bg-zinc-900 px-2 py-1 text-[11px] text-white"
                          >
                            {PRO_FONT_OPTIONS.map((f) => (
                              <option key={f.label} value={f.value}>
                                {f.label}
                              </option>
                            ))}
                          </select>
                          <select
                            value={selectedLayer.fontWeight}
                            onChange={(e) =>
                              updateSelectedLayer<ProTextLayer>({
                                fontWeight: e.target.value as ProTextLayer['fontWeight'],
                              })
                            }
                            className="rounded-lg border border-white/10 bg-zinc-900 px-2 py-1 text-[11px] text-white"
                          >
                            <option value="400">Regular</option>
                            <option value="600">SemiBold</option>
                            <option value="700">Bold</option>
                            <option value="800">ExtraBold</option>
                          </select>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-[10px]">
                          <label className="space-y-1 text-zinc-300">
                            <span>Teks</span>
                            <input
                              type="color"
                              value={selectedLayer.color}
                              onChange={(e) => updateSelectedLayer<ProTextLayer>({ color: e.target.value })}
                              className="h-7 w-full cursor-pointer rounded border border-white/10 bg-transparent"
                            />
                          </label>
                          <label className="space-y-1 text-zinc-300">
                            <span>Stroke</span>
                            <input
                              type="color"
                              value={selectedLayer.strokeColor}
                              onChange={(e) => updateSelectedLayer<ProTextLayer>({ strokeColor: e.target.value })}
                              className="h-7 w-full cursor-pointer rounded border border-white/10 bg-transparent"
                            />
                          </label>
                          <label className="space-y-1 text-zinc-300">
                            <span>Latar Pill</span>
                            <input
                              type="color"
                              value={selectedLayer.bgColor === 'transparent' ? '#09090b' : selectedLayer.bgColor}
                              onChange={(e) => updateSelectedLayer<ProTextLayer>({ bgColor: e.target.value })}
                              className="h-7 w-full cursor-pointer rounded border border-white/10 bg-transparent"
                            />
                          </label>
                        </div>
                        <ProSlider label="Ukuran Font" value={selectedLayer.fontSize} min={16} max={150} defaultValue={44} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateSelectedLayer<ProTextLayer>({ fontSize: v })} />
                        <ProSlider label="Stroke Width" value={selectedLayer.strokeWidth} min={0} max={12} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateSelectedLayer<ProTextLayer>({ strokeWidth: v })} />
                        <ProSlider label="Opasitas Latar Pill" value={selectedLayer.bgOpacity} min={0} max={100} defaultValue={48} unit="%" onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateSelectedLayer<ProTextLayer>({ bgOpacity: v })} />
                        <ProSlider label="Shadow Blur" value={selectedLayer.shadowBlur} min={0} max={32} defaultValue={8} onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateSelectedLayer<ProTextLayer>({ shadowBlur: v })} />
                      </>
                    ) : (
                      <ProSlider
                        label="Skala Logo / Stiker"
                        value={selectedLayer.scale}
                        min={5}
                        max={140}
                        defaultValue={24}
                        unit="%"
                        onStart={beginSliderEdit}
                        onEnd={endSliderEdit}
                        onChange={(v) => updateSelectedLayer<ProImageLayer>({ scale: v })}
                      />
                    )}
                    <ProSlider label="Rotasi" value={selectedLayer.rotation} min={-180} max={180} unit="°" onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateSelectedLayer({ rotation: v })} />
                    <ProSlider label="Opacity Layer" value={selectedLayer.opacity} min={5} max={100} defaultValue={96} unit="%" onStart={beginSliderEdit} onEnd={endSliderEdit} onChange={(v) => updateSelectedLayer({ opacity: v })} />
                    <div className="space-y-1">
                      <span className="text-[11px] text-zinc-300">Blend Mode</span>
                      <select
                        value={selectedLayer.blendMode}
                        onChange={(e) => updateSelectedLayer({ blendMode: e.target.value as ProBlendMode })}
                        className="w-full rounded-lg border border-white/10 bg-zinc-900 px-2 py-1.5 text-[11px] text-white"
                      >
                        {PRO_BLEND_OPTIONS.map((b) => (
                          <option key={b.value} value={b.value}>
                            {b.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}