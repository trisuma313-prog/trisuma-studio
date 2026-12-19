"use client";

import { useState } from "react";

type AdMode = "polos" | "figur";

export default function VideoAdGenerator() {
  const [mode, setMode] = useState<AdMode>("figur");
  const [productName, setProductName] = useState("");
  const [highlight, setHighlight] = useState("bahannya premium, simpel, dan nyaman dipakai");
  const [priceText, setPriceText] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const safeName = productName.trim() || "produk pilihan ini";
  const safeHighlight = highlight.trim() || "kualitasnya mantap dan layak banget dicoba";
  const safePrice = priceText.trim() ? ` dengan harga mulai ${priceText.trim()}` : "";

  const storyboardPrompt =
    `Buatkan 1 gambar storyboard iklan vertikal 9:16 berdurasi 10 detik (4 panel berurutan) yang menggabungkan foto produk "${safeName}" dan foto wajah presenter ini secara konsisten. ` +
    `Panel 1 (0-2 detik): Presenter tersenyum ramah memegang produk menghadap kamera dengan pencahayaan studio cerah. ` +
    `Panel 2 (2-5 detik): Close-up detail produk "${safeName}" yang menonjolkan ${safeHighlight}. ` +
    `Panel 3 (5-8 detik): Presenter memperagakan penggunaan produk dengan ekspresi antusias dan natural. ` +
    `Panel 4 (8-10 detik): Hero shot produk di samping presenter dengan ruang bersih untuk teks promo. ` +
    `Gaya fotorealistik, tajam, nuansa hangat, tanpa teks acak.`;

  const videoPromptPolos =
    `Hidupkan storyboard 4 panel ini menjadi video iklan vertikal 9:16 berdurasi 10 detik yang mulus dan realistis untuk "${safeName}". ` +
    `Pertahankan konsistensi wajah presenter dan bentuk asli produk di setiap transisi. ` +
    `Gerakan kamera halus (slow dolly-in dan pan lembut), pencahayaan natural studio, ekspresi presenter hidup dengan kontak mata ke kamera. ` +
    `Voice-over bahasa Indonesia yang antusias & natural: "${safeName}, ${safeHighlight}${safePrice}. Cek keranjang kuning sekarang sebelum kehabisan!"`;

  const videoPromptFigur =
    `Gunakan foto produk berfigur ini sebagai start frame (9:16) dan animasikan menjadi video iklan 10 detik yang hidup dan sinematik untuk "${safeName}". ` +
    `Pertahankan wajah, pakaian, dan detail asli produk tetap konsisten. ` +
    `Aksi: Detik 0-3 kamera slow zoom-in lembut, figur tersenyum natural dan sedikit menggerakkan produk ke arah kamera. ` +
    `Detik 3-7 fokus halus memperlihatkan detail produk (${safeHighlight}). ` +
    `Detik 7-10 figur mengangguk yakin dengan ekspresi ramah mengajak checkout. ` +
    `Pencahayaan cerah natural, gerakan realistis tanpa distorsi tangan atau wajah. Sertakan audio/voice-over bahasa Indonesia yang jelas, ramah, dan antusias: "${safeName}! Asli ini ${safeHighlight}${safePrice}. Langsung klik keranjang kuning di bawah sebelum promonya habis!"`;

  const voiceOverScript =
    `${safeName}! Asli ini ${safeHighlight}${safePrice}. Langsung klik keranjang kuning di bawah sebelum promonya habis!`;

  const captionmarketplace =
    `Rekomendasi wajib nih: ${safeName}! ${safeHighlight}${safePrice} ✨\n` +
    `Cek detail & klaim vouchernya langsung di keranjang kuning 👇\n\n` +
    `#marketplaceVideo #Rekomendasimarketplace #Racunmarketplace #Promomarketplace`;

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
      className="mt-6 rounded-3xl border border-amber-500/30 bg-slate-900/75 p-5 shadow-xl backdrop-blur-md"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
            🎬 TRISUMA Studio • Generator Video 10 Detik
          </span>
          <h2 className="mt-2 text-lg font-bold text-white">
            Generator Prompt Video Iklan &amp; Video Produk (2 Mode)
          </h2>
          <p className="text-xs text-slate-300">
            Pilih mode sesuai foto produkmu — 0 biaya API, langsung siap salin ke ChatGPT / Google Flow.
          </p>
        </div>

        <button
          type="button"
          onClick={async () => {
            const promptToCopy = mode === "polos" ? videoPromptPolos : videoPromptFigur;
            await copyText("flow", promptToCopy);
            window.open("https://labs.google/fx/tools/flow", "_blank", "noopener,noreferrer");
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow hover:bg-amber-400 active:scale-95"
        >
          <span>
            {copiedKey === "flow" ? "✅ Tersalin & Dibuka!" : "↗ Salin Prompt & Buka Google Flow"}
          </span>
        </button>
        <button
          type="button"
          onClick={() =>
            copyText(
              "bundle",
              `NASKAH VOICE-OVER:\n${voiceOverScript}\n\nCAPTION & TAGAR marketplace:\n${captionmarketplace}`
            )
          }
          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-sky-500/15 px-3.5 py-2 text-xs font-bold text-sky-200 hover:bg-sky-500/25 active:scale-95"
        >
          <span>{copiedKey === "bundle" ? "✅ Paket Tersalin!" : "📋 Salin VO + Caption"}</span>
        </button>
      </div>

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
          <div className="font-bold">⚡ Mode 2: Foto Sudah Ada Figur</div>
          <div className="mt-0.5 text-[11px] opacity-80">
            Lewati storyboard — langsung Image-to-Video 10 detik.
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMode("polos")}
          className={`rounded-2xl border px-4 py-3 text-left text-xs transition active:scale-[0.98] ${
            mode === "polos"
              ? "border-amber-400 bg-amber-500/20 text-white"
              : "border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-500"
          }`}
        >
          <div className="font-bold">🧩 Mode 1: Foto Produk Polos</div>
          <div className="mt-0.5 text-[11px] opacity-80">
            Buat Storyboard (produk + wajah sendiri) lalu ke Google Flow.
          </div>
        </button>
      </div>

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-300">
            Nama Produk
          </label>
          <input
            type="text"
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder="Contoh: Polo Shirt Premium"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-300">
            Keunggulan Utama
          </label>
          <input
            type="text"
            value={highlight}
            onChange={(e) => setHighlight(e.target.value)}
            placeholder="Contoh: adem, rapi, cocok harian"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-300">
            Harga / Promo (Opsional)
          </label>
          <input
            type="text"
            value={priceText}
            onChange={(e) => setPriceText(e.target.value)}
            placeholder="Contoh: Rp 79.000"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-3">
        {mode === "polos" && (
          <div className="rounded-2xl border border-slate-700/80 bg-slate-950/70 p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-300">
                1. Prompt Storyboard 10 Detik (ChatGPT / Gemini Image)
              </span>
              <button
                type="button"
                onClick={() => copyText("storyboard", storyboardPrompt)}
                className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25 active:scale-95"
              >
                {copiedKey === "storyboard" ? "✅ Tersalin" : "📋 Salin"}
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
              {mode === "polos" ? "2. " : "1. "}Prompt Video 10 Detik (Google Flow / Veo / Kling)
            </span>
            <button
              type="button"
              onClick={() =>
                copyText("video", mode === "polos" ? videoPromptPolos : videoPromptFigur)
              }
              className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25 active:scale-95"
            >
              {copiedKey === "video" ? "✅ Tersalin" : "📋 Salin"}
            </button>
          </div>
          <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
            {mode === "polos" ? videoPromptPolos : videoPromptFigur}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-700/80 bg-slate-950/70 p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-sky-300">
                🎙️ Naskah Voice-Over (10 Detik)
              </span>
              <button
                type="button"
                onClick={() => copyText("vo", voiceOverScript)}
                className="rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25 active:scale-95"
              >
                {copiedKey === "vo" ? "✅ Tersalin" : "📋 Salin"}
              </button>
            </div>
            <p className="text-xs leading-relaxed text-slate-200">{voiceOverScript}</p>
          </div>

          <div className="rounded-2xl border border-slate-700/80 bg-slate-950/70 p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-fuchsia-300">
                🏷️ Caption &amp; Tagar Video Produk
              </span>
              <button
                type="button"
                onClick={() => copyText("caption", captionmarketplace)}
                className="rounded-lg border border-fuchsia-400/40 bg-fuchsia-500/15 px-2.5 py-1 text-[11px] font-semibold text-fuchsia-200 hover:bg-fuchsia-500/25 active:scale-95"
              >
                {copiedKey === "caption" ? "✅ Tersalin" : "📋 Salin"}
              </button>
            </div>
            <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-200">
              {captionmarketplace}
            </p>
          </div>
        </div>
      </div>

      {/* Panduan Opsi 2 & Opsi 3: VO Tanpa Aplikasi Tambahan */}
      <div className="mt-4 rounded-2xl border border-slate-700/70 bg-slate-950/60 p-3.5 text-[11px] text-slate-300">
        <div className="mb-1.5 font-bold uppercase tracking-wide text-amber-300">
          🎙️ PANDUAN VO TANPA APLIKASI TAMBAHAN (OPSI 2 &amp; 3)
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <span className="font-semibold text-emerald-300">Opsi 2 — Langsung di Google Flow / Veo:</span>{" "}
            Prompt video di atas sudah menyertakan naskah VO bahasa Indonesia. Jika model video mendukung <em>native audio</em>, suaranya langsung keluar menyatu dengan video.
          </div>
          <div>
            <span className="font-semibold text-sky-300">Opsi 3 — Sulih Suara di Video Produk:</span>{" "}
            Upload video .mp4 ke Video Produk → pilih menu <strong>Voiceover / Sulih Suara</strong> → baca Naskah VO di atas → tempel Caption &amp; Tagar → langsung Posting.
          </div>
        </div>
      </div>
    </section>
  );
}