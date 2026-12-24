'use client';

import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Upload,
  Download,
  Sparkles,
  Grid2X2,
  SlidersHorizontal,
  Palette,
  Wand2,
  Plus,
  RotateCcw,
} from 'lucide-react';

export interface StudioRoomWorkspaceProps {
  roomId: string;
  initialPrompt?: string;
  initialRatio?: string;
  onBack: () => void;
  onRunInMainEditor?: (prompt: string, ratio: string) => void;
}

const REMIX_FILTERS = ['Semua', 'New', 'Reimagine', 'Art Styles', 'Celebrations', 'Filters'];

const REMIX_TEMPLATES = [
  {
    id: 'villa',
    cat: 'Reimagine',
    title: 'Mediterranean Villa',
    prompt: '/photorealistic ubah latar menjadi villa mediterania mewah terang alami',
    ratio: '3:4',
    bgA: 'from-slate-500 to-slate-700',
    bgB: 'from-amber-200 via-orange-200 to-stone-300',
  },
  {
    id: 'sunset',
    cat: 'Reimagine',
    title: 'Tropical Sunset',
    prompt: '/goldenhour /cinematicphoto latar pantai senja hangat keemasan alami',
    ratio: '3:4',
    bgA: 'from-zinc-500 to-zinc-700',
    bgB: 'from-amber-400 via-orange-500 to-rose-500',
  },
  {
    id: 'mural',
    cat: 'Art Styles',
    title: 'Urban Mural',
    prompt: '/sketch ubah menjadi ilustrasi mural kota penuh warna artistik',
    ratio: '4:5',
    bgA: 'from-stone-600 to-stone-800',
    bgB: 'from-emerald-400 via-cyan-500 to-fuchsia-500',
  },
  {
    id: 'paper-collage',
    cat: 'Celebrations',
    title: 'Paper Collage',
    prompt: '/productphoto gaya kolase kertas estetik mixed-media bersih',
    ratio: '4:5',
    bgA: 'from-neutral-500 to-neutral-700',
    bgB: 'from-rose-200 via-amber-100 to-sky-200',
  },
  {
    id: 'bakery',
    cat: 'Filters',
    title: 'Pastel Bakery',
    prompt: '/pastel nuansa pastel lembut hangat sinematik ala kafe',
    ratio: '3:4',
    bgA: 'from-zinc-400 to-zinc-600',
    bgB: 'from-pink-200 via-rose-100 to-amber-100',
  },
  {
    id: 'bento',
    cat: 'New',
    title: 'Tiny Figure 3D',
    prompt: '/3drender ubah subjek menjadi figurin mini 3D menggemaskan detail tinggi',
    ratio: '1:1',
    bgA: 'from-slate-600 to-slate-800',
    bgB: 'from-orange-300 via-amber-200 to-yellow-100',
  },
];

const ART_STYLES = [
  {
    id: 'sketch',
    title: 'Sketch',
    desc: 'Ubah latar menjadi sketsa pensil artistik',
    prompt: '/sketch turn background into clean artistic pencil sketch',
    cssFilter: 'grayscale(100%) contrast(150%) brightness(108%)',
    accent: 'from-zinc-300 to-zinc-700',
  },
  {
    id: 'watercolor',
    title: 'Watercolor',
    desc: 'Latar gaya lukisan cat air lembut',
    prompt: '/watercolor soft watercolor painting style background',
    cssFilter: 'saturate(135%) contrast(95%) brightness(106%)',
    accent: 'from-pink-300 via-amber-200 to-sky-300',
  },
  {
    id: 'rgb',
    title: 'RGB',
    desc: 'Cyberpunk retro neon',
    prompt: '/cyberpunk rgb neon cyberpunk retro lighting',
    cssFilter: 'contrast(130%) saturate(180%) hue-rotate(15deg)',
    accent: 'from-fuchsia-500 via-purple-600 to-cyan-400',
  },
  {
    id: 'blinds',
    title: 'Blinds',
    desc: 'Segmen bayangan vertikal dramatis',
    prompt: '/cinematicphoto dramatic vertical venetian blinds shadow lighting',
    cssFilter: 'contrast(125%) brightness(92%) sepia(15%)',
    accent: 'from-amber-700 via-stone-700 to-zinc-900',
  },
  {
    id: 'foggy',
    title: 'Foggy window',
    desc: 'Efek embun kabur melankolis',
    prompt: '/moody hazy foggy glass window bokeh blur',
    cssFilter: 'blur(0.6px) brightness(104%) saturate(80%) contrast(92%)',
    accent: 'from-sky-300 via-blue-400 to-slate-600',
  },
  {
    id: 'tech',
    title: 'Tech',
    desc: 'Nuansa futuristik modern',
    prompt: '/futuristic high-tech red and dark cyan split lighting',
    cssFilter: 'contrast(140%) saturate(150%) hue-rotate(-10deg)',
    accent: 'from-red-500 via-rose-700 to-slate-900',
  },
];

const MOOD_PRESETS = [
  { id: 'airy', label: 'Airy Minimalist', filter: 'brightness(112%) contrast(94%) saturate(90%)', prompt: '/minimalist cerah bersih airy minimalis' },
  { id: 'golden', label: 'Golden Hour', filter: 'sepia(24%) saturate(135%) brightness(105%)', prompt: '/goldenhour cahaya sore keemasan hangat' },
  { id: 'night', label: 'Night Lights', filter: 'contrast(122%) brightness(90%) saturate(125%)', prompt: '/nightphoto kontras malam neon tajam' },
  { id: 'film', label: 'Warm Film', filter: 'sepia(18%) contrast(108%) brightness(102%)', prompt: '/analog warna film analog hangat natural' },
  { id: 'bw', label: 'Classic Mono', filter: 'grayscale(100%) contrast(120%)', prompt: '/blackandwhite hitam putih klasik tajam' },
];

type CollageLayout = '2-col' | '2-row' | '3-split' | '4-grid';

export default function StudioRoomWorkspace({
  roomId,
  onBack,
  onRunInMainEditor,
}: StudioRoomWorkspaceProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  // State khusus Remix Foto
  const [remixFilter, setRemixFilter] = useState<string>('Semua');

  // State khusus Gaya Art
  const [selectedArtId, setSelectedArtId] = useState<string>('sketch');

  // State khusus Momen 1-Klik
  const [selectedMoodId, setSelectedMoodId] = useState<string>('airy');

  // State khusus Kolase
  const [collageLayout, setCollageLayout] = useState<CollageLayout>('4-grid');
  const [collageBorder, setCollageBorder] = useState<number>(8);
  const [collageSlots, setCollageSlots] = useState<(string | null)[]>([null, null, null, null]);
  const slotInputRef = useRef<HTMLInputElement | null>(null);
  const activeSlotRef = useRef<number>(0);

  const handleUploadSingle = (files: FileList | null) => {
    const f = files?.[0];
    if (!f || !f.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhotoUrl(reader.result);
    };
    reader.readAsDataURL(f);
  };

  const handleSlotUpload = (files: FileList | null) => {
    const f = files?.[0];
    if (!f || !f.type.startsWith('image/')) return;
    const idx = activeSlotRef.current;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCollageSlots((prev) => {
          const next = [...prev];
          next[idx] = reader.result as string;
          return next;
        });
      }
    };
    reader.readAsDataURL(f);
  };

  // ============================================================================
  // RUANG 1: REMIX FOTO (Meniru video_2.mp4 - "Remix your photos")
  // ============================================================================
  if (roomId === 'remix-foto') {
    const list =
      remixFilter === 'Semua'
        ? REMIX_TEMPLATES
        : REMIX_TEMPLATES.filter((t) => t.cat === remixFilter);

    return (
      <section className="space-y-4 rounded-3xl border border-line bg-surface p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="grid h-9 w-9 place-items-center rounded-full border border-line bg-raised text-ink transition hover:border-accent"
              aria-label="Kembali"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <h2 className="text-base font-bold text-ink">Remix Foto</h2>
              <p className="text-xs text-muted">Pilih template visual untuk mengubah foto Anda.</p>
            </div>
          </div>
          <span className="rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-semibold text-amber-600">
            Template Remix
          </span>
        </div>

        {/* Bar Filter Kategori Horizontal */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {REMIX_FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setRemixFilter(f)}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                remixFilter === f
                  ? 'border-accent bg-accent text-accent-ink'
                  : 'border-line bg-raised text-ink hover:border-accent'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Grid Kartu Before / After Split */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {list.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onRunInMainEditor?.(tpl.prompt, tpl.ratio)}
              className="group overflow-hidden rounded-2xl border border-line bg-raised text-left transition hover:border-accent hover:shadow-md"
            >
              <div className="relative h-36 w-full overflow-hidden">
                <div className={`absolute inset-0 bg-gradient-to-br ${tpl.bgA}`} />
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${tpl.bgB}`}
                  style={{ clipPath: 'polygon(52% 0, 100% 0, 100% 100%, 34% 100%)' }}
                />
                <span className="absolute left-2 top-2 rounded-full bg-black/50 px-2 py-0.5 text-[9px] font-medium text-white backdrop-blur">
                  Asli
                </span>
                <span className="absolute right-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[9px] font-bold text-zinc-900 shadow">
                  AI
                </span>
              </div>
              <div className="p-3">
                <div className="text-xs font-bold text-ink">{tpl.title}</div>
                <div className="mt-0.5 line-clamp-1 text-[10px] text-muted">{tpl.cat}</div>
              </div>
            </button>
          ))}
        </div>
      </section>
    );
  }

  // ============================================================================
  // RUANG 2: GAYA ART (Meniru video_1.mp4 - Layar "Art" Gelap Elegan)
  // ============================================================================
  if (roomId === 'gaya-art') {
    const activeArt = ART_STYLES.find((a) => a.id === selectedArtId) || ART_STYLES[0];

    return (
      <section className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-950 p-4 text-white shadow-xl sm:p-6">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            handleUploadSingle(e.target.files);
            e.target.value = '';
          }}
        />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <h2 className="text-base font-bold">Art</h2>
              <p className="text-xs text-zinc-400">Sentuhan artistik instan ala studio kreatif</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
          >
            <Upload className="h-3.5 w-3.5" />
            {photoUrl ? 'Ganti Foto' : 'Pilih Foto'}
          </button>
        </div>

        {/* Preview Foto jika sudah dipilih */}
        {photoUrl && (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-zinc-900 p-4">
            <img
              src={photoUrl}
              alt="Preview Art"
              style={{ filter: activeArt.cssFilter }}
              className="max-h-72 rounded-xl object-contain transition-all duration-300"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onRunInMainEditor?.(activeArt.prompt, '4:5')}
                className="inline-flex items-center gap-1.5 rounded-full bg-pink-500 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-pink-400"
              >
                <Wand2 className="h-3.5 w-3.5" /> Terapkan {activeArt.title} (AI)
              </button>
            </div>
          </div>
        )}

        {/* Grid Kartu Art persis seperti video_1.mp4 */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ART_STYLES.map((art) => {
            const active = art.id === selectedArtId;
            return (
              <button
                key={art.id}
                type="button"
                onClick={() => setSelectedArtId(art.id)}
                className={`group overflow-hidden rounded-2xl border text-left transition ${
                  active
                    ? 'border-pink-400 bg-zinc-900 ring-1 ring-pink-400/50'
                    : 'border-white/10 bg-zinc-900/70 hover:border-white/30'
                }`}
              >
                <div className={`relative h-32 w-full bg-gradient-to-br ${art.accent}`}>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Palette className="h-8 w-8 text-white/80 transition group-hover:scale-110" />
                  </div>
                </div>
                <div className="p-3.5">
                  <div className="text-sm font-bold text-white">{art.title}</div>
                  <div className="mt-0.5 text-xs text-zinc-400">{art.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  // ============================================================================
  // RUANG 3: KOLASE (Meniru video_2.mp4 - "Collages" Grid Interaktif)
  // ============================================================================
  if (roomId === 'kolase') {
    const slotCount = collageLayout === '4-grid' ? 4 : collageLayout === '3-split' ? 3 : 2;
    const gridClass =
      collageLayout === '2-col'
        ? 'grid-cols-2 grid-rows-1'
        : collageLayout === '2-row'
        ? 'grid-cols-1 grid-rows-2'
        : collageLayout === '3-split'
        ? 'grid-cols-2 grid-rows-2'
        : 'grid-cols-2 grid-rows-2';

    return (
      <section className="space-y-4 rounded-3xl border border-zinc-800 bg-zinc-950 p-4 text-white shadow-xl sm:p-6">
        <input
          ref={slotInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            handleSlotUpload(e.target.files);
            e.target.value = '';
          }}
        />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <h2 className="text-base font-bold">Kolase</h2>
              <p className="text-xs text-zinc-400">Ketuk setiap kotak (+) untuk memasukkan foto</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCollageSlots([null, null, null, null])}
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>

        {/* Kanvas Kolase */}
        <div className="mx-auto max-w-md rounded-2xl bg-white p-2 shadow-2xl">
          <div
            style={{ gap: `${collageBorder}px` }}
            className={`grid h-80 w-full ${gridClass}`}
          >
            {Array.from({ length: slotCount }).map((_, idx) => {
              const spanClass =
                collageLayout === '3-split' && idx === 0 ? 'row-span-2' : '';
              const img = collageSlots[idx];
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    activeSlotRef.current = idx;
                    slotInputRef.current?.click();
                  }}
                  className={`relative flex items-center justify-center overflow-hidden rounded-lg bg-zinc-200 text-zinc-600 transition hover:bg-zinc-300 ${spanClass}`}
                >
                  {img ? (
                    <img src={img} alt={`Slot ${idx + 1}`} className="h-full w-full object-cover" />
                  ) : (
                    <Plus className="h-6 w-6" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Toolbar Bawah: Templates & Borders persis video_2.mp4 */}
        <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-white/10 bg-zinc-900 p-3">
          <div className="flex items-center gap-1.5">
            <Grid2X2 className="h-4 w-4 text-zinc-400" />
            {(
              [
                ['2-col', '2 Kolom'],
                ['2-row', '2 Baris'],
                ['3-split', '3 Split'],
                ['4-grid', '4 Grid'],
              ] as [CollageLayout, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCollageLayout(id)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                  collageLayout === id
                    ? 'bg-violet-500 text-white'
                    : 'bg-white/10 text-zinc-300 hover:bg-white/20'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 border-l border-white/10 pl-3">
            <SlidersHorizontal className="h-4 w-4 text-zinc-400" />
            <span className="text-[11px] text-zinc-300">Border</span>
            <input
              type="range"
              min={0}
              max={20}
              value={collageBorder}
              onChange={(e) => setCollageBorder(Number(e.target.value))}
              className="w-24 accent-violet-500"
            />
          </div>
        </div>
      </section>
    );
  }

  // ============================================================================
  // RUANG 4: MOMEN 1-KLIK (Meniru video_2.mp4 - "Moods")
  // ============================================================================
  const activeMood = MOOD_PRESETS.find((m) => m.id === selectedMoodId) || MOOD_PRESETS[0];

  return (
    <section className="space-y-4 rounded-3xl border border-line bg-surface p-4 shadow-sm sm:p-6">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleUploadSingle(e.target.files);
          e.target.value = '';
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="grid h-9 w-9 place-items-center rounded-full border border-line bg-raised text-ink transition hover:border-accent"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h2 className="text-base font-bold text-ink">Momen 1-Klik</h2>
            <p className="text-xs text-muted">Pilih foto dan ubah suasananya dalam 1 klik.</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-ink transition hover:opacity-90"
        >
          <Upload className="h-3.5 w-3.5" />
          {photoUrl ? 'Ganti Foto' : 'Unggah Foto'}
        </button>
      </div>

      {/* Kanvas Preview Mood */}
      <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-raised p-4">
        {photoUrl ? (
          <img
            src={photoUrl}
            alt="Preview Mood"
            style={{ filter: activeMood.filter }}
            className="max-h-80 rounded-xl object-contain shadow-md transition-all duration-300"
          />
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex flex-col items-center gap-2 text-muted transition hover:text-ink"
          >
            <Sparkles className="h-8 w-8 text-sky-500" />
            <span className="text-xs font-medium">Klik untuk mengunggah foto momen Anda</span>
          </button>
        )}
      </div>

      {/* Bar Pilihan Mood 1-Klik */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {MOOD_PRESETS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedMoodId(m.id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedMoodId === m.id
                  ? 'border-sky-500 bg-sky-500 text-white shadow-sm'
                  : 'border-line bg-raised text-ink hover:border-sky-400'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {photoUrl && (
          <button
            type="button"
            onClick={() => onRunInMainEditor?.(activeMood.prompt, '3:4')}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-raised px-4 py-1.5 text-xs font-semibold text-ink transition hover:border-accent"
          >
            <Download className="h-3.5 w-3.5" /> Proses AI / Unduh HD
          </button>
        )}
      </div>
    </section>
  );
}