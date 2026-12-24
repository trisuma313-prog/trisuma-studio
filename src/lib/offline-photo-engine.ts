import { resolveStackedSkills } from './skill-registry';

export interface OfflineEditResult {
  dataUrl: string;
  appliedEffects: string[];
  /** Skill yang aktif tetapi butuh AI online (hapus objek, ganti pakaian, gaya anime, dll.) */
  skipped: string[];
}

const MAX_SIDE = 2048;

interface Recipe {
  label: string;
  b?: number; // brightness (delta %)
  c?: number; // contrast (delta %)
  s?: number; // saturate (delta %)
  sepia?: number;
  gray?: number;
  hue?: number;
  sharpen?: boolean;
  vignette?: number; // 0..1
  warm?: number; // 0..1 alpha tint
  cool?: number;
  grain?: number;
  glow?: number;
  flip?: boolean;
  leak?: boolean;
  border?: boolean;
}

const CRISP: Recipe = { label: 'Kejernihan & ketajaman', c: 16, b: 5, s: 10, sharpen: true };
const WARM: Recipe = { label: 'Cahaya hangat', sepia: 20, s: 20, b: 6, c: 8, warm: 0.1, vignette: 0.3 };
const COOL: Recipe = { label: 'Nuansa dingin', b: -8, c: 16, s: -12, hue: -12, cool: 0.12, vignette: 0.35 };
const NIGHT: Recipe = { label: 'Mode malam', b: -18, c: 20, s: 8, hue: 8, cool: 0.1, vignette: 0.45 };
const CINE: Recipe = { label: 'Cinematic grade', c: 22, s: 15, vignette: 0.4, sharpen: true };
const PRODUCT: Recipe = { label: 'Produk & kuliner', b: 10, c: 14, s: 26, sharpen: true };
const STUDIO: Recipe = { label: 'Studio bersih', b: 6, c: 10, sharpen: true, vignette: 0.15 };
const VINTAGE: Recipe = { label: 'Vintage / retro', sepia: 35, c: -5, b: 5, s: -15, vignette: 0.4, grain: 0.05 };
const OLD: Recipe = { label: 'Foto lama', sepia: 60, c: -8, b: 4, s: -25, vignette: 0.45, grain: 0.06 };
const BW: Recipe = { label: 'Hitam putih', gray: 100, c: 20 };
const SOFT: Recipe = { label: 'Soft glow', b: 10, c: -6, s: 6, glow: 0.3 };
const MOODY: Recipe = { label: 'Moody', b: -14, c: 26, s: -20, vignette: 0.5 };
const MATTE: Recipe = { label: 'Matte', c: -12, b: 6, s: -8 };
const PASTEL: Recipe = { label: 'Pastel lembut', c: -10, b: 12, s: -10, glow: 0.12 };
const VIVID: Recipe = { label: 'Warna hidup', s: 45, c: 14, b: 3 };
const SKETCH: Recipe = { label: 'Sketsa monokrom', gray: 100, c: 70, b: 14, sharpen: true };
const FOCUS: Recipe = { label: 'Fokus subjek', vignette: 0.55, c: 8, sharpen: true };
const LEAK: Recipe = { label: 'Light leak', leak: true, warm: 0.06 };
const POLAROID: Recipe = { label: 'Bingkai polaroid', sepia: 14, c: -4, b: 4, border: true, vignette: 0.2 };
const GRAIN: Recipe = { label: 'Film grain', grain: 0.09 };
const SKIN: Recipe = { label: 'Kulit halus & cerah (perkiraan)', b: 6, c: -6, s: 4, glow: 0.22 };
const POP: Recipe = { label: 'Color pop', s: 70, c: 12 };
const SILH: Recipe = { label: 'Siluet', b: -32, c: 60, vignette: 0.3 };
const DUO: Recipe = { label: 'Duotone', gray: 100, sepia: 100, hue: 170, s: 20, c: 30 };
const MIRROR: Recipe = { label: 'Cermin horizontal', flip: true };
const AUTO: Recipe = { label: 'Auto-enhance', b: 5, c: 12, s: 10, sharpen: true };

const GROUPS: [string[], Recipe][] = [
  [['restorasi', 'restoreoldphoto', 'removeblur', 'sharpenimage', 'upscale4k', 'enhanceface', 'hyperrealistic', 'photorealistic', 'hdrlook', 'macrophoto', 'wildlife', 'travelphoto', 'architecturephoto'], CRISP],
  [['warnai', 'senja', 'goldenhour', 'sunset', 'sunsetedit', 'sunrise', 'sunriseedit', 'backlit', 'kodak', 'lifestyle', 'anniversaryedit', 'weddingedit', 'festivaledit', 'birthdayedit', 'desert'], WARM],
  [['bluehour', 'ocean', 'underwater'], COOL],
  [['nightmode', 'neon', 'coloredlights', 'cyberpunk'], NIGHT],
  [['cinematicphoto', 'cinematicgrade', 'tealorange', 'luxury', 'editorial', 'fashion'], CINE],
  [['umkm', 'productphoto', 'productedit', 'ecommerceedit', 'foodedit', 'packaging', 'advertising', 'instagramedit', 'youtubethumbnail'], PRODUCT],
  [['studio', 'studioeffect', 'headshot', 'linkedinprofile', 'portraitlight', 'portrait', 'familyportrait', 'coupleportrait', 'petportrait'], STUDIO],
  [['vintage', 'retro', 'vintagefilm', 'retrostyle', '80s', '90s', 'vhslook', 'fujifilm'], VINTAGE],
  [['oldphoto'], OLD],
  [['blackandwhite'], BW],
  [['softfocus', 'naturalglow', 'maternityedit'], SOFT],
  [['moody', 'moodytone', 'dramaticlighting'], MOODY],
  [['mattefinish', 'minimalinterior'], MATTE],
  [['babyphotoshoot'], PASTEL],
  [['forest', 'cityscape', 'droneview'], VIVID],
  [['sketch', 'pencilrawing', 'pencilsketch', 'charcoal', 'inkdrawing', 'crosshatching', 'newspapereffect'], SKETCH],
  [['bokeh', 'bokeheffect', 'depthoffield'], FOCUS],
  [['lightleak', 'lensflare', 'volumetriclight'], LEAK],
  [['polaroid', 'polaroidstyle'], POLAROID],
  [['filmgrain'], GRAIN],
  [['smoothskin', 'removeblemishes', 'brighteneyes'], SKIN],
  [['colorpop'], POP],
  [['silhouette'], SILH],
  [['duotone'], DUO],
  [['mirrorimage'], MIRROR],
];

const RECIPES: Record<string, Recipe> = {};
for (const [codes, recipe] of GROUPS) {
  for (const code of codes) RECIPES[code] = recipe;
}

/** Apakah skill ini punya padanan edit offline di browser? */
export function hasOfflineRecipe(code: string): boolean {
  return Boolean(RECIPES[code.toLowerCase()]);
}

// Untuk prompt bebas tanpa kode skill. Memakai batas kata agar "old" tidak cocok dengan "golden".
const KEYWORDS: [RegExp, Recipe][] = [
  [/\b(restor\w*|perbaiki|jelas|tajam|sharp\w*|hd|4k|upscale\w*|enhance\w*|hdr)\b/, CRISP],
  [/\b(hitam\s*putih|black\s*and\s*white|monochrome)\b/, BW],
  [/\b(golden|sunset|sunrise|senja|hangat|warm)\b/, WARM],
  [/\b(night|malam|cool|dingin)\b/, COOL],
  [/\bmoody\b/, MOODY],
  [/\b(cinematic|sinematik|mewah)\b/, CINE],
  [/\b(vintage|retro|jadul|lama)\b/, VINTAGE],
  [/\b(cerah|glow|bright|smooth|halus|soft|pastel|minimal)\b/, SOFT],
];

interface Totals {
  b: number; c: number; s: number; sepia: number; gray: number; hue: number;
  sharpen: boolean; vignette: number; warm: number; cool: number; grain: number; glow: number;
  flip: boolean; leak: boolean; border: boolean;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function mergeRecipes(list: Recipe[]): Totals {
  const t: Totals = {
    b: 0, c: 0, s: 0, sepia: 0, gray: 0, hue: 0,
    sharpen: false, vignette: 0, warm: 0, cool: 0, grain: 0, glow: 0,
    flip: false, leak: false, border: false,
  };
  for (const r of list) {
    t.b += r.b ?? 0;
    t.c += r.c ?? 0;
    t.s += r.s ?? 0;
    t.sepia += r.sepia ?? 0;
    t.gray = Math.max(t.gray, r.gray ?? 0);
    t.hue += r.hue ?? 0;
    if (r.sharpen) t.sharpen = true;
    t.vignette = Math.max(t.vignette, r.vignette ?? 0);
    t.warm = Math.max(t.warm, r.warm ?? 0);
    t.cool = Math.max(t.cool, r.cool ?? 0);
    t.grain = Math.max(t.grain, r.grain ?? 0);
    t.glow = Math.max(t.glow, r.glow ?? 0);
    if (r.flip) t.flip = !t.flip;
    if (r.leak) t.leak = true;
    if (r.border) t.border = true;
  }
  // Tumpukan banyak skill tidak boleh membuat foto rusak
  t.b = clamp(t.b, -45, 45);
  t.c = clamp(t.c, -35, 70);
  t.s = clamp(t.s, -70, 90);
  t.sepia = clamp(t.sepia, 0, 100);
  t.hue = clamp(t.hue, -180, 180);
  t.vignette = Math.min(t.vignette, 0.65);
  t.glow = Math.min(t.glow, 0.5);
  t.warm = Math.min(t.warm, 0.2);
  t.cool = Math.min(t.cool, 0.2);
  t.grain = Math.min(t.grain, 0.14);
  return t;
}

/** Penajaman dengan kernel konvolusi 3x3. */
function sharpenCanvas(ctx: CanvasRenderingContext2D, w: number, h: number, amount = 0.55) {
  const src = ctx.getImageData(0, 0, w, h);
  const dst = ctx.createImageData(w, h);
  const s = src.data;
  const d = dst.data;
  const row = w * 4;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1;
      if (edge) {
        d[i] = s[i]; d[i + 1] = s[i + 1]; d[i + 2] = s[i + 2]; d[i + 3] = s[i + 3];
        continue;
      }
      for (let c = 0; c < 3; c++) {
        const sharp = 5 * s[i + c] - s[i - 4 + c] - s[i + 4 + c] - s[i - row + c] - s[i + row + c];
        const mixed = s[i + c] + (sharp - s[i + c]) * amount;
        d[i + c] = mixed < 0 ? 0 : mixed > 255 ? 255 : mixed;
      }
      d[i + 3] = s[i + 3];
    }
  }
  ctx.putImageData(dst, 0, 0);
}

/**
 * Edit foto offline di browser (Canvas). Setiap kode /skill yang punya resep ikut diterapkan.
 * Skill yang butuh AI generatif dicatat di `skipped`. Perlu ctx.filter (Chrome, Edge, Firefox).
 */
export async function applyOfflinePhotoSkills(
  imageSrc: string,
  userPrompt: string
): Promise<OfflineEditResult> {
  const stacked = resolveStackedSkills(userPrompt || '');
  const recipes: Recipe[] = [];
  const skipped: string[] = [];

  for (const skill of stacked.matchedSkills) {
    const recipe = RECIPES[skill.code.toLowerCase()];
    if (recipe) recipes.push(recipe);
    else skipped.push(skill.name);
  }

  const text = stacked.cleanSubjectPrompt.toLowerCase();
  for (const [re, recipe] of KEYWORDS) {
    if (re.test(text)) recipes.push(recipe);
  }

  const seen = new Set<string>();
  const unique = recipes.filter((r) => (seen.has(r.label) ? false : (seen.add(r.label), true)));
  if (unique.length === 0) unique.push(AUTO);

  const t = mergeRecipes(unique);
  const appliedEffects = unique.map((r) => r.label);

  return new Promise<OfflineEditResult>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      const srcW = img.naturalWidth || img.width;
      const srcH = img.naturalHeight || img.height;
      const scale = Math.min(1, MAX_SIDE / Math.max(srcW, srcH));
      const w = Math.max(1, Math.round(srcW * scale));
      const h = Math.max(1, Math.round(srcH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return reject(new Error('Canvas tidak didukung di browser ini.'));

      // 1. Warna dasar
      ctx.filter =
        `brightness(${100 + t.b}%) contrast(${100 + t.c}%) grayscale(${t.gray}%) ` +
        `sepia(${t.sepia}%) hue-rotate(${t.hue}deg) saturate(${100 + t.s}%)`;
      if (t.flip) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(img, 0, 0, w, h);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.filter = 'none';

      try {
        // 2. Ketajaman
        if (t.sharpen) sharpenCanvas(ctx, w, h);

        // 3. Soft glow
        if (t.glow > 0) {
          const tmp = document.createElement('canvas');
          tmp.width = w;
          tmp.height = h;
          const tctx = tmp.getContext('2d');
          if (tctx) {
            tctx.filter = `blur(${Math.max(4, Math.round(w * 0.008))}px) brightness(115%)`;
            tctx.drawImage(canvas, 0, 0);
            ctx.globalCompositeOperation = 'screen';
            ctx.globalAlpha = t.glow;
            ctx.drawImage(tmp, 0, 0);
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = 'source-over';
          }
        }
      } catch {
        // Gambar lintas-origin tanpa izin CORS: lewati langkah yang membaca piksel
      }

      // 4. Tint hangat / dingin
      if (t.warm > 0) {
        ctx.fillStyle = `rgba(255, 165, 60, ${t.warm})`;
        ctx.fillRect(0, 0, w, h);
      }
      if (t.cool > 0) {
        ctx.fillStyle = `rgba(40, 110, 210, ${t.cool})`;
        ctx.fillRect(0, 0, w, h);
      }

      // 5. Light leak
      if (t.leak) {
        const g = ctx.createRadialGradient(w * 0.1, h * 0.1, 10, w * 0.25, h * 0.25, Math.max(w, h) * 0.7);
        g.addColorStop(0, 'rgba(255, 130, 60, 0.38)');
        g.addColorStop(0.5, 'rgba(255, 200, 90, 0.14)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      // 6. Vignette
      if (t.vignette > 0) {
        const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.28, w / 2, h / 2, Math.max(w, h) * 0.72);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, `rgba(0,0,0,${t.vignette})`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      // 7. Film grain
      if (t.grain > 0) {
        const n = Math.min(80000, Math.floor((w * h) / 50));
        for (let i = 0; i < n; i++) {
          ctx.fillStyle = Math.random() < 0.5 ? `rgba(255,255,255,${t.grain})` : `rgba(0,0,0,${t.grain})`;
          ctx.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
        }
      }

      // 8. Bingkai
      if (t.border) {
        ctx.strokeStyle = '#f5f2ea';
        ctx.lineWidth = Math.round(Math.min(w, h) * 0.06);
        ctx.strokeRect(0, 0, w, h);
      }

      try {
        resolve({ dataUrl: canvas.toDataURL('image/jpeg', 0.92), appliedEffects, skipped });
      } catch {
        reject(new Error('Foto tidak bisa diekspor (kemungkinan terblokir CORS).'));
      }
    };

    img.onerror = () => reject(new Error('Gagal memuat foto referensi untuk diproses offline.'));
    img.src = imageSrc;
  });
}
