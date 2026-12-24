'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Film,
  Image as ImageIcon,
  Layers,
  Wand2,
  Palette,
  Search,
  Upload,
  RotateCcw,
  X,
} from 'lucide-react';

export interface StudioDiscoveryHubProps {
  onSelectMode: (mode: 'photo' | 'video') => void;
  onSelectPresetPrompt: (prompt: string, ratio?: string, roomId?: string) => void;
}

interface RadialNode {
  id: string;
  label: string;
  sublabel: string;
  icon: React.ComponentType<{ className?: string }>;
  mode: 'photo' | 'video';
  prompt: string;
  ratio: string;
  color: string;
  ring: string;
  angleDeg: number;
}

interface BgTheme {
  id: string;
  label: string;
  style: React.CSSProperties;
  swatch: string;
}

const BG_THEMES: BgTheme[] = [
  {
    id: 'kasih-sayang',
    label: 'Kasih Sayang',
    swatch: 'linear-gradient(135deg, #ffe4e6 0%, #fef3c7 55%, #e0f2fe 100%)',
    style: {
      background:
        'radial-gradient(circle at 15% 20%, rgba(251, 207, 232, 0.55) 0%, transparent 48%), radial-gradient(circle at 85% 25%, rgba(253, 230, 138, 0.45) 0%, transparent 46%), radial-gradient(circle at 50% 90%, rgba(186, 230, 253, 0.48) 0%, transparent 52%), linear-gradient(135deg, #fff5f7 0%, #fffaf2 50%, #f4faff 100%)',
    },
  },
  {
    id: 'senja-romantis',
    label: 'Senja Romantis',
    swatch: 'linear-gradient(135deg, #fecdd3 0%, #fdba74 100%)',
    style: {
      background:
        'radial-gradient(circle at 80% 15%, rgba(254, 215, 170, 0.6) 0%, transparent 50%), radial-gradient(circle at 20% 80%, rgba(251, 207, 232, 0.55) 0%, transparent 50%), linear-gradient(135deg, #fff1f2 0%, #fff7ed 100%)',
    },
  },
  {
    id: 'embun-pagi',
    label: 'Embun Pagi',
    swatch: 'linear-gradient(135deg, #d1fae5 0%, #bae6fd 100%)',
    style: {
      background:
        'radial-gradient(circle at 20% 20%, rgba(167, 243, 208, 0.45) 0%, transparent 48%), radial-gradient(circle at 80% 80%, rgba(186, 230, 253, 0.5) 0%, transparent 52%), linear-gradient(135deg, #f0fdf4 0%, #f0f9ff 100%)',
    },
  },
  {
    id: 'lavender-lembut',
    label: 'Lavender Lembut',
    swatch: 'linear-gradient(135deg, #e9d5ff 0%, #fbcfe8 100%)',
    style: {
      background:
        'radial-gradient(circle at 25% 15%, rgba(233, 213, 255, 0.55) 0%, transparent 48%), radial-gradient(circle at 75% 85%, rgba(251, 207, 232, 0.5) 0%, transparent 50%), linear-gradient(135deg, #faf5ff 0%, #fff5f8 100%)',
    },
  },
  {
    id: 'malam-elegan',
    label: 'Malam Elegan',
    swatch: 'linear-gradient(135deg, #1e1b4b 0%, #4c1d95 55%, #831843 100%)',
    style: {
      background:
        'radial-gradient(circle at 20% 20%, rgba(168, 85, 247, 0.28) 0%, transparent 48%), radial-gradient(circle at 80% 80%, rgba(244, 63, 94, 0.22) 0%, transparent 50%), linear-gradient(135deg, #0f172a 0%, #1e1b4b 55%, #2a1128 100%)',
    },
  },
];

const RADIAL_NODES: RadialNode[] = [
  {
    id: 'remix-foto',
    label: 'Remix Foto',
    sublabel: 'Edit & tingkatkan foto',
    icon: ImageIcon,
    mode: 'photo',
    prompt: '/photorealistic perbaiki pencahayaan, warna alami, dan ketajaman detail foto',
    ratio: '3:4',
    color: 'text-amber-500',
    ring: 'hover:border-amber-500/70',
    angleDeg: -90,
  },
  {
    id: 'edit-video',
    label: 'Edit Video',
    sublabel: 'Buat video sinematik',
    icon: Film,
    mode: 'video',
    prompt: '',
    ratio: '9:16',
    color: 'text-emerald-500',
    ring: 'hover:border-emerald-500/70',
    angleDeg: -30,
  },
  {
    id: 'momen',
    label: 'Momen 1-Klik',
    sublabel: 'Preset instan siap pakai',
    icon: Sparkles,
    mode: 'photo',
    prompt: '/goldenhour cahaya sore keemasan hangat natural sinematik',
    ratio: '3:4',
    color: 'text-sky-500',
    ring: 'hover:border-sky-500/70',
    angleDeg: 30,
  },
  {
    id: 'gaya-art',
    label: 'Gaya Art',
    sublabel: 'Cat air & sketsa artistik',
    icon: Palette,
    mode: 'photo',
    prompt: '/watercolor ubah foto menjadi gaya lukisan cat air artistik lembut',
    ratio: '4:5',
    color: 'text-pink-500',
    ring: 'hover:border-pink-500/70',
    angleDeg: 90,
  },
  {
    id: 'kolase',
    label: 'Kolase',
    sublabel: 'Komposisi estetik rapi',
    icon: Layers,
    mode: 'photo',
    prompt: '/productphoto tata komposisi foto bersih profesional dan estetik',
    ratio: '1:1',
    color: 'text-violet-500',
    ring: 'hover:border-violet-500/70',
    angleDeg: 150,
  },
  {
    id: 'cinematic',
    label: 'Cinematic',
    sublabel: 'Nuansa film & iklan',
    icon: Wand2,
    mode: 'video',
    prompt: '/cinematicphoto kontras dramatis, pencahayaan film, kualitas tinggi',
    ratio: '16:9',
    color: 'text-orange-500',
    ring: 'hover:border-orange-500/70',
    angleDeg: 210,
  },
];

const SUGGESTION_CHIPS = [
  { label: 'Golden Hour', prompt: '/goldenhour cahaya sore keemasan hangat sinematik', ratio: '3:4' },
  { label: 'Foto Produk UMKM', prompt: '/productphoto pencahayaan studio bersih tajam komersial', ratio: '1:1' },
  { label: 'Restorasi Lama', prompt: '/restorephoto perjelas wajah, hapus goresan, warna alami', ratio: '3:4' },
  { label: 'Gaya Sketsa Art', prompt: '/sketch ubah latar menjadi sketsa pensil artistik elegan', ratio: '4:5' },
  { label: 'Cat Air (Watercolor)', prompt: '/watercolor efek lukisan cat air lembut artistik', ratio: '4:5' },
  { label: 'Reels / TikTok', prompt: '/cinematicphoto kontras tajam siap video vertikal', ratio: '9:16' },
];

const STORAGE_THEME_KEY = 'trisuma_hub_bg_theme';
const STORAGE_IMAGE_KEY = 'trisuma_hub_bg_image';

export default function StudioDiscoveryHub({
  onSelectMode,
  onSelectPresetPrompt,
}: StudioDiscoveryHubProps) {
  const [hovered, setHovered] = useState<RadialNode | null>(null);
  const [bgThemeId, setBgThemeId] = useState<string>('kasih-sayang');
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const [showBgPicker, setShowBgPicker] = useState<boolean>(false);
  const bgFileRef = useRef<HTMLInputElement | null>(null);

  // Muat pilihan background tersimpan
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(STORAGE_THEME_KEY);
      const savedImg = localStorage.getItem(STORAGE_IMAGE_KEY);
      if (savedTheme) setBgThemeId(savedTheme);
      if (savedImg) setCustomBgUrl(savedImg);
    } catch {
      // Abaikan jika storage tidak tersedia
    }
  }, []);

  const activeTheme = BG_THEMES.find((t) => t.id === bgThemeId) || BG_THEMES[0];

  const selectTheme = (id: string) => {
    setBgThemeId(id);
    setCustomBgUrl(null);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, id);
      localStorage.removeItem(STORAGE_IMAGE_KEY);
    } catch {
      // Abaikan
    }
  };

  const handleUploadBg = (files: FileList | null) => {
    const file = files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : null;
      if (!dataUrl) return;
      setCustomBgUrl(dataUrl);
      try {
        localStorage.setItem(STORAGE_IMAGE_KEY, dataUrl);
      } catch {
        // Jika gambar terlalu besar untuk localStorage, tetap tampil untuk sesi ini
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResetBg = () => {
    selectTheme('kasih-sayang');
    setShowBgPicker(false);
  };

  const handleNodeClick = (node: RadialNode) => {
    if (node.mode === 'video') {
      if (node.prompt) onSelectPresetPrompt(node.prompt, node.ratio, node.id);
      onSelectMode('video');
      return;
    }
    onSelectPresetPrompt(node.prompt, node.ratio, node.id);
  };

  const containerBgStyle: React.CSSProperties = customBgUrl
    ? {
        backgroundImage: `linear-gradient(rgba(255,255,255,0.22), rgba(255,255,255,0.28)), url(${customBgUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : activeTheme.style;

  const isDarkBg = !customBgUrl && bgThemeId === 'malam-elegan';

  return (
    <section
      style={containerBgStyle}
      className="relative flex flex-col items-center justify-center overflow-hidden rounded-3xl border border-line/70 px-4 py-8 shadow-sm transition-all duration-500 sm:py-10"
    >
      {/* Input file tersembunyi untuk upload background sendiri */}
      <input
        ref={bgFileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleUploadBg(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Tombol Edit Background (kecil & elegan di pojok kanan atas) */}
      <div className="absolute right-4 top-4 z-30 flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={() => setShowBgPicker((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/75 px-3 py-1.5 text-[11px] font-medium text-zinc-800 shadow-sm backdrop-blur-md transition hover:bg-white/95"
          title="Ubah latar belakang beranda"
        >
          {showBgPicker ? <X className="h-3.5 w-3.5" /> : <Palette className="h-3.5 w-3.5 text-rose-500" />}
          <span>Latar</span>
        </button>

        {showBgPicker && (
          <div className="w-56 space-y-3 rounded-2xl border border-white/70 bg-white/90 p-3 text-zinc-800 shadow-xl backdrop-blur-lg">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold">Pilih Latar</span>
              <button
                type="button"
                onClick={handleResetBg}
                className="inline-flex items-center gap-1 text-[10px] text-zinc-500 hover:text-zinc-900"
              >
                <RotateCcw className="h-3 w-3" /> Default
              </button>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {BG_THEMES.map((t) => {
                const selected = !customBgUrl && bgThemeId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    title={t.label}
                    onClick={() => selectTheme(t.id)}
                    style={{ background: t.swatch }}
                    className={`h-8 w-full rounded-full border-2 transition hover:scale-105 ${
                      selected ? 'border-zinc-900 ring-2 ring-rose-300' : 'border-white'
                    }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => bgFileRef.current?.click()}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-[11px] font-medium text-zinc-800 transition hover:bg-zinc-100"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Foto Sendiri
            </button>
          </div>
        )}
      </div>

      {/* Diagram Melingkar (Radial Orbital Menu) */}
      <div className="relative h-[340px] w-[340px] sm:h-[420px] sm:w-[420px]">
        {/* Cincin orbit luar & dalam */}
        <div
          className={`pointer-events-none absolute inset-[26px] rounded-full border border-dashed sm:inset-[34px] ${
            isDarkBg ? 'border-white/25' : 'border-rose-900/15'
          }`}
        />
        <div
          className={`pointer-events-none absolute inset-[88px] rounded-full border sm:inset-[110px] ${
            isDarkBg ? 'border-white/15' : 'border-rose-900/10'
          }`}
        />

        {/* Lingkaran Inti di Tengah (Glassmorphism) */}
        <div className="absolute left-1/2 top-1/2 z-10 flex h-28 w-28 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-white/70 bg-white/75 p-3 text-center shadow-lg backdrop-blur-md sm:h-36 sm:w-36">
          <Sparkles className="mb-1 h-4 w-4 text-rose-500" />
          <span className="text-[11px] font-bold leading-tight text-zinc-900 sm:text-xs">
            {hovered ? hovered.label : 'TRISUMA'}
          </span>
          <span className="mt-0.5 line-clamp-2 text-[9px] leading-tight text-zinc-600 sm:text-[10px]">
            {hovered ? hovered.sublabel : 'Pilih fitur editing'}
          </span>
        </div>

        {/* 6 Node Fitur Mengorbit (Glassmorphism) */}
        {RADIAL_NODES.map((node) => {
          const Icon = node.icon;
          const rad = (node.angleDeg * Math.PI) / 180;
          const rPct = 37;
          const leftPct = 50 + rPct * Math.cos(rad);
          const topPct = 50 + rPct * Math.sin(rad);

          return (
            <button
              key={node.id}
              type="button"
              onClick={() => handleNodeClick(node)}
              onMouseEnter={() => setHovered(node)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(node)}
              onBlur={() => setHovered(null)}
              style={{ left: `${leftPct}%`, top: `${topPct}%` }}
              className={`group absolute z-20 flex w-[84px] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 rounded-2xl border border-white/75 bg-white/80 px-2 py-2.5 text-center shadow-md backdrop-blur-md transition-all duration-200 hover:scale-105 hover:bg-white/95 sm:w-[100px] sm:py-3 ${node.ring}`}
            >
              <span className="grid h-8 w-8 place-items-center rounded-xl border border-zinc-200/70 bg-white/90 shadow-sm transition group-hover:scale-105 sm:h-9 sm:w-9">
                <Icon className={`h-4 w-4 ${node.color}`} />
              </span>
              <span className="text-[10px] font-semibold leading-tight text-zinc-900 sm:text-[11px]">
                {node.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Saran Cepat — Estetik & Melengkapi */}
      <div className="mt-4 flex max-w-2xl flex-wrap items-center justify-center gap-2">
        <span
          className={`inline-flex items-center gap-1 text-[11px] font-medium ${
            isDarkBg ? 'text-white/80' : 'text-zinc-700'
          }`}
        >
          <Search className="h-3 w-3" /> Saran cepat:
        </span>
        {SUGGESTION_CHIPS.map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={() => onSelectPresetPrompt(chip.prompt, chip.ratio, 'momen')}
            className="rounded-full border border-white/70 bg-white/75 px-3 py-1 text-[11px] font-medium text-zinc-800 shadow-sm backdrop-blur-md transition hover:border-rose-300 hover:bg-white/95"
          >
            {chip.label}
          </button>
        ))}
      </div>
    </section>
  );
}