'use client';

import React from 'react';
import {
  Sparkles,
  Film,
  Image as ImageIcon,
  Layers,
  Wand2,
  Palette,
  ArrowRight,
  Search,
} from 'lucide-react';

export interface StudioDiscoveryHubProps {
  onSelectMode: (mode: 'photo' | 'video') => void;
  onSelectPresetPrompt: (prompt: string, ratio?: string) => void;
}

const QUICK_ACTIONS = [
  { id: 'photo-remix', label: 'Remix Foto', icon: ImageIcon, mode: 'photo' as const, color: 'text-amber-500' },
  { id: 'video-maker', label: 'Buat Video', icon: Film, mode: 'video' as const, color: 'text-emerald-500' },
  { id: 'moods', label: 'Momen 1-Klik', icon: Sparkles, mode: 'photo' as const, color: 'text-sky-500' },
  { id: 'art-style', label: 'Gaya Art', icon: Palette, mode: 'photo' as const, color: 'text-pink-500' },
  { id: 'collage', label: 'Kolase', icon: Layers, mode: 'photo' as const, color: 'text-violet-500' },
  { id: 'cinematic', label: 'Sinematik', icon: Wand2, mode: 'video' as const, color: 'text-orange-500' },
];

const SUGGESTION_CHIPS = [
  { label: 'Golden Hour', prompt: '/goldenhour cahaya sore keemasan hangat sinematik', ratio: '3:4' },
  { label: 'Foto Produk UMKM', prompt: '/productphoto pencahayaan studio bersih tajam komersial', ratio: '1:1' },
  { label: 'Restorasi Lama', prompt: '/restorephoto perjelas wajah, hapus goresan, warna alami', ratio: '3:4' },
  { label: 'Gaya Sketsa Art', prompt: '/sketch ubah latar menjadi sketsa pensil artistik elegan', ratio: '4:5' },
  { label: 'Cat Air (Watercolor)', prompt: '/watercolor efek lukisan cat air lembut artistik', ratio: '4:5' },
  { label: 'Reels / TikTok', prompt: '/cinematicphoto kontras tajam siap video vertikal', ratio: '9:16' },
];

const REMIX_CARDS = [
  {
    id: 'sunset',
    title: 'Tropical Sunset',
    subtitle: 'Latar pantai senja hangat',
    prompt: '/goldenhour /cinematicphoto latar belakang senja hangat keemasan alami',
    beforeBg: 'from-slate-500 to-slate-700',
    afterBg: 'from-amber-400 via-orange-500 to-rose-600',
    ratio: '9:16',
  },
  {
    id: 'umkm',
    title: 'Studio Produk',
    subtitle: 'Tampil mewah siap jualan',
    prompt: '/productphoto studio bersih, bayangan lembut profesional, tajam',
    beforeBg: 'from-zinc-400 to-zinc-600',
    afterBg: 'from-emerald-400 via-teal-500 to-cyan-600',
    ratio: '1:1',
  },
  {
    id: 'watercolor',
    title: 'Watercolor Art',
    subtitle: 'Sentuhan lukisan cat air',
    prompt: '/watercolor ubah gaya visual menjadi lukisan cat air artistik',
    beforeBg: 'from-stone-500 to-stone-700',
    afterBg: 'from-pink-400 via-purple-500 to-indigo-600',
    ratio: '3:4',
  },
  {
    id: 'sketch',
    title: 'Sketch Classic',
    subtitle: 'Sketsa pensil modern',
    prompt: '/sketch ubah latar dan garis menjadi sketsa pensil artistik bersih',
    beforeBg: 'from-neutral-600 to-neutral-800',
    afterBg: 'from-zinc-200 via-zinc-400 to-zinc-600',
    ratio: '4:5',
  },
];

export default function StudioDiscoveryHub({
  onSelectMode,
  onSelectPresetPrompt,
}: StudioDiscoveryHubProps) {
  return (
    <section className="space-y-6 rounded-2xl border border-line bg-surface p-4 sm:p-6">
      {/* 1. Header & Prompt Pencarian ala "Help me create" */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-ink">
              Mau buat momen apa hari ini?
            </h2>
            <p className="text-xs text-muted">
              Pilih gaya instan di bawah atau langsung masuk ke editor Foto &amp; Video.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectMode('photo')}
            className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-ink transition hover:opacity-90"
          >
            Mulai Edit <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Chip Saran Instan */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted">
            <Search className="h-3 w-3" /> Saran cepat:
          </span>
          {SUGGESTION_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => onSelectPresetPrompt(chip.prompt, chip.ratio)}
              className="rounded-full border border-line bg-raised px-3 py-1 text-[11px] font-medium text-ink transition hover:border-accent"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Quick Actions 6 Tombol (Gabungan Video 1 & 2) */}
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
        {QUICK_ACTIONS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectMode(item.mode)}
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-line bg-raised/70 p-3 text-center transition hover:border-accent hover:bg-raised"
            >
              <span className="grid h-9 w-9 place-items-center rounded-xl border border-line bg-surface shadow-sm">
                <Icon className={`h-4 w-4 ${item.color}`} />
              </span>
              <span className="text-[11px] font-semibold text-ink">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* 3. Rak Kartu "Remix" Before / After Split */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-ink">Remix Foto &amp; Video</h3>
          <button
            type="button"
            onClick={() => onSelectMode('photo')}
            className="text-xs font-medium text-muted transition hover:text-ink"
          >
            Lihat semua
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {REMIX_CARDS.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelectPresetPrompt(card.prompt, card.ratio)}
              className="group relative overflow-hidden rounded-2xl border border-line bg-raised text-left transition hover:border-accent hover:shadow-md"
            >
              {/* Visual Split Before / After */}
              <div className="relative h-28 w-full overflow-hidden">
                <div className={`absolute inset-0 bg-gradient-to-br ${card.beforeBg}`} />
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${card.afterBg}`}
                  style={{ clipPath: 'polygon(48% 0, 100% 0, 100% 100%, 34% 100%)' }}
                />
                <span className="absolute left-2 top-2 rounded-full bg-black/50 px-2 py-0.5 text-[9px] font-medium text-white backdrop-blur">
                  Asli
                </span>
                <span className="absolute right-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[9px] font-semibold text-zinc-900 shadow">
                  AI
                </span>
              </div>

              <div className="p-2.5">
                <div className="truncate text-xs font-bold text-ink">{card.title}</div>
                <div className="truncate text-[10px] text-muted">{card.subtitle}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}