export interface OfflineEditResult {
  dataUrl: string;
  appliedEffects: string[];
}

/**
 * Mesin Edit Foto 100% Offline berbasis HTML5 Canvas.
 * Mendukung restorasi dasar, ketajaman, golden hour, vintage, hitam putih, dll.
 * Berjalan instan di browser tanpa kuota API dan tanpa internet.
 */
export async function applyOfflinePhotoSkills(
  imageSrc: string,
  userPrompt: string
): Promise<OfflineEditResult> {
  const lower = (userPrompt || "").toLowerCase();
  const appliedEffects: string[] = [];

  // Default filtervalues
  let brightness = 100;
  let contrast = 100;
  let saturate = 100;
  let sepia = 0;
  let grayscale = 0;
  let hueRotate = 0;
  let blur = 0;
  let sharpen = false;
  let vignette = false;
  let warmTint = false;
  let coolTint = false;

  // 1. Restorasi & Ketajaman
  if (/restor|perbaiki|jelas|tajam|sharp|hd|4k|upscale|enhance|hdr/.test(lower)) {
    contrast += 18;
    brightness += 6;
    saturate += 12;
    sharpen = true;
    appliedEffects.push("Restorasi & Kejernihan HD");
  }

  // 2. Hitam Putih / Monochrome
  if (/hitam\s*putih|black\s*and\s*white|bw|monochrome|noir/.test(lower)) {
    grayscale = 100;
    contrast += 20;
    appliedEffects.push("Hitam Putih Klasik");
  }

  // 3. Golden Hour / Sunset / Hangat
  if (/golden|sunset|senja|sunrise|hangat|warm|kodak/.test(lower)) {
    sepia += 22;
    saturate += 20;
    brightness += 6;
    contrast += 8;
    warmTint = true;
    vignette = true;
    appliedEffects.push("Golden Hour / Hangat");
  }

  // 4. Blue Hour / Night / Cool / Moody
  if (/blue|night|malam|cool|dingin|moody/.test(lower)) {
    brightness -= 8;
    contrast += 16;
    saturate -= 12;
    hueRotate -= 12;
    coolTint = true;
    vignette = true;
    appliedEffects.push("Moody / Cool Tone");
  }

  // 5. Cinematic / Teal & Orange / Luxury
  if (/cinematic|sinematik|teal|orange|luxury|mewah|film/.test(lower)) {
    contrast += 22;
    saturate += 15;
    vignette = true;
    sharpen = true;
    appliedEffects.push("Cinematic Grade");
  }

  // 6. Vintage / Retro / Polaroid / Old Photo
  if (/vintage|retro|polaroid|old|jadul|lama|vhs/.test(lower)) {
    sepia += 35;
    contrast -= 5;
    brightness += 5;
    saturate -= 15;
    vignette = true;
    appliedEffects.push("Vintage / Retro Film");
  }

  // 7. Cerah / Glow / Soft / Minimal
  if (/cerah|glow|bright|smooth|halus|soft|pastel|minimal/.test(lower)) {
    brightness += 12;
    contrast -= 4;
    saturate += 8;
    appliedEffects.push("Natural Glow & Cerah");
  }

  // Jika tidak ada kata kunci spesifik, tetap berikan sentuhan auto-enhance halus
  if (appliedEffects.length === 0) {
    brightness += 5;
    contrast += 12;
    saturate += 10;
    sharpen = true;
    appliedEffects.push("Auto-Enhance Offline");
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("Canvas tidak didukung di browser ini."));

      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) sepia(${sepia}%) grayscale(${grayscale}%) hue-rotate(${hueRotate}deg) blur(${blur}px)`;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.filter = "none";

      // Sentuhan warm / cool overlay lembut
      if (warmTint) {
        ctx.fillStyle = "rgba(255, 165, 60, 0.10)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      if (coolTint) {
        ctx.fillStyle = "rgba(40, 110, 210, 0.12)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Vignette sinematik
      if (vignette) {
        const grad = ctx.createRadialGradient(
          canvas.width / 2,
          canvas.height / 2,
          canvas.width * 0.28,
          canvas.width / 2,
          canvas.height / 2,
          Math.max(canvas.width, canvas.height) * 0.72
        );
        grad.addColorStop(0, "rgba(0,0,0,0)");
        grad.addColorStop(1, "rgba(0,0,0,0.42)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Efek sharpen ringan (unsharp mask sederhana via composite)
      if (sharpen) {
        ctx.globalAlpha = 0.08;
        ctx.drawImage(canvas, -1, 0);
        ctx.drawImage(canvas, 1, 0);
        ctx.globalAlpha = 1.0;
      }

      resolve({
        dataUrl: canvas.toDataURL("image/jpeg", 0.95),
        appliedEffects,
      });
    };
    img.onerror = () => reject(new Error("Gagal memuat foto referensi untuk diproses offline."));
    img.src = imageSrc;
  });
}