'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
} from 'lucide-react';
import type { RoomTemplateItem } from './StudioRoomWorkspace';

export type VideoEditorTab =
  | 'templates'
  | 'editor'
  | 'filters'
  | 'captions'
  | 'soundtracks'
  | 'aspect-ratio';

export type AspectRatioOption = 'Original' | '16:9' | '9:16' | '1:1' | '2.39:1';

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
}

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

const BOTTOM_TABS: Array<{
  key: VideoEditorTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'templates', label: 'Templates', icon: LayoutTemplate },
  { key: 'editor', label: 'Editor', icon: Scissors },
  { key: 'filters', label: 'Filters', icon: SlidersHorizontal },
  { key: 'captions', label: 'Captions', icon: Subtitles },
  { key: 'soundtracks', label: 'Soundtracks', icon: Music },
  { key: 'aspect-ratio', label: 'Rasio', icon: Crop },
];

const ASPECT_RATIOS: Array<{ key: AspectRatioOption; label: string; className: string }> = [
  { key: 'Original', label: 'Original', className: 'aspect-[4/3]' },
  { key: '16:9', label: '16:9 YouTube', className: 'aspect-video' },
  { key: '9:16', label: '9:16 Reels', className: 'aspect-[9/16] max-h-[380px]' },
  { key: '1:1', label: '1:1 Feed', className: 'aspect-square max-h-[350px]' },
  { key: '2.39:1', label: '2.39:1 Cinema', className: 'aspect-[21/9]' },
];

const FILTER_PRESETS = [
  { id: 'none', label: 'Normal', css: 'none' },
  { id: 'warm', label: 'Golden', css: 'sepia(0.22) saturate(1.25) brightness(1.04)' },
  { id: 'moody', label: 'Moody', css: 'contrast(1.18) brightness(0.9) saturate(0.85)' },
  { id: 'vivid', label: 'Vivid', css: 'saturate(1.45) contrast(1.08)' },
  { id: 'film', label: 'Film', css: 'contrast(1.06) sepia(0.14) hue-rotate(-6deg)' },
  { id: 'cool', label: 'Arctic', css: 'hue-rotate(12deg) saturate(1.08) brightness(1.05)' },
  { id: 'vintage', label: 'Vintage', css: 'sepia(0.4) contrast(0.95) brightness(1.06)' },
  { id: 'bw', label: 'Mono', css: 'grayscale(1) contrast(1.18)' },
];

const SOUNDTRACKS = [
  { id: 'none', title: 'Tanpa Musik', mood: 'Audio asli' },
  { id: 'sunset-lofi', title: 'Sunset Lo-Fi', mood: 'Santai & hangat' },
  { id: 'cinematic-rise', title: 'Cinematic Rise', mood: 'Epik & dramatis' },
  { id: 'acoustic-day', title: 'Acoustic Morning', mood: 'Ceria & natural' },
  { id: 'night-synth', title: 'Night Drive Synth', mood: 'Modern & neon' },
  { id: 'ambient-focus', title: 'Ambient Focus', mood: 'Lembut & bersih' },
];

const QUICK_TEMPLATES = [
  { id: 't-vlog', label: 'Daily Vlog', filter: 'warm', soundtrack: 'acoustic-day', ratio: '16:9' as AspectRatioOption },
  { id: 't-cine', label: 'Cinema Cut', filter: 'moody', soundtrack: 'cinematic-rise', ratio: '2.39:1' as AspectRatioOption },
  { id: 't-reels', label: 'Reels Pop', filter: 'vivid', soundtrack: 'sunset-lofi', ratio: '9:16' as AspectRatioOption },
  { id: 't-mono', label: 'Classic Mono', filter: 'bw', soundtrack: 'night-synth', ratio: '1:1' as AspectRatioOption },
];

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

const CLIP_COLORS = [
  'from-sky-500 to-blue-700',
  'from-pink-500 to-rose-700',
  'from-emerald-500 to-teal-700',
  'from-violet-500 to-indigo-700',
  'from-amber-500 to-orange-700',
];

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export default function ProOfflineEditor({
  initialTemplate,
  initialPrompt = '',
  onCancel,
  onSave,
}: ProOfflineEditorProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [activeTab, setActiveTab] = useState<VideoEditorTab>('editor');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);

  const [aspectRatio, setAspectRatio] = useState<AspectRatioOption>('9:16');
  const [activeFilter, setActiveFilter] = useState<string>('none');
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [soundtrack, setSoundtrack] = useState<string>('sunset-lofi');
  const [prompt, setPrompt] = useState<string>(initialTemplate?.prompt ?? initialPrompt);

  // Captions & Credits
  const [captionMode, setCaptionMode] = useState<'add' | 'auto' | 'credits'>('add');
  const [creditsTab, setCreditsTab] = useState<'opening' | 'closing'>('opening');
  const [captionText, setCaptionText] = useState<string>('');
  const [captionPos, setCaptionPos] = useState<'top' | 'center' | 'bottom'>('bottom');
  const [creditsOpening, setCreditsOpening] = useState<string>(initialTemplate?.title ?? '');
  const [creditsClosing, setCreditsClosing] = useState<string>('TRISUMA STUDIO');

  // Clips timeline
  const [clips, setClips] = useState<TimelineClip[]>([
    { id: 'clip-1', label: 'Clip 1', durationSec: 4, color: CLIP_COLORS[0], speed: 1, volume: 100, muted: false, flipX: false, rotate: 0 },
    { id: 'clip-2', label: 'Clip 2', durationSec: 5, color: CLIP_COLORS[1], speed: 1, volume: 100, muted: false, flipX: false, rotate: 0 },
    { id: 'clip-3', label: 'Clip 3', durationSec: 3, color: CLIP_COLORS[2], speed: 1, volume: 100, muted: false, flipX: false, rotate: 0 },
  ]);
  const [selectedClipId, setSelectedClipId] = useState<string>('clip-1');

  const totalDuration = useMemo(
    () => clips.reduce((acc, clip) => acc + Math.max(0.5, clip.durationSec / (clip.speed ?? 1)), 0),
    [clips]
  );

  // Cari klip yang sedang aktif berdasarkan currentTime
  const activeClipInfo = useMemo(() => {
    let elapsed = 0;
    for (const clip of clips) {
      const effectiveDur = Math.max(0.5, clip.durationSec / (clip.speed ?? 1));
      if (currentTime < elapsed + effectiveDur) {
        return { clip, offset: currentTime - elapsed, effectiveDur };
      }
      elapsed += effectiveDur;
    }
    const last = clips[clips.length - 1];
    return { clip: last, offset: 0, effectiveDur: last ? last.durationSec : 1 };
  }, [clips, currentTime]);

  const selectedClip = useMemo(
    () => clips.find((c) => c.id === selectedClipId) ?? clips[0],
    [clips, selectedClipId]
  );

  // Playback timer loop
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setCurrentTime((prev) => {
        if (prev + 0.1 >= totalDuration) {
          setIsPlaying(false);
          return 0;
        }
        return Number((prev + 0.1).toFixed(2));
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [isPlaying, totalDuration]);

  // Sinkronisasi video element jika klip aktif adalah video asli
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || activeClipInfo.clip?.mediaType !== 'video') return;
    vid.playbackRate = activeClipInfo.clip.speed ?? 1;
    vid.muted = Boolean(activeClipInfo.clip.muted);
    vid.volume = Math.min(1, Math.max(0, (activeClipInfo.clip.volume ?? 100) / 100));
    if (isPlaying) {
      void vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [isPlaying, activeClipInfo.clip]);

  const activeAspectClass =
    ASPECT_RATIOS.find((item) => item.key === aspectRatio)?.className ?? 'aspect-video';

  const combinedFilterCss = useMemo(() => {
    const base = FILTER_PRESETS.find((f) => f.id === activeFilter)?.css ?? 'none';
    const extra = `brightness(${brightness}%) contrast(${contrast}%)`;
    return base === 'none' ? extra : `${base} ${extra}`;
  }, [activeFilter, brightness, contrast]);

  const updateSelectedClip = (patch: Partial<TimelineClip>) => {
    if (!selectedClip) return;
    setClips((prev) => prev.map((c) => (c.id === selectedClip.id ? { ...c, ...patch } : c)));
  };

  const handleUploadMedia = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const newClips: TimelineClip[] = Array.from(files).map((file, idx) => {
      const isVideo = file.type.startsWith('video/');
      const url = URL.createObjectURL(file);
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
      };
    });
    setClips((prev) => [...prev, ...newClips]);
    setSelectedClipId(newClips[0].id);
  };

  const handleAddBlankClip = () => {
    const nextNum = clips.length + 1;
    const clip: TimelineClip = {
      id: `clip-${Date.now()}`,
      label: `Clip ${nextNum}`,
      durationSec: 4,
      color: CLIP_COLORS[nextNum % CLIP_COLORS.length],
      speed: 1,
      volume: 100,
      muted: false,
      flipX: false,
      rotate: 0,
    };
    setClips((prev) => [...prev, clip]);
    setSelectedClipId(clip.id);
  };

  const handleSplitClip = () => {
    if (!selectedClip || selectedClip.durationSec < 2) return;
    const halfA = Math.max(1, Math.floor(selectedClip.durationSec / 2));
    const halfB = Math.max(1, selectedClip.durationSec - halfA);
    const idx = clips.findIndex((c) => c.id === selectedClip.id);
    if (idx === -1) return;
    const partA: TimelineClip = { ...selectedClip, durationSec: halfA };
    const partB: TimelineClip = {
      ...selectedClip,
      id: `clip-${Date.now()}`,
      label: `${selectedClip.label} B`,
      durationSec: halfB,
    };
    const next = [...clips];
    next.splice(idx, 1, partA, partB);
    setClips(next);
    setSelectedClipId(partB.id);
  };

  const handleDuplicateClip = () => {
    if (!selectedClip) return;
    const idx = clips.findIndex((c) => c.id === selectedClip.id);
    const copy: TimelineClip = {
      ...selectedClip,
      id: `clip-${Date.now()}`,
      label: `${selectedClip.label}*`,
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
    const next = [...clips];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    setClips(next);
  };

  const handleRemoveClip = (id: string) => {
    if (clips.length <= 1) return;
    const next = clips.filter((c) => c.id !== id);
    setClips(next);
    if (selectedClipId === id) setSelectedClipId(next[0].id);
  };

  const captionPosClass =
    captionPos === 'top' ? 'top-6' : captionPos === 'center' ? 'top-1/2 -translate-y-1/2' : 'bottom-12';

  const mediaTransform = `scaleX(${activeClipInfo.clip?.flipX ? -1 : 1}) rotate(${activeClipInfo.clip?.rotate ?? 0}deg)`;

  return (
    <div className="flex min-h-[calc(100vh-5rem)] w-full flex-col overflow-hidden rounded-3xl border border-line bg-surface text-ink shadow-xl">
      <input
        ref={fileRef}
        type="file"
        accept="video/*,image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          handleUploadMedia(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Top Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-line bg-raised/50 px-4">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink transition hover:bg-raised"
        >
          Batal
        </button>

        <div className="flex items-center gap-2 text-xs font-semibold text-muted">
          <span className="text-ink">{initialTemplate?.title ?? 'Pro Video Editor'}</span>
          <span>•</span>
          <span>{formatTime(currentTime)} / {formatTime(totalDuration)}</span>
          <span>•</span>
          <span>{clips.length} klip</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-accent"
          >
            <Upload className="h-3.5 w-3.5 text-accent" />
            <span className="hidden sm:inline">Tambah Media</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onSave({
                aspectRatio,
                filter: activeFilter,
                soundtrack,
                captionText,
                creditsOpening,
                creditsClosing,
                clips,
                prompt,
              })
            }
            className="rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-accent-ink shadow-sm transition hover:opacity-90"
          >
            Simpan Proyek
          </button>
        </div>
      </header>

      {/* Preview Stage */}
      <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-bg/80 px-4 py-6">
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            backgroundImage: 'radial-gradient(var(--line) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />

        <div
          className={`relative flex w-full max-w-2xl items-center justify-center overflow-hidden rounded-2xl border border-line bg-slate-950 shadow-2xl transition-all duration-300 ${activeAspectClass}`}
          style={{ filter: combinedFilterCss }}
        >
          {activeClipInfo.clip?.mediaUrl ? (
            activeClipInfo.clip.mediaType === 'video' ? (
              <video
                ref={videoRef}
                key={activeClipInfo.clip.mediaUrl}
                src={activeClipInfo.clip.mediaUrl}
                style={{ transform: mediaTransform }}
                className="h-full w-full object-contain transition-transform duration-200"
                playsInline
              />
            ) : (
              <img
                src={activeClipInfo.clip.mediaUrl}
                alt={activeClipInfo.clip.label}
                style={{ transform: mediaTransform }}
                className="h-full w-full object-contain transition-transform duration-200"
              />
            )
          ) : (
            <div
              className="absolute inset-0"
              style={{
                background: initialTemplate
                  ? `linear-gradient(145deg, ${initialTemplate.gradientFrom}, ${initialTemplate.gradientTo})`
                  : 'radial-gradient(circle at 30% 25%, rgba(56,189,248,0.45), transparent 55%), radial-gradient(circle at 75% 75%, rgba(16,185,129,0.35), transparent 55%), #0b0f14',
              }}
            />
          )}

          {/* Opening Credits Overlay */}
          {creditsOpening && currentTime < 2.5 && (
            <div className="relative z-10 px-6 text-center text-lg font-bold tracking-tight text-white drop-shadow sm:text-2xl">
              {creditsOpening}
            </div>
          )}

          {/* Caption Overlay */}
          {captionText && (
            <div className={`absolute left-4 right-4 z-20 flex justify-center ${captionPosClass}`}>
              <span className="rounded-lg bg-black/70 px-3.5 py-1.5 text-center text-sm font-semibold text-white backdrop-blur-sm">
                {captionText}
              </span>
            </div>
          )}

          {/* Badge Status Klip */}
          <span className="absolute right-3 top-3 z-20 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-medium text-white/90 backdrop-blur-md">
            {activeClipInfo.clip?.label} • {aspectRatio} • {activeClipInfo.clip?.speed ?? 1}x
          </span>

          {/* Tombol Play/Pause */}
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            className="absolute bottom-3 left-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-md transition hover:bg-accent hover:text-accent-ink"
            aria-label={isPlaying ? 'Jeda preview' : 'Putar preview'}
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 pl-0.5" />}
          </button>
        </div>

        {/* Scrubber Progress Bar */}
        <div className="relative mt-4 flex w-full max-w-2xl items-center gap-3">
          <span className="text-[11px] font-medium text-muted">{formatTime(currentTime)}</span>
          <input
            type="range"
            min={0}
            max={Math.max(0.5, totalDuration)}
            step={0.1}
            value={Math.min(currentTime, totalDuration)}
            onChange={(e) => setCurrentTime(Number(e.target.value))}
            aria-label="Geser waktu video"
            className="h-1.5 flex-1 cursor-pointer accent-[var(--accent)]"
          />
          <span className="text-[11px] font-medium text-muted">{formatTime(totalDuration)}</span>
        </div>
      </main>

      {/* Bottom Contextual Panel */}
      <section className="shrink-0 border-t border-line bg-surface px-4 py-3.5">
        <div className="mx-auto max-w-4xl">
          {activeTab === 'templates' && (
            <div className="space-y-3">
              <div className="flex gap-2 overflow-x-auto pb-1">
                {QUICK_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setActiveFilter(tpl.filter);
                      setSoundtrack(tpl.soundtrack);
                      setAspectRatio(tpl.ratio);
                    }}
                    className="shrink-0 rounded-xl border border-line bg-raised px-4 py-2 text-xs font-semibold text-ink transition hover:border-accent"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Catatan / prompt gaya video..."
                className="w-full rounded-xl border border-line bg-raised px-3.5 py-2 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
              />
            </div>
          )}

          {activeTab === 'editor' && (
            <div className="space-y-3">
              {/* Toolbar Aksi Klip Terpilih */}
              {selectedClip && (
                <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-line bg-raised/70 p-2">
                  <button type="button" onClick={handleSplitClip} title="Potong klip menjadi 2" className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-ink hover:border-accent">
                    <SplitSquareHorizontal className="h-3.5 w-3.5 text-accent" /> Split
                  </button>
                  <button type="button" onClick={handleDuplicateClip} title="Duplikat klip" className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-ink hover:border-accent">
                    <Copy className="h-3.5 w-3.5" /> Duplikat
                  </button>
                  <button type="button" onClick={() => handleMoveClip(-1)} title="Geser ke kiri" className="rounded-lg border border-line bg-surface p-1.5 text-ink hover:border-accent">
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => handleMoveClip(1)} title="Geser ke kanan" className="rounded-lg border border-line bg-surface p-1.5 text-ink hover:border-accent">
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => updateSelectedClip({ flipX: !selectedClip.flipX })} title="Balik horizontal" className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${selectedClip.flipX ? 'border-accent bg-accent text-accent-ink' : 'border-line bg-surface text-ink'}`}>
                    <FlipHorizontal2 className="h-3.5 w-3.5" /> Flip
                  </button>
                  <button type="button" onClick={() => updateSelectedClip({ rotate: ((selectedClip.rotate ?? 0) + 90) % 360 })} title="Putar 90°" className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-ink hover:border-accent">
                    <RotateCw className="h-3.5 w-3.5" /> {selectedClip.rotate ?? 0}°
                  </button>
                  <button type="button" onClick={() => updateSelectedClip({ muted: !selectedClip.muted })} title="Bisu / suara" className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${selectedClip.muted ? 'border-danger text-danger bg-surface' : 'border-line bg-surface text-ink'}`}>
                    {selectedClip.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  </button>

                  <div className="ml-auto flex flex-wrap items-center gap-3 px-1">
                    <label className="flex items-center gap-1.5 text-[11px] text-muted">
                      <Gauge className="h-3.5 w-3.5" />
                      <select
                        value={selectedClip.speed ?? 1}
                        onChange={(e) => updateSelectedClip({ speed: Number(e.target.value) })}
                        className="rounded-lg border border-line bg-surface px-1.5 py-1 text-[11px] font-semibold text-ink"
                      >
                        {SPEED_OPTIONS.map((sp) => (
                          <option key={sp} value={sp}>{sp}x</option>
                        ))}
                      </select>
                    </label>
                    <label className="flex items-center gap-1.5 text-[11px] text-muted">
                      <span>Durasi</span>
                      <input
                        type="range"
                        min={1}
                        max={20}
                        value={selectedClip.durationSec}
                        onChange={(e) => updateSelectedClip({ durationSec: Number(e.target.value) })}
                        className="w-20 accent-[var(--accent)]"
                      />
                      <span className="w-6 font-semibold text-ink">{selectedClip.durationSec}s</span>
                    </label>
                  </div>
                </div>
              )}

              {/* Strip Timeline Klip */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {clips.map((clip) => {
                  const isSelected = clip.id === selectedClip?.id;
                  return (
                    <div
                      key={clip.id}
                      onClick={() => setSelectedClipId(clip.id)}
                      className={`group relative flex h-14 min-w-[110px] shrink-0 cursor-pointer items-center justify-between rounded-xl bg-gradient-to-r px-3 transition ${clip.color} ${
                        isSelected ? 'ring-2 ring-accent ring-offset-2 ring-offset-[var(--surface)]' : 'opacity-85 hover:opacity-100'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-white">{clip.label}</div>
                        <div className="text-[10px] text-white/85">
                          {clip.durationSec}s {clip.speed && clip.speed !== 1 ? `• ${clip.speed}x` : ''}
                        </div>
                      </div>
                      {clips.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveClip(clip.id);
                          }}
                          className="rounded-full bg-black/35 p-1 text-white opacity-0 transition group-hover:opacity-100 hover:bg-black/65"
                          aria-label={`Hapus ${clip.label}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex h-14 shrink-0 items-center gap-1.5 rounded-xl border border-dashed border-accent/60 bg-accent/10 px-3 text-xs font-semibold text-accent transition hover:bg-accent/20"
                >
                  <Upload className="h-4 w-4" /> Media
                </button>
                <button
                  type="button"
                  onClick={handleAddBlankClip}
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-dashed border-line bg-raised text-ink transition hover:border-accent"
                  aria-label="Tambah klip kosong"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>
            </div>
          )}

          {activeTab === 'filters' && (
            <div className="space-y-3">
              <div className="flex gap-2 overflow-x-auto pb-1">
                {FILTER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setActiveFilter(preset.id)}
                    className={`shrink-0 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                      activeFilter === preset.id
                        ? 'border-accent bg-accent text-accent-ink'
                        : 'border-line bg-raised text-ink hover:border-muted'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex items-center gap-3 text-xs text-muted">
                  <span className="w-20">Kecerahan</span>
                  <input type="range" min={60} max={150} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="flex-1 accent-[var(--accent)]" />
                  <span className="w-10 text-right font-semibold text-ink">{brightness}%</span>
                </label>
                <label className="flex items-center gap-3 text-xs text-muted">
                  <span className="w-20">Kontras</span>
                  <input type="range" min={60} max={160} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="flex-1 accent-[var(--accent)]" />
                  <span className="w-10 text-right font-semibold text-ink">{contrast}%</span>
                </label>
              </div>
            </div>
          )}

          {activeTab === 'captions' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {(['add', 'auto', 'credits'] as const).map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setCaptionMode(sub)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
                        captionMode === sub ? 'bg-accent text-accent-ink' : 'bg-raised text-muted hover:text-ink'
                      }`}
                    >
                      {sub}
                    </button>
                  ))}
                </div>
                {captionMode !== 'credits' && (
                  <div className="flex items-center gap-1 text-[11px]">
                    {(['top', 'center', 'bottom'] as const).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => setCaptionPos(pos)}
                        className={`rounded-lg border px-2 py-1 capitalize ${
                          captionPos === pos ? 'border-accent bg-accent/15 font-semibold text-ink' : 'border-line bg-raised text-muted'
                        }`}
                      >
                        {pos}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {captionMode === 'credits' ? (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setCreditsTab('opening')} className={`text-xs font-semibold ${creditsTab === 'opening' ? 'text-accent underline' : 'text-muted'}`}>Opening</button>
                    <button type="button" onClick={() => setCreditsTab('closing')} className={`text-xs font-semibold ${creditsTab === 'closing' ? 'text-accent underline' : 'text-muted'}`}>Closing</button>
                  </div>
                  <input
                    type="text"
                    value={creditsTab === 'opening' ? creditsOpening : creditsClosing}
                    onChange={(e) =>
                      creditsTab === 'opening' ? setCreditsOpening(e.target.value) : setCreditsClosing(e.target.value)
                    }
                    placeholder={creditsTab === 'opening' ? 'Judul pembuka...' : 'Kredit penutup...'}
                    className="flex-1 rounded-xl border border-line bg-raised px-3.5 py-2 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                  />
                </div>
              ) : captionMode === 'auto' ? (
                <button
                  type="button"
                  onClick={() => setCaptionText('Auto subtitle aktif — siap disinkronkan')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-accent/40 bg-accent/15 px-3.5 py-2 text-xs font-semibold text-accent hover:bg-accent/25"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Generate Auto Captions
                </button>
              ) : (
                <input
                  type="text"
                  value={captionText}
                  onChange={(e) => setCaptionText(e.target.value)}
                  placeholder="Tulis teks subtitle/caption di sini..."
                  className="w-full rounded-xl border border-line bg-raised px-3.5 py-2 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
                />
              )}
            </div>
          )}

          {activeTab === 'soundtracks' && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {SOUNDTRACKS.map((track) => {
                const isSelected = soundtrack === track.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => setSoundtrack(track.id)}
                    className={`flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-left transition ${
                      isSelected
                        ? 'border-accent bg-accent text-accent-ink'
                        : 'border-line bg-raised text-ink hover:border-muted'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold">{track.title}</div>
                      <div className={`text-[10px] ${isSelected ? 'opacity-80' : 'text-muted'}`}>{track.mood}</div>
                    </div>
                    {isSelected && <Check className="h-3.5 w-3.5" />}
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === 'aspect-ratio' && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {ASPECT_RATIOS.map((ratio) => (
                <button
                  key={ratio.key}
                  type="button"
                  onClick={() => setAspectRatio(ratio.key)}
                  className={`shrink-0 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
                    aspectRatio === ratio.key
                      ? 'border-accent bg-accent text-accent-ink'
                      : 'border-line bg-raised text-ink hover:border-muted'
                  }`}
                >
                  {ratio.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Bottom Tab Navigation */}
      <nav
        aria-label="Tab Editor Video"
        className="flex shrink-0 items-center justify-around overflow-x-auto border-t border-line bg-raised/50 px-2 py-2"
      >
        {BOTTOM_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex min-w-[70px] flex-col items-center gap-1 rounded-xl px-2.5 py-1.5 text-[10px] font-semibold transition ${
                isActive ? 'bg-surface text-accent shadow-sm' : 'text-muted hover:text-ink'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}