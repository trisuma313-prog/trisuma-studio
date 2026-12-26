'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Wand2,
  Film,
  Sparkles,
  Palette,
  LayoutGrid,
  Clapperboard,
  Paintbrush,
  Upload,
  Check,
  X,
  ArrowLeft,
  Layers,
} from 'lucide-react';

export type StudioRouteMode =
  | 'photo-remix'
  | 'video-remix'
  | 'video-maker'
  | 'video-editor'
  | 'collage'
  | 'clip'
  | 'magic'
  | 'art'
  | 'moods'
  | 'cinematic'
  | 'animation';

export interface DiscoveryTemplate {
  id: string;
  title: string;
  subtitle: string;
  category: 'video-remix' | 'photo-remix' | 'moods' | 'art';
  prompt: string;
  badge?: string;
  gradientFrom: string;
  gradientTo: string;
  accentLabel: string;
}

export interface StudioDiscoveryHubProps {
  onSelectMode: (mode: StudioRouteMode, template?: DiscoveryTemplate) => void;
  onQuickPrompt?: (prompt: string, mode: StudioRouteMode) => void;
  onOpenMediaPicker?: (mode: StudioRouteMode) => void;
  initialBackground?: string;
  showMagicHub?: boolean;
  onMagicHubChange?: (open: boolean) => void;
}

interface BackdropPreset {
  id: string;
  label: string;
  css: string;
}

type BgFitMode = 'blur-fill' | 'cover' | 'fit';

const BACKDROP_PRESETS: BackdropPreset[] = [
  {
    id: 'romantic-bloom',
    label: 'Romantic Bloom',
    css: 'radial-gradient(circle at 20% 20%, rgba(251, 182, 206, 0.38), transparent 45%), radial-gradient(circle at 80% 22%, rgba(167, 243, 208, 0.32), transparent 45%), radial-gradient(circle at 50% 85%, rgba(253, 230, 138, 0.28), transparent 48%), linear-gradient(155deg, #101729 0%, #1d1a30 50%, #122629 100%)',
  },
  {
    id: 'golden-hour',
    label: 'Golden Hour',
    css: 'radial-gradient(circle at 18% 18%, rgba(251, 146, 60, 0.34), transparent 45%), radial-gradient(circle at 82% 30%, rgba(244, 114, 182, 0.28), transparent 45%), linear-gradient(160deg, #1c1218 0%, #26181d 55%, #161822 100%)',
  },
  {
    id: 'midnight-luxury',
    label: 'Midnight Luxury',
    css: 'radial-gradient(circle at 25% 20%, rgba(56, 189, 248, 0.24), transparent 46%), radial-gradient(circle at 80% 78%, rgba(139, 92, 246, 0.26), transparent 46%), linear-gradient(180deg, #080c14 0%, #111827 100%)',
  },
  {
    id: 'fresh-sage',
    label: 'Fresh Sage',
    css: 'radial-gradient(circle at 22% 15%, rgba(52, 211, 153, 0.3), transparent 46%), radial-gradient(circle at 82% 82%, rgba(45, 212, 191, 0.24), transparent 46%), linear-gradient(165deg, #0b1917 0%, #0f1f24 100%)',
  },
];

// 3 Orbital Tomoe mengelilingi Magic Studio (gaya Sharingan)
const SHARINGAN_ORBIT_MENUS: Array<{
  mode: StudioRouteMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  angleDeg: number;
}> = [
  {
    mode: 'cinematic',
    label: 'Cinematic',
    icon: Clapperboard,
    color: 'from-rose-500 to-red-700 shadow-red-600/50',
    angleDeg: -90,
  },
  {
    mode: 'collage',
    label: 'Kolase',
    icon: LayoutGrid,
    color: 'from-amber-400 to-orange-600 shadow-orange-500/45',
    angleDeg: 30,
  },
  {
    mode: 'video-editor',
    label: 'Edit Video',
    icon: Film,
    color: 'from-sky-400 to-blue-600 shadow-blue-500/45',
    angleDeg: 150,
  },
];

// Sub-menu di dalam Magic Studio (masing-masing punya room sendiri)
const MAGIC_SUB_ROOMS: Array<{
  mode: StudioRouteMode;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}> = [
  {
    mode: 'magic',
    label: 'Magic Pro Tools',
    desc: 'Hapus BG, objek, restorasi & UMKM',
    icon: Layers,
    color: 'from-fuchsia-500 to-purple-600',
  },
  {
    mode: 'photo-remix',
    label: 'Remix Foto',
    desc: 'Restorasi, kamera, dunia & prompt AI',
    icon: Wand2,
    color: 'from-pink-400 to-rose-600',
  },
  {
    mode: 'art',
    label: 'Gaya Art',
    desc: 'Anime, Ghibli, 3D, sketsa & film analog',
    icon: Palette,
    color: 'from-violet-400 to-indigo-600',
  },
  {
    mode: 'clip',
    label: 'Momen 1-Klik',
    desc: 'Preset cepat & potret natural instan',
    icon: Sparkles,
    color: 'from-emerald-400 to-teal-600',
  },
];

export default function StudioDiscoveryHub({
  onSelectMode,
  initialBackground = 'romantic-bloom',
  showMagicHub: controlledShowMagicHub,
  onMagicHubChange,
}: StudioDiscoveryHubProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [activeBackdropId, setActiveBackdropId] = useState<string>(initialBackground);
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const [bgFitMode, setBgFitMode] = useState<BgFitMode>('blur-fill');
  const [bgPosY, setBgPosY] = useState<number>(25); // default agak ke atas agar wajah tidak terpotong
  const [bgDim, setBgDim] = useState<number>(48);
  const [showBgPicker, setShowBgPicker] = useState<boolean>(false);
  const [internalShowMagicHub, setInternalShowMagicHub] = useState<boolean>(false);
  const showMagicHub = controlledShowMagicHub ?? internalShowMagicHub;
  const setShowMagicHub = (next: boolean) => {
    setInternalShowMagicHub(next);
    onMagicHubChange?.(next);
  };

  const activeBackdrop = useMemo<BackdropPreset>(() => {
    return (
      BACKDROP_PRESETS.find((preset) => preset.id === activeBackdropId) ??
      BACKDROP_PRESETS[0]
    );
  }, [activeBackdropId]);

  useEffect(() => {
    return () => {
      if (customBgUrl && customBgUrl.startsWith('blob:')) {
        URL.revokeObjectURL(customBgUrl);
      }
    };
  }, [customBgUrl]);

  const handleUploadBg = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCustomBgUrl(URL.createObjectURL(file));
    setBgFitMode('blur-fill');
    setBgPosY(25);
  };

  return (
    <div
      className="relative flex min-h-[calc(100vh-64px)] w-full flex-col items-center justify-center overflow-hidden px-4 py-10 text-white transition-all duration-500"
      style={!customBgUrl ? { background: activeBackdrop.css } : undefined}
    >
      {/* Layer Animasi Sharingan Orbit (Ringan GPU CSS) */}
      <style>{`
        @keyframes trisuma-sharingan-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes trisuma-sharingan-counter {
          from { transform: translate(-50%, -50%) rotate(0deg); }
          to { transform: translate(-50%, -50%) rotate(-360deg); }
        }
        .sharingan-orbit {
          animation: trisuma-sharingan-spin 26s linear infinite;
        }
        .sharingan-item-upright {
          animation: trisuma-sharingan-counter 26s linear infinite;
        }
        .sharingan-stage:hover .sharingan-orbit,
        .sharingan-stage:hover .sharingan-item-upright {
          animation-play-state: paused;
        }
      `}</style>

      {/* Render Custom Backdrop dengan Mode Anti-Terpotong */}
      {customBgUrl && (
        <>
          {bgFitMode === 'blur-fill' && (
            <img
              src={customBgUrl}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-75 blur-2xl"
              style={{ objectPosition: `50% ${bgPosY}%` }}
            />
          )}
          <img
            src={customBgUrl}
            alt="Latar Studio"
            className={`pointer-events-none absolute inset-0 h-full w-full transition-all duration-300 ${
              bgFitMode === 'cover' ? 'object-cover' : 'object-contain'
            }`}
            style={{ objectPosition: `50% ${bgPosY}%` }}
          />
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-200"
            style={{ backgroundColor: `rgba(8, 10, 18, ${bgDim / 100})` }}
          />
        </>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleUploadBg}
      />

      {/* Tombol Edit Backdrop di Pojok Kanan Atas */}
      <div className="absolute right-4 top-4 z-30 sm:right-6 sm:top-6">
        <button
          type="button"
          onClick={() => setShowBgPicker((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/45 px-3.5 py-2 text-xs font-medium text-white backdrop-blur-md transition hover:bg-black/65"
        >
          {showBgPicker ? <X className="h-3.5 w-3.5" /> : <Paintbrush className="h-3.5 w-3.5" />}
          Backdrop
        </button>

        {showBgPicker && (
          <div className="mt-2 flex w-64 flex-col gap-2 rounded-2xl border border-white/20 bg-black/80 p-3 backdrop-blur-xl">
            <div className="flex flex-col gap-1">
              {BACKDROP_PRESETS.map((preset) => {
                const selected = !customBgUrl && preset.id === activeBackdropId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setCustomBgUrl(null);
                      setActiveBackdropId(preset.id);
                    }}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                      selected ? 'bg-white text-slate-950' : 'text-white/85 hover:bg-white/15'
                    }`}
                  >
                    <span>{preset.label}</span>
                    {selected && <Check className="h-3.5 w-3.5" />}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/35 bg-white/10 px-3 py-2 text-xs font-medium text-pink-200 transition hover:bg-white/20"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Foto BG
            </button>

            {customBgUrl && (
              <div className="space-y-2.5 border-t border-white/15 pt-2.5">
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'blur-fill', label: 'Blur-Fill' },
                      { id: 'cover', label: 'Cover' },
                      { id: 'fit', label: 'Fit' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setBgFitMode(m.id)}
                      className={`rounded-lg py-1.5 text-[10px] font-semibold transition ${
                        bgFitMode === m.id
                          ? 'bg-pink-400 text-slate-950'
                          : 'bg-white/10 text-white/80 hover:bg-white/20'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                <label className="block space-y-1 text-[10px] text-white/80">
                  <div className="flex justify-between">
                    <span>Posisi Fokus Vertikal</span>
                    <span>{bgPosY}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={bgPosY}
                    onChange={(e) => setBgPosY(Number(e.target.value))}
                    className="w-full accent-pink-400"
                  />
                </label>

                <label className="block space-y-1 text-[10px] text-white/80">
                  <div className="flex justify-between">
                    <span>Gelapkan Latar</span>
                    <span>{bgDim}%</span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={80}
                    value={bgDim}
                    onChange={(e) => setBgDim(Number(e.target.value))}
                    className="w-full accent-pink-400"
                  />
                </label>
              </div>
            )}
          </div>
        )}
      </div>

      {/* KONDISI 1: SUB-HUB DI DALAM MAGIC STUDIO */}
      {showMagicHub ? (
        <div className="relative z-20 flex w-full max-w-2xl flex-col items-center gap-6">
          <div className="flex w-full items-center justify-between">
            <button
              type="button"
              onClick={() => setShowMagicHub(false)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/45 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Kembali ke Hub
            </button>
            <span className="rounded-full border border-pink-400/40 bg-pink-500/20 px-3 py-1 text-xs font-semibold text-pink-100 backdrop-blur-md">
              Magic Studio
            </span>
          </div>

          <div className="grid w-full grid-cols-1 gap-3.5 sm:grid-cols-2">
            {MAGIC_SUB_ROOMS.map((room) => {
              const Icon = room.icon;
              return (
                <button
                  key={room.mode}
                  type="button"
                  onClick={() => onSelectMode(room.mode)}
                  className="group flex items-center gap-4 rounded-3xl border border-white/20 bg-black/50 p-5 text-left backdrop-blur-xl transition duration-200 hover:-translate-y-0.5 hover:border-white/50 hover:bg-black/65"
                >
                  <span
                    className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg transition group-hover:scale-105 ${room.color}`}
                  >
                    <Icon className="h-7 w-7" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white">{room.label}</div>
                    <div className="mt-0.5 text-xs text-white/75">{room.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        /* KONDISI 2: SHARINGAN ORBITAL HUB */
        <div className="sharingan-stage relative z-20 flex h-[340px] w-[340px] items-center justify-center sm:h-[420px] sm:w-[420px]">
          {/* Cincin Luar Sharingan */}
          <div className="pointer-events-none absolute inset-4 rounded-full border-2 border-red-500/40 bg-gradient-to-br from-red-950/35 via-black/30 to-black/55 shadow-[0_0_90px_rgba(220,38,38,0.28)] backdrop-blur-[2px]" />
          <div className="pointer-events-none absolute inset-[68px] rounded-full border border-red-400/35" />

          {/* Orbital Berputar (3 Tomoe: Cinematic, Kolase, Edit Video) */}
          <div className="sharingan-orbit absolute inset-0">
            {SHARINGAN_ORBIT_MENUS.map((item) => {
              const Icon = item.icon;
              const rad = (item.angleDeg * Math.PI) / 180;
              const xPercent = Math.cos(rad) * 39;
              const yPercent = Math.sin(rad) * 39;

              return (
                <button
                  key={item.mode}
                  type="button"
                  onClick={() => onSelectMode(item.mode)}
                  style={{
                    left: `calc(50% + ${xPercent}%)`,
                    top: `calc(50% + ${yPercent}%)`,
                  }}
                  className="sharingan-item-upright group absolute z-20 flex flex-col items-center gap-1.5 focus:outline-none"
                >
                  <div
                    className={`flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br text-white shadow-2xl ring-2 ring-white/30 transition duration-200 group-hover:scale-110 group-hover:ring-white sm:h-[72px] sm:w-[72px] ${item.color}`}
                  >
                    <Icon className="h-7 w-7" />
                  </div>
                  <span className="whitespace-nowrap rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Pupil Tengah: Magic Studio */}
          <button
            type="button"
            onClick={() => setShowMagicHub(true)}
            className="group relative z-30 flex h-28 w-28 flex-col items-center justify-center rounded-full border-2 border-red-400/60 bg-black/75 text-center shadow-[0_0_55px_rgba(239,68,68,0.5)] backdrop-blur-xl transition duration-300 hover:scale-105 hover:bg-black/85 active:scale-95 sm:h-32 sm:w-32"
          >
            <Sparkles className="h-7 w-7 text-red-300 transition group-hover:rotate-12" />
            <span className="mt-1 text-xs font-bold tracking-wide text-white sm:text-sm">
              Magic Studio
            </span>
            <span className="text-[10px] text-white/65">4 Room Foto</span>
          </button>
        </div>
      )}
    </div>
  );
}