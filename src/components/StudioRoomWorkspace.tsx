'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Search,
  Sparkles,
  Image as ImageIcon,
  Video,
  Palette,
  SunMedium,
  Wand2,
  X,
} from 'lucide-react';
import type { DiscoveryTemplate, StudioRouteMode } from './StudioDiscoveryHub';

export type TemplateFilterKey =
  | 'all'
  | 'image'
  | 'video'
  | 'reimagine'
  | 'art-styles'
  | 'moods'
  | 'celebrations';

export interface RoomTemplateItem {
  id: string;
  title: string;
  description: string;
  filterTags: TemplateFilterKey[];
  targetMode: StudioRouteMode;
  prompt: string;
  badge?: string;
  gradientFrom: string;
  gradientTo: string;
  accentLabel: string;
}

export interface StudioRoomWorkspaceProps {
  mode: StudioRouteMode;
  initialTemplate?: DiscoveryTemplate | null;
  onBack: () => void;
  onSelectTemplate: (template: RoomTemplateItem) => void;
  onOpenBlankEditor?: (mode: StudioRouteMode) => void;
}

const FILTER_PILLS: Array<{ key: TemplateFilterKey; label: string }> = [
  { key: 'all', label: 'Semua' },
  { key: 'image', label: 'Image' },
  { key: 'video', label: 'Video' },
  { key: 'reimagine', label: 'Reimagine' },
  { key: 'art-styles', label: 'Art Styles' },
  { key: 'moods', label: 'Moods' },
  { key: 'celebrations', label: 'Celebrations' },
];

const ROOM_META: Record<
  StudioRouteMode,
  { title: string; subtitle: string; defaultFilter: TemplateFilterKey }
> = {
  'photo-remix': { title: 'Remix Foto', subtitle: 'Pilih gaya untuk mengisi prompt editor', defaultFilter: 'image' },
  'video-remix': { title: 'Remix Video', subtitle: 'Ubah suasana & pencahayaan klip', defaultFilter: 'video' },
  'video-maker': { title: 'Video Maker', subtitle: 'Rangkai foto & video jadi cerita', defaultFilter: 'video' },
  'video-editor': { title: 'Video Editor', subtitle: 'Timeline gelap fokus preview', defaultFilter: 'video' },
  collage: { title: 'Kolase (1–6 Foto)', subtitle: 'Susun grid & mixed-media', defaultFilter: 'image' },
  clip: { title: 'Momen 1-Klik', subtitle: 'Montage otomatis 3–20 foto', defaultFilter: 'video' },
  magic: { title: 'Magic Background', subtitle: 'Ganti latar belakang 1-klik', defaultFilter: 'reimagine' },
  art: { title: 'Gaya Art', subtitle: 'Sketch, Watercolor, RGB, Blinds, Tech', defaultFilter: 'art-styles' },
  moods: { title: 'Moods', subtitle: 'Color grading siap pakai', defaultFilter: 'moods' },
  cinematic: { title: 'Cinematic', subtitle: 'Warna film layar lebar', defaultFilter: 'video' },
  animation: { title: 'Animation', subtitle: 'Gaya ilustrasi & gerak lembut', defaultFilter: 'reimagine' },
};

const ROOM_TEMPLATES: RoomTemplateItem[] = [
  {
    id: 'tpl-urban-mural',
    title: 'Colorful Urban Mural',
    description: 'Mural dinding bata penuh warna.',
    filterTags: ['image', 'reimagine'],
    targetMode: 'photo-remix',
    prompt: 'Turn into a colorful urban street mural painted on weathered brick wall, bold spray paint strokes, photorealistic texture',
    badge: 'Populer',
    gradientFrom: '#f59e0b',
    gradientTo: '#e11d48',
    accentLabel: 'Reimagine',
  },
  {
    id: 'tpl-mixed-collage',
    title: 'Mixed-Media Collage',
    description: 'Kolase kertas majalah & selotip.',
    filterTags: ['image', 'reimagine'],
    targetMode: 'collage',
    prompt: 'Create a mixed-media paper collage with torn vintage magazine cutouts, masking tape accents, subtle paper shadow depth',
    badge: 'New',
    gradientFrom: '#ec4899',
    gradientTo: '#6366f1',
    accentLabel: 'Collage',
  },
  {
    id: 'tpl-bento-figure',
    title: 'Tiny Figure in Bento',
    description: 'Miniatur unik di dalam kotak bento.',
    filterTags: ['image', 'reimagine'],
    targetMode: 'photo-remix',
    prompt: 'Turn subject into a cute tiny miniature figure nestled inside an aesthetic Japanese bento box, macro lens, soft tilt-shift blur',
    badge: 'Viral',
    gradientFrom: '#10b981',
    gradientTo: '#0284c7',
    accentLabel: 'Miniature',
  },
  {
    id: 'tpl-fashion-shoot',
    title: 'Fashion Studio Shoot',
    description: 'Potret editorial lampu studio lembut.',
    filterTags: ['image', 'reimagine'],
    targetMode: 'photo-remix',
    prompt: 'Editorial fashion studio photoshoot, soft diffused key lighting, minimalist neutral backdrop, magazine color grade',
    gradientFrom: '#d946ef',
    gradientTo: '#7c3aed',
    accentLabel: 'Portrait',
  },
  {
    id: 'tpl-art-sketch',
    title: 'Sketch',
    description: 'Goresan pensil klasik bertekstur.',
    filterTags: ['image', 'art-styles'],
    targetMode: 'art',
    prompt: 'Fine graphite pencil sketch on warm textured cotton paper, expressive cross-hatching, clean contour lines',
    gradientFrom: '#64748b',
    gradientTo: '#1e293b',
    accentLabel: 'Pencil',
  },
  {
    id: 'tpl-art-watercolor',
    title: 'Watercolor',
    description: 'Sapuan cat air gradasi organik.',
    filterTags: ['image', 'art-styles'],
    targetMode: 'art',
    prompt: 'Soft watercolor painting with translucent pigment bleeds, wet-on-wet organic edges, cold-press paper texture',
    gradientFrom: '#38bdf8',
    gradientTo: '#818cf8',
    accentLabel: 'Painterly',
  },
  {
    id: 'tpl-art-rgb',
    title: 'RGB Split',
    description: 'Efek chromatic modern ala poster.',
    filterTags: ['image', 'art-styles'],
    targetMode: 'art',
    prompt: 'Stylish RGB chromatic aberration split effect, high contrast clean subject, modern poster aesthetic',
    gradientFrom: '#f43f5e',
    gradientTo: '#2563eb',
    accentLabel: 'Glitch',
  },
  {
    id: 'tpl-art-blinds',
    title: 'Blinds',
    description: 'Bayangan tirai jendela sore.',
    filterTags: ['image', 'art-styles', 'moods'],
    targetMode: 'art',
    prompt: 'Dramatic afternoon window blinds light and shadow stripes falling across the subject, warm golden tones',
    gradientFrom: '#b45309',
    gradientTo: '#1c1917',
    accentLabel: 'Shadow',
  },
  {
    id: 'tpl-art-foggy',
    title: 'Foggy Window',
    description: 'Kaca berembun lembut & puitis.',
    filterTags: ['image', 'art-styles', 'moods'],
    targetMode: 'art',
    prompt: 'Seen through a softly fogged glass window with delicate rain droplets and subtle warm glow',
    gradientFrom: '#94a3b8',
    gradientTo: '#334155',
    accentLabel: 'Dreamy',
  },
  {
    id: 'tpl-art-tech',
    title: 'Tech',
    description: 'Blueprint futuristik modern.',
    filterTags: ['image', 'art-styles', 'reimagine'],
    targetMode: 'art',
    prompt: 'Futuristic tech blueprint overlay aesthetic, crisp cyan micro-grid accents, sleek metallic highlights',
    gradientFrom: '#06b6d4',
    gradientTo: '#0f172a',
    accentLabel: 'Futuristic',
  },
  {
    id: 'tpl-vid-mediterranean',
    title: 'Mediterranean Villa',
    description: 'Vila pesisir cerah & hangat.',
    filterTags: ['video', 'moods'],
    targetMode: 'video-remix',
    prompt: 'Sunlit Mediterranean villa courtyard ambiance, warm coastal highlights, crisp cinematic video grading',
    gradientFrom: '#0ea5e9',
    gradientTo: '#1d4ed8',
    accentLabel: 'Cinematic',
  },
  {
    id: 'tpl-vid-tropical',
    title: 'Tropical Sunset',
    description: 'Gradasi senja tropis film analog.',
    filterTags: ['video', 'moods', 'celebrations'],
    targetMode: 'video-remix',
    prompt: 'Tropical sunset sky tones, gentle amber and rose halation, warm nostalgic film color grading',
    gradientFrom: '#fb923c',
    gradientTo: '#be185d',
    accentLabel: 'Warm',
  },
];

function getFilterIcon(filter: TemplateFilterKey) {
  switch (filter) {
    case 'image': return <ImageIcon className="h-3 w-3" />;
    case 'video': return <Video className="h-3 w-3" />;
    case 'art-styles': return <Palette className="h-3 w-3" />;
    case 'moods': return <SunMedium className="h-3 w-3" />;
    case 'reimagine': return <Wand2 className="h-3 w-3" />;
    default: return <Sparkles className="h-3 w-3" />;
  }
}

export default function StudioRoomWorkspace({
  mode,
  initialTemplate,
  onBack,
  onSelectTemplate,
  onOpenBlankEditor,
}: StudioRoomWorkspaceProps) {
  const meta = ROOM_META[mode] ?? ROOM_META['photo-remix'];
  const [activeFilter, setActiveFilter] = useState<TemplateFilterKey>(meta.defaultFilter);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ROOM_TEMPLATES.filter((item) => {
      const matchFilter = activeFilter === 'all' || item.filterTags.includes(activeFilter);
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.accentLabel.toLowerCase().includes(q);
      return matchFilter && matchSearch;
    });
  }, [activeFilter, searchQuery]);

  return (
    <div className="w-full rounded-2xl border border-line bg-surface p-4 text-ink shadow-sm">
      {/* Header 1 Baris Ringkas + Search */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-raised text-ink transition hover:border-accent"
            aria-label="Kembali"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-sm font-bold leading-tight text-ink">{meta.title}</h1>
            <p className="text-[11px] text-muted">{meta.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-end gap-2 sm:flex-none">
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari template..."
              className="w-full rounded-full border border-line bg-raised py-1.5 pl-8 pr-7 text-xs text-ink placeholder:text-muted focus:border-accent focus:outline-none"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                aria-label="Hapus pencarian"
              >
                <X className="h-3 w-3" />
              </button>
            ) : null}
          </div>

          {onOpenBlankEditor ? (
            <button
              type="button"
              onClick={() => onOpenBlankEditor(mode)}
              className="shrink-0 rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-ink transition hover:opacity-90"
            >
              Mulai Kosong
            </button>
          ) : null}
        </div>
      </header>

      {/* Highlight jika ada template terpilih dari hub */}
      {initialTemplate ? (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs">
          <span className="truncate font-medium text-ink">
            Template: <strong>{initialTemplate.title}</strong>
          </span>
          <button
            type="button"
            onClick={() =>
              onSelectTemplate({
                id: initialTemplate.id,
                title: initialTemplate.title,
                description: initialTemplate.subtitle,
                filterTags: ['all'],
                targetMode: mode,
                prompt: initialTemplate.prompt,
                badge: initialTemplate.badge,
                gradientFrom: initialTemplate.gradientFrom,
                gradientTo: initialTemplate.gradientTo,
                accentLabel: initialTemplate.accentLabel,
              })
            }
            className="shrink-0 rounded-full bg-accent px-3 py-1 text-[11px] font-semibold text-accent-ink"
          >
            Pakai
          </button>
        </div>
      ) : null}

      {/* Filter Pil Kompak */}
      <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {FILTER_PILLS.map((pill) => {
          const isActive = activeFilter === pill.key;
          return (
            <button
              key={pill.key}
              type="button"
              onClick={() => setActiveFilter(pill.key)}
              className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                isActive
                  ? 'border-accent bg-accent text-accent-ink'
                  : 'border-line bg-raised text-muted hover:text-ink'
              }`}
            >
              {getFilterIcon(pill.key)}
              {pill.label}
            </button>
          );
        })}
      </div>

      {/* Grid Padat & Rapi (Tidak Memakan Ruang) */}
      {filteredTemplates.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-line py-8 text-center text-xs text-muted">
          Tidak ada template cocok.{' '}
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setActiveFilter('all');
            }}
            className="font-semibold text-ink underline"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTemplates.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTemplate(item)}
              className="group flex items-center gap-3 overflow-hidden rounded-xl border border-line bg-raised/60 p-2 text-left transition hover:border-accent hover:bg-raised"
            >
              {/* Thumbnail Kompak */}
              <div
                className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg"
                style={{
                  background: `linear-gradient(135deg, ${item.gradientFrom}, ${item.gradientTo})`,
                }}
              >
                <div className="absolute inset-y-0 left-0 w-1/2 bg-black/20" />
                <div className="absolute inset-y-0 left-1/2 w-px bg-white/70" />
                <span className="absolute bottom-1 right-1 rounded bg-black/55 px-1 py-0.5 text-[8px] font-semibold text-white">
                  {item.accentLabel}
                </span>
              </div>

              {/* Teks Ringkas */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h3 className="truncate text-xs font-bold text-ink group-hover:text-accent">
                    {item.title}
                  </h3>
                  {item.badge ? (
                    <span className="shrink-0 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-semibold text-amber-600">
                      {item.badge}
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted">
                  {item.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}