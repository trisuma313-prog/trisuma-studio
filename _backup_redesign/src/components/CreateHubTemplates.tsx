'use client';

import React, { useState } from 'react';
import { Sparkles, Wand2, Film, Palette, SlidersHorizontal, LayoutGrid } from 'lucide-react';

export type TemplateCategory = 'All' | 'Moods' | 'Art Styles' | 'Filters' | 'Video';

export interface StudioTemplate {
  id: string;
  title: string;
  category: Exclude<TemplateCategory, 'All'>;
  subtitle: string;
  prompt: string;
  accent: string;
  previewFilter: string;
  overlayTint?: string;
}

const TEMPLATES: StudioTemplate[] = [
  {
    id: 'tropical-sunset',
    title: 'Tropical sunset',
    category: 'Moods',
    subtitle: 'Golden hour hangat & eksotis',
    prompt: 'ubah suasana pencahayaan menjadi tropical sunset golden hour hangat dengan langit keemasan dan bayangan lembut realistis',
    accent: 'from-amber-500/80 via-orange-500/70 to-rose-600/80',
    previewFilter: 'sepia(0.35) saturate(1.65) hue-rotate(-14deg) brightness(1.06) contrast(1.08)',
    overlayTint: 'bg-orange-500/20 mix-blend-soft-light',
  },
  {
    id: 'gritty-subway',
    title: 'Gritty subway',
    category: 'Moods',
    subtitle: 'Sinematik kontras urban',
    prompt: 'ubah tone warna menjadi sinematik urban kontras tinggi dengan pencahayaan dramatis ala film jalanan modern',
    accent: 'from-slate-700/90 via-zinc-800/80 to-emerald-900/80',
    previewFilter: 'contrast(1.45) brightness(0.84) saturate(0.55) hue-rotate(8deg)',
    overlayTint: 'bg-emerald-950/35 mix-blend-multiply',
  },
  {
    id: 'pen-sketch',
    title: 'Pen sketch',
    category: 'Art Styles',
    subtitle: 'Ilustrasi sketsa tinta',
    prompt: 'ubah foto menjadi ilustrasi sketsa pena tinta hitam putih yang detail di atas kertas bertekstur halus',
    accent: 'from-stone-500/80 via-neutral-600/80 to-zinc-800/80',
    previewFilter: 'grayscale(1) contrast(1.9) brightness(1.12)',
    overlayTint: 'bg-stone-200/15 mix-blend-overlay',
  },
  {
    id: 'chibi-sticker',
    title: 'Chibi style sticker',
    category: 'Art Styles',
    subtitle: 'Karakter lucu & garis tebal',
    prompt: 'ubah subjek menjadi stiker karakter chibi 2D imut dengan garis luar putih bersih, warna cerah, dan ekspresi menggemaskan',
    accent: 'from-pink-500/80 via-fuchsia-500/70 to-purple-600/80',
    previewFilter: 'saturate(2.05) brightness(1.12) contrast(1.15) hue-rotate(-10deg)',
    overlayTint: 'bg-pink-500/20 mix-blend-screen',
  },
  {
    id: 'airy-minimalist',
    title: 'Airy Minimalist',
    category: 'Filters',
    subtitle: 'Bersih, terang & elegan',
    prompt: 'terapkan filter airy minimalist yang bersih, terang, pastel lembut, dan cocok untuk feed komersial modern',
    accent: 'from-sky-400/70 via-cyan-400/60 to-blue-500/70',
    previewFilter: 'brightness(1.18) contrast(0.92) saturate(0.78)',
    overlayTint: 'bg-sky-200/25 mix-blend-screen',
  },
  {
    id: 'night-lights',
    title: 'Night Lights',
    category: 'Filters',
    subtitle: 'Bokeh malam & neon tajam',
    prompt: 'tingkatkan nuansa malam dengan bokeh lampu kota tajam, kontras neon seimbang, dan detail wajah tetap natural',
    accent: 'from-indigo-600/85 via-blue-700/80 to-violet-900/85',
    previewFilter: 'brightness(0.75) contrast(1.38) saturate(1.5) hue-rotate(15deg)',
    overlayTint: 'bg-indigo-600/30 mix-blend-color',
  },
  {
    id: 'stop-motion-sketch',
    title: 'Stop-motion sketch',
    category: 'Video',
    subtitle: 'Gaya animasi frame-by-frame',
    prompt: 'gaya visual stop-motion sketch artistik dengan tekstur kertas dan gerakan lembut sinematik untuk video pendek',
    accent: 'from-emerald-500/80 via-teal-600/75 to-cyan-700/80',
    previewFilter: 'sepia(0.28) contrast(1.25) saturate(0.85) hue-rotate(30deg)',
    overlayTint: 'bg-teal-600/20 mix-blend-overlay',
  },
];

const CATEGORIES: { id: TemplateCategory; label: string; icon: React.ReactNode }[] = [
  { id: 'All', label: 'Semua', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
  { id: 'Moods', label: 'Moods', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'Art Styles', label: 'Art Styles', icon: <Palette className="w-3.5 h-3.5" /> },
  { id: 'Filters', label: 'Filters', icon: <SlidersHorizontal className="w-3.5 h-3.5" /> },
  { id: 'Video', label: 'Video', icon: <Film className="w-3.5 h-3.5" /> },
];

interface CreateHubTemplatesProps {
  isLight: boolean;
  previewUrl?: string | null;
  onSelectTemplate: (template: StudioTemplate) => void;
}

export default function CreateHubTemplates({
  isLight,
  previewUrl,
  onSelectTemplate,
}: CreateHubTemplatesProps) {
  const [activeCat, setActiveCat] = useState<TemplateCategory>('All');

  const filtered =
    activeCat === 'All'
      ? TEMPLATES
      : TEMPLATES.filter((t) => t.category === activeCat);

  return (
    <div
      className={`w-full max-w-4xl mx-auto rounded-3xl border p-4 sm:p-5 space-y-4 ${
        isLight
          ? 'bg-white border-slate-200 text-slate-900'
          : 'bg-neutral-950 border-slate-800 text-white'
      }`}
    >
      {/* Header + Filter Pills */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2">
          <Wand2 className="w-4 h-4 text-blue-500" />
          <h3 className="text-sm font-bold tracking-tight">Template Cepat Before / After</h3>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {CATEGORIES.map((cat) => {
            const active = activeCat === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCat(cat.id)}
                className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : isLight
                    ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    : 'bg-neutral-900 text-slate-300 hover:bg-neutral-800'
                }`}
              >
                {cat.icon}
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Karousel Horizontal Kartu Before / After */}
      <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
        {filtered.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTemplate(item)}
            className={`group relative shrink-0 w-40 h-52 rounded-2xl overflow-hidden border text-left transition snap-start hover:-translate-y-0.5 ${
              isLight ? 'border-slate-200' : 'border-slate-800'
            }`}
          >
            {previewUrl ? (
              <>
                <img
                  src={previewUrl}
                  alt={item.title}
                  style={{ filter: item.previewFilter }}
                  className="absolute inset-0 w-full h-full object-cover transition duration-300 group-hover:scale-105"
                />
                {item.overlayTint && (
                  <div className={`absolute inset-0 pointer-events-none ${item.overlayTint}`} />
                )}
              </>
            ) : (
              <div className={`absolute inset-0 bg-gradient-to-br ${item.accent}`} />
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

            <div className="relative z-10 h-full flex flex-col justify-between p-3">
              <span className="self-start text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20 backdrop-blur text-white">
                {item.category}
              </span>
              <div>
                <div className="text-xs font-bold text-white leading-snug group-hover:underline">
                  {item.title}
                </div>
                <div className="text-[10px] text-white/80 line-clamp-2 mt-0.5">
                  {item.subtitle}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}