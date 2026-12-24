"use client";

import { useState } from "react";

type VisualMode = "figur" | "storyboard";
type ContentGoal = "creator" | "animasi" | "sinematik" | "promosi";

const GOAL_META: Record<
  ContentGoal,
  { label: string; desc: string; placeholderTitle: string; placeholderDetail: string; tags: string }
> = {
  creator: {
    label: "Konten Kreator",
    desc: "Vlog, edukasi, storytelling, atau video pendek viral.",
    placeholderTitle: "Contoh: Tips Produktif Pagi Hari",
    placeholderDetail: "Contoh: santai, inspiratif, visual estetik & dekat dengan penonton",
    tags: "#KontenKreator #VideoPendek #Storytelling #TrisumaStudio",
  },
  animasi: {
    label: "Animasi",
    desc: "Karakter 3D/2D, motion graphics, atau dunia imajinatif.",
    placeholderTitle: "Contoh: Petualangan Robot Kecil di Hutan",
    placeholderDetail: "Contoh: gaya Pixar 3D, warna cerah, gerakan karakter ekspresif",
    tags: "#AnimasiAI #3DAnimation #MotionGraphics #TrisumaStudio",
  },
  sinematik: {
    label: "Sinematik",
    desc: "Film pendek, dokumenter, alam, atau B-roll dramatis.",
    placeholderTitle: "Contoh: Senja di Puncak Gunung",
    placeholderDetail: "Contoh: golden hour, slow camera pan, atmosfer epik & emosional",
    tags: "#CinematicVideo #FilmPendek #VisualStory #TrisumaStudio",
  },
  promosi: {
    label: "Promosi / Produk",
    desc: "Showcase produk, UMKM, atau kampanye brand.",
    placeholderTitle: "Contoh: Polo Shirt Premium",
    placeholderDetail: "Contoh: bahan adem, rapi, cocok dipakai sehari-hari",
    tags: "#VideoProduk #Showcase #BrandKreatif #TrisumaStudio",
  },
};

export default function VideoAdGenerator() {
  const [goal, setGoal] = useState<ContentGoal>("creator");
  const [mode, setMode] = useState<VisualMode>("figur");
  const [subjectTitle, setSubjectTitle] = useState("");
  const [detailMood, setDetailMood] = useState("");
  const [extraNote, setExtraNote] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const meta = GOAL_META[goal];
  const safeTitle = subjectTitle.trim() || "konsep visual utama ini";
  const safeDetail = detailMood.trim() || meta.desc;
  const safeExtra = extraNote.trim() ? ` (${extraNote.trim()})` : "";

  const storyboardPrompt =
    `Buatkan 1 gambar storyboard vertikal 9:16 berdurasi 10 detik (4 panel berurutan) untuk kategori ${meta.label} dengan topik "${safeTitle}"${safeExtra}. ` +
    `Pertahankan konsistensi karakter, objek, dan suasana di semua panel. ` +
    `Panel 1 (0-2 detik): Pembuka (hook visual) yang langsung menarik perhatian dengan komposisi kuat. ` +
    `Panel 2 (2-5 detik): Close-up detail yang menonjolkan ${safeDetail}. ` +
    `Panel 3 (5-8 detik): Adegan aksi / perkembangan cerita yang dinamis dan hidup. ` +
    `Panel 4 (8-10 detik): Penutup (hero shot) dengan komposisi bersih dan pencahayaan dramatis. ` +
    `Gaya visual tajam, profesional, tanpa teks acak.`;

  const videoPromptStoryboard =
    `Hidupkan storyboard 4 panel ini menjadi video vertikal 9:16 berdurasi 10 detik yang mulus dan realistis untuk "${safeTitle}"${safeExtra} (${meta.label}). ` +
    `Pertahankan konsistensi wajah, karakter, dan detail objek di setiap transisi. ` +
    `Gerakan kamera halus (slow dolly-in, tracking shot, dan pan lembut), pencahayaan natural sinematik, serta gerakan subjek yang hidup. ` +
    `Gaya dan nuansa: ${safeDetail}. ` +
    `Voice-over bahasa Indonesia yang natural dan jelas: "${safeTitle}. ${safeDetail}${safeExtra}."`;

  const videoPromptFigur =
    `Gunakan gambar referensi ini sebagai start frame (9:16) dan animasikan menjadi video 10 detik bergaya ${meta.label} yang hidup dan sinematik untuk "${safeTitle}"${safeExtra}. ` +
    `Pertahankan identitas wajah, pakaian, bentuk karakter, dan detail asli tetap konsisten tanpa distorsi. ` +
    `Aksi: Detik 0-3 kamera slow zoom-in lembut, subjek bergerak natural dengan ekspresi hidup. ` +
    `Detik 3-7 fokus halus memperlihatkan detail suasana dan aksi utama (${safeDetail}). ` +
    `Detik 7-10 framing hero shot yang mantap sebagai penutup. ` +
    `Pencahayaan profesional, fisika gerakan realistis. ` +
    `Sertakan audio/voice-over bahasa Indonesia yang natural: "${safeTitle}. ${safeDetail}${safeExtra}."`;

  const voiceOverScript = `${safeTitle}. ${safeDetail}${safeExtra}.`;

  const captionSocial =
    `${safeTitle} — ${safeDetail}${safeExtra}\n\n` +
    `${meta.tags}`;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      alert("Gagal menyalin otomatis. Silakan blok teks lalu salin manual.");
    }
  };

  return (
    <section
      data-no-swipe
      className="mt-4 rounded-3xl border border-amber-500/30 bg-slate-900/75 p-5 shadow-xl backdrop-blur-md"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
            TRISUMA STUDIO • PROMPT DIRECTOR 10 DETIK
          </span>
          <h2 className="mt-2 text-lg font-bold text-white">
            Director Prompt Video, Animasi &amp; Konten
          </h2>
          <p className="text-xs text-slate-300">
            Cocok untuk konten kreator, animasi, sinematik, maupun promosi — 0 biaya API, siap salin ke Google Flow / Veo / Kling.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={async () => {
              const promptToCopy = mode === "storyboard" ? videoPromptStoryboard : videoPromptFigur;
              await copyText("flow", promptToCopy);
              window.open("https://labs.google/fx/tools/flow", "_blank", "noopener,noreferrer");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow hover:bg-amber-400 active:scale-95"
          >
            {copiedKey === "flow" ? "Tersalin & Dibuka!" : "Salin Prompt & Buka Google Flow"}
          </button>
          <button
            type="button"
            onClick={() =>
              copyText(
                "bundle",
                `NASKAH VOICE-OVER:\n${voiceOverScript}\n\nCAPTION & TAGAR:\n${captionSocial}`
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3.5 py-2 text-xs font-bold text-sky-200 hover:bg-sky-500/25 active:scale-95"
          >
            {copiedKey === "bundle" ? "Paket Tersalin!" : "Salin VO + Caption"}
          </button>
        </div>
      </div>

      {/* Pilihan Tujuan Karya */}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(Object.keys(GOAL_META) as ContentGoal[]).map((k) => {
          const active = goal === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => setGoal(k)}
              className={`rounded-xl border px-3 py-2 text-left text-xs transition ${
                active
                  ? "border-amber-400 bg-amber-500/20 font-bold text-amber-200"
                  : "border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-500"
              }`}
            >
              {GOAL_META[k].label}
            </button>
          );
        })}
      </div>

      {/* Pilihan Mode Input */}
      <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setMode("figur")}
          className={`rounded-2xl border px-4 py-3 text-left text-xs transition active:scale-[0.98] ${
            mode === "figur"
              ? "border-amber-400 bg-amber-500/20 text-white"
              : "border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-500"
          }`}
        >
          <div className="font-bold">Mode 1: Langsung dari Gambar / Start Frame</div>
          <div className="mt-0.5 text-[11px] opacity-80">
            Lewati storyboard — langsung Image-to-Video 10 detik.
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMode("storyboard")}
          className={`rounded-2xl border px-4 py-3 text-left text-xs transition active:scale-[0.98] ${
            mode === "storyboard"
              ? "border-amber-400 bg-amber-500/20 text-white"
              : "border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-500"
          }`}
        >
          <div className="font-bold">Mode 2: Susun Storyboard 4 Panel</div>
          <div className="mt-0.5 text-[11px] opacity-80">
            Rancang 4 adegan berurutan dulu sebelum dianimasikan.
          </div>
        </button>
      </div>

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-300">
            Topik / Judul Karya
          </label>
          <input
            type="text"
            value={subjectTitle}
            onChange={(e) => setSubjectTitle(e.target.value)}
            placeholder={meta.placeholderTitle}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-300">
            Gaya / Suasana / Detail
          </label>
          <input
            type="text"
            value={detailMood}
            onChange={(e) => setDetailMood(e.target.value)}
            placeholder={meta.placeholderDetail}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-300">
            Catatan Tambahan (Opsional)
          </label>
          <input
            type="text"
            value={extraNote}
            onChange={(e) => setExtraNote(e.target.value)}
            placeholder="Misal: harga, ajakan, atau lokasi"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-3">
        {mode === "storyboard" && (
          <div className="rounded-2xl border border-slate-700/80 bg-slate-950/70 p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-300">
                1. Prompt Storyboard 4 Panel (ChatGPT / Gemini Image)
              </span>
              <button
                type="button"
                onClick={() => copyText("storyboard", storyboardPrompt)}
                className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25 active:scale-95"
              >
                {copiedKey === "storyboard" ? "Tersalin" : "Salin"}
              </button>
            </div>
            <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
              {storyboardPrompt}
            </p>
          </div>
        )}

        <div className="rounded-2xl border border-slate-700/80 bg-slate-950/70 p-3.5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-emerald-300">
              {mode === "storyboard" ? "2. " : "1. "}Prompt Video 10 Detik (Google Flow / Veo / Kling)
            </span>
            <button
              type="button"
              onClick={() =>
                copyText("video", mode === "storyboard" ? videoPromptStoryboard : videoPromptFigur)
              }
              className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25 active:scale-95"
            >
              {copiedKey === "video" ? "Tersalin" : "Salin"}
            </button>
          </div>
          <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
            {mode === "storyboard" ? videoPromptStoryboard : videoPromptFigur}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-700/80 bg-slate-950/70 p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-sky-300">
                Naskah Voice-Over (10 Detik)
              </span>
              <button
                type="button"
                onClick={() => copyText("vo", voiceOverScript)}
                className="rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25 active:scale-95"
              >
                {copiedKey === "vo" ? "Tersalin" : "Salin"}
              </button>
            </div>
            <p className="text-xs leading-relaxed text-slate-200">{voiceOverScript}</p>
          </div>

          <div className="rounded-2xl border border-slate-700/80 bg-slate-950/70 p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-fuchsia-300">
                Caption &amp; Tagar
              </span>
              <button
                type="button"
                onClick={() => copyText("caption", captionSocial)}
                className="rounded-lg border border-fuchsia-400/40 bg-fuchsia-500/15 px-2.5 py-1 text-[11px] font-semibold text-fuchsia-200 hover:bg-fuchsia-500/25 active:scale-95"
              >
                {copiedKey === "caption" ? "Tersalin" : "Salin"}
              </button>
            </div>
            <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
              {captionSocial}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-slate-700/70 bg-slate-950/60 p-3.5 text-[11px] text-slate-300">
        <div className="mb-1.5 font-bold uppercase tracking-wide text-amber-300">
          Panduan Audio &amp; Sulih Suara
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <span className="font-semibold text-emerald-300">Opsi 1 — Langsung di Google Flow / Veo:</span>{" "}
            Prompt video di atas sudah menyertakan naskah VO bahasa Indonesia. Jika model mendukung <em>native audio</em>, suara langsung menyatu dengan video.
          </div>
          <div>
            <span className="font-semibold text-sky-300">Opsi 2 — Sulih Suara di Editor:</span>{" "}
            Impor video .mp4 ke editor → pilih menu <strong>Voiceover / Sulih Suara</strong> → baca naskah di atas → tambahkan caption &amp; langsung ekspor.
          </div>
        </div>
      </div>
    </section>
  );
}