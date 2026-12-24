'use client';

import React, { useState } from 'react';
import {
  Sparkles,
  Film,
  Image as ImageIcon,
  Layers,
  Wand2,
  Palette,
  Search,
} from 'lucide-react';

export interface StudioDiscoveryHubProps {
  onSelectMode: (mode: 'photo' | 'video') => void;
  onSelectPresetPrompt: (prompt: string, ratio?: string) => void;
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
  angleDeg: number; // posisi melingkar
}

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
    angleDeg: -90, // Atas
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
    angleDeg: -30, // Kanan atas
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
    angleDeg: 30, // Kanan bawah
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
    angleDeg: 90, // Bawah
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
    angleDeg: 150, // Kiri bawah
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
    angleDeg: 210, // Kiri atas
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

export default function StudioDiscoveryHub({
  onSelectMode,
  onSelectPresetPrompt,
}: StudioDiscoveryHubProps) {
  const [hovered, setHovered] = useState<RadialNode | null>(null);

  const handleNodeClick = (node: RadialNode) => {
    if (node.mode === 'video') {
      if (node.prompt) onSelectPresetPrompt(node.prompt, node.ratio);
      onSelectMode('video');
      return;
    }
    onSelectPresetPrompt(node.prompt, node.ratio);
  };

  return (
    <section className="flex flex-col items-center justify-center rounded-3xl border border-line bg-surface/90 px-4 py-8 shadow-sm sm:py-10">
      {/* Diagram Melingkar (Radial Orbital Menu) */}
      <div className="relative h-[340px] w-[340px] sm:h-[420px] sm:w-[420px]">
        {/* Cincin orbit luar & dalam */}
        <div className="pointer-events-none absolute inset-[26px] rounded-full border border-dashed border-line/80 sm:inset-[34px]" />
        <div className="pointer-events-none absolute inset-[88px] rounded-full border border-line/50 sm:inset-[110px]" />

        {/* Lingkaran Inti di Tengah */}
        <div className="absolute left-1/2 top-1/2 z-10 flex h-28 w-28 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-line bg-raised p-3 text-center shadow-lg sm:h-36 sm:w-36">
          <Sparkles className="mb-1 h-4 w-4 text-accent" />
          <span className="text-[11px] font-bold leading-tight text-ink sm:text-xs">
            {hovered ? hovered.label : 'TRISUMA'}
          </span>
          <span className="mt-0.5 line-clamp-2 text-[9px] leading-tight text-muted sm:text-[10px]">
            {hovered ? hovered.sublabel : 'Pilih fitur editing'}
          </span>
        </div>

        {/* 6 Node Fitur Mengorbit */}
        {RADIAL_NODES.map((node) => {
          const Icon = node.icon;
          const rad = (node.angleDeg * Math.PI) / 180;
          // Radius dalam persen agar selalu presisi di HP maupun laptop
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
              className={`group absolute z-20 flex w-[84px] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 rounded-2xl border border-line bg-surface/95 px-2 py-2.5 text-center shadow-md backdrop-blur transition-all duration-200 hover:scale-105 hover:bg-raised sm:w-[100px] sm:py-3 ${node.ring}`}
            >
              <span className="grid h-8 w-8 place-items-center rounded-xl border border-line bg-raised transition group-hover:scale-105 sm:h-9 sm:w-9">
                <Icon className={`h-4 w-4 ${node.color}`} />
              </span>
              <span className="text-[10px] font-semibold leading-tight text-ink sm:text-[11px]">
                {node.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Saran Cepat — Estetik & Melengkapi */}
      <div className="mt-4 flex max-w-2xl flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted">
          <Search className="h-3 w-3" /> Saran cepat:
        </span>
        {SUGGESTION_CHIPS.map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={() => onSelectPresetPrompt(chip.prompt, chip.ratio)}
            className="rounded-full border border-line bg-raised/80 px-3 py-1 text-[11px] font-medium text-ink transition hover:border-accent hover:bg-raised"
          >
            {chip.label}
          </button>
        ))}
      </div>
    </section>
  );
}