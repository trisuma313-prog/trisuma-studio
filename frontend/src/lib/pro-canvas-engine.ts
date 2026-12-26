export type ProBlendMode = 'source-over' | 'multiply' | 'screen' | 'overlay' | 'soft-light';

export type HslChannelKey =
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'aqua'
  | 'blue'
  | 'purple'
  | 'magenta';

export interface HslAdjust {
  h: number; // -45..45 deg
  s: number; // -100..100
  l: number; // -100..100
}

export interface ProColorGrade {
  exposure: number; // -200..200 (EV * 100)
  contrast: number; // -100..100
  highlights: number; // -100..100
  shadows: number; // -100..100
  whites: number; // -100..100
  blacks: number; // -100..100
  temperature: number; // -100..100
  tint: number; // -100..100
  vibrance: number; // -100..100
  saturation: number; // -100..100
  clarity: number; // -50..100
  dehaze: number; // -50..100
  sharpen: number; // 0..100
  vignette: number; // 0..100
  fade: number; // 0..100
  grain: number; // 0..100
  splitShadowHue: number; // 0..360
  splitShadowSat: number; // 0..100
  splitHighlightHue: number; // 0..360
  splitHighlightSat: number; // 0..100
  bokehStrength: number; // 0..100
  bokehRadius: number; // 10..80 (% of min edge)
  bokehX: number; // 0..1
  bokehY: number; // 0..1
  hsl: Record<HslChannelKey, HslAdjust>;
}

export interface ProTextLayer {
  id: string;
  kind: 'text';
  text: string;
  x: number;
  y: number;
  fontSize: number; // relative to 1000px width
  fontFamily: string;
  fontWeight: '400' | '600' | '700' | '800';
  italic: boolean;
  color: string;
  strokeColor: string;
  strokeWidth: number;
  shadowBlur: number;
  bgColor: string;
  bgOpacity: number;
  bgRadius: number;
  letterSpacing: number;
  rotation: number;
  opacity: number;
  blendMode: ProBlendMode;
  visible: boolean;
}

export interface ProImageLayer {
  id: string;
  kind: 'image';
  name: string;
  dataUrl: string;
  x: number;
  y: number;
  scale: number; // % of canvas width
  rotation: number;
  opacity: number;
  blendMode: ProBlendMode;
  visible: boolean;
}

export type ProOverlayLayer = ProTextLayer | ProImageLayer;

export interface ProLutPreset {
  id: string;
  name: string;
  category: 'Komersial' | 'Sinematik' | 'Editorial' | 'Film' | 'Monokrom';
  accent: string;
  grade: Partial<Omit<ProColorGrade, 'hsl'>> & {
    hsl?: Partial<Record<HslChannelKey, Partial<HslAdjust>>>;
  };
}

export interface ProRecipe {
  id: string;
  name: string;
  createdAt: number;
  grade: ProColorGrade;
}

export interface HistogramData {
  luma: number[];
  r: number[];
  g: number[];
  b: number[];
}

export const HSL_CHANNELS: { key: HslChannelKey; label: string; hue: number; swatch: string }[] = [
  { key: 'red', label: 'Merah', hue: 0, swatch: '#ef4444' },
  { key: 'orange', label: 'Kulit', hue: 30, swatch: '#f97316' },
  { key: 'yellow', label: 'Kuning', hue: 60, swatch: '#eab308' },
  { key: 'green', label: 'Hijau', hue: 120, swatch: '#22c55e' },
  { key: 'aqua', label: 'Aqua', hue: 180, swatch: '#06b6d4' },
  { key: 'blue', label: 'Biru', hue: 240, swatch: '#3b82f6' },
  { key: 'purple', label: 'Ungu', hue: 280, swatch: '#a855f7' },
  { key: 'magenta', label: 'Magenta', hue: 320, swatch: '#ec4899' },
];

export const PRO_FONT_OPTIONS: { label: string; value: string }[] = [
  { label: 'Modern Sans', value: 'system-ui, -apple-system, sans-serif' },
  { label: 'Editorial Serif', value: 'Georgia, "Times New Roman", serif' },
  { label: 'Bold Poster', value: 'Impact, "Arial Black", sans-serif' },
  { label: 'Clean Grotesk', value: '"Trebuchet MS", "Segoe UI", sans-serif' },
  { label: 'Mono Code', value: '"Courier New", monospace' },
];

export const PRO_BLEND_OPTIONS: { label: string; value: ProBlendMode }[] = [
  { label: 'Normal', value: 'source-over' },
  { label: 'Multiply', value: 'multiply' },
  { label: 'Screen', value: 'screen' },
  { label: 'Overlay', value: 'overlay' },
  { label: 'Soft Light', value: 'soft-light' },
];

function createEmptyHsl(): Record<HslChannelKey, HslAdjust> {
  return {
    red: { h: 0, s: 0, l: 0 },
    orange: { h: 0, s: 0, l: 0 },
    yellow: { h: 0, s: 0, l: 0 },
    green: { h: 0, s: 0, l: 0 },
    aqua: { h: 0, s: 0, l: 0 },
    blue: { h: 0, s: 0, l: 0 },
    purple: { h: 0, s: 0, l: 0 },
    magenta: { h: 0, s: 0, l: 0 },
  };
}

export const DEFAULT_PRO_GRADE: ProColorGrade = {
  exposure: 0,
  contrast: 0,
  highlights: 0,
  shadows: 0,
  whites: 0,
  blacks: 0,
  temperature: 0,
  tint: 0,
  vibrance: 0,
  saturation: 0,
  clarity: 0,
  dehaze: 0,
  sharpen: 0,
  vignette: 0,
  fade: 0,
  grain: 0,
  splitShadowHue: 215,
  splitShadowSat: 0,
  splitHighlightHue: 38,
  splitHighlightSat: 0,
  bokehStrength: 0,
  bokehRadius: 42,
  bokehX: 0.5,
  bokehY: 0.5,
  hsl: createEmptyHsl(),
};

export const PRO_LUT_PRESETS: ProLutPreset[] = [
  {
    id: 'original',
    name: 'Netral (Reset)',
    category: 'Editorial',
    accent: '#71717a',
    grade: {},
  },
  {
    id: 'microstock-crisp',
    name: 'Microstock Crisp',
    category: 'Komersial',
    accent: '#38bdf8',
    grade: {
      exposure: 12,
      contrast: 16,
      highlights: -14,
      shadows: 24,
      whites: 14,
      blacks: -10,
      temperature: 4,
      vibrance: 20,
      clarity: 24,
      dehaze: 18,
      sharpen: 28,
      hsl: {
        green: { s: 12, l: -4 },
        blue: { s: 16, l: -6 },
      },
    },
  },
  {
    id: 'warm-street-food',
    name: 'Warm Street Food',
    category: 'Komersial',
    accent: '#f59e0b',
    grade: {
      exposure: 14,
      contrast: 18,
      highlights: -18,
      shadows: 26,
      temperature: 26,
      tint: 6,
      vibrance: 30,
      saturation: 8,
      clarity: 26,
      sharpen: 22,
      vignette: 22,
      hsl: {
        red: { s: 20, l: 4 },
        orange: { s: 24, l: 8 },
        yellow: { s: 16, l: 6 },
      },
    },
  },
  {
    id: 'clean-ecommerce',
    name: 'Clean E-Commerce',
    category: 'Komersial',
    accent: '#10b981',
    grade: {
      exposure: 22,
      contrast: 10,
      highlights: -10,
      shadows: 28,
      whites: 24,
      blacks: -4,
      temperature: -4,
      vibrance: 10,
      clarity: 16,
      dehaze: 8,
      sharpen: 24,
    },
  },
  {
    id: 'cinematic-teal-orange',
    name: 'Teal & Orange',
    category: 'Sinematik',
    accent: '#06b6d4',
    grade: {
      exposure: -6,
      contrast: 26,
      highlights: -26,
      shadows: 14,
      blacks: -14,
      temperature: 8,
      vibrance: 18,
      clarity: 20,
      dehaze: 14,
      vignette: 34,
      splitShadowHue: 196,
      splitShadowSat: 34,
      splitHighlightHue: 34,
      splitHighlightSat: 28,
      hsl: {
        orange: { h: -4, s: 18, l: 4 },
        aqua: { h: -10, s: 22, l: -6 },
        blue: { h: -18, s: 18, l: -10 },
      },
    },
  },
  {
    id: 'moody-editorial',
    name: 'Moody Editorial',
    category: 'Editorial',
    accent: '#a855f7',
    grade: {
      exposure: -18,
      contrast: 30,
      highlights: -32,
      shadows: -8,
      blacks: -18,
      temperature: -8,
      vibrance: -16,
      saturation: -14,
      clarity: 28,
      fade: 16,
      vignette: 42,
      grain: 14,
      hsl: {
        green: { h: 18, s: -42, l: -18 },
        orange: { s: 10, l: 4 },
      },
    },
  },
  {
    id: 'golden-film',
    name: 'Golden Analog',
    category: 'Film',
    accent: '#eab308',
    grade: {
      exposure: 8,
      contrast: 8,
      highlights: -22,
      shadows: 24,
      temperature: 30,
      tint: 8,
      vibrance: 14,
      fade: 24,
      grain: 22,
      vignette: 26,
      splitShadowHue: 28,
      splitShadowSat: 16,
      splitHighlightHue: 46,
      splitHighlightSat: 24,
    },
  },
  {
    id: 'bw-dramatic',
    name: 'B&W Dramatic',
    category: 'Monokrom',
    accent: '#e4e4e7',
    grade: {
      contrast: 42,
      highlights: -24,
      shadows: 10,
      whites: 18,
      blacks: -24,
      saturation: -100,
      clarity: 38,
      dehaze: 22,
      sharpen: 24,
      grain: 18,
      vignette: 36,
    },
  },
];

export function cloneGrade(g: ProColorGrade): ProColorGrade {
  return {
    ...g,
    hsl: {
      red: { ...g.hsl.red },
      orange: { ...g.hsl.orange },
      yellow: { ...g.hsl.yellow },
      green: { ...g.hsl.green },
      aqua: { ...g.hsl.aqua },
      blue: { ...g.hsl.blue },
      purple: { ...g.hsl.purple },
      magenta: { ...g.hsl.magenta },
    },
  };
}

export function applyPresetToGrade(preset: ProLutPreset): ProColorGrade {
  const next = cloneGrade(DEFAULT_PRO_GRADE);
  const { hsl, ...scalars } = preset.grade;
  Object.assign(next, scalars);
  if (hsl) {
    for (const ch of HSL_CHANNELS) {
      const override = hsl[ch.key];
      if (override) {
        next.hsl[ch.key] = {
          h: override.h ?? 0,
          s: override.s ?? 0,
          l: override.l ?? 0,
        };
      }
    }
  }
  return next;
}

export function countProGradeChanges(g: ProColorGrade): number {
  let count = 0;
  const keys: (keyof Omit<ProColorGrade, 'hsl' | 'splitShadowHue' | 'splitHighlightHue' | 'bokehRadius' | 'bokehX' | 'bokehY'>)[] = [
    'exposure',
    'contrast',
    'highlights',
    'shadows',
    'whites',
    'blacks',
    'temperature',
    'tint',
    'vibrance',
    'saturation',
    'clarity',
    'dehaze',
    'sharpen',
    'vignette',
    'fade',
    'grain',
    'splitShadowSat',
    'splitHighlightSat',
    'bokehStrength',
  ];
  for (const k of keys) {
    if (g[k] !== 0) count++;
  }
  for (const ch of HSL_CHANNELS) {
    const c = g.hsl[ch.key];
    if (c.h !== 0 || c.s !== 0 || c.l !== 0) count++;
  }
  return count;
}

function isNeutralGrade(g: ProColorGrade): boolean {
  return countProGradeChanges(g) === 0;
}

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) * 0.5;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) {
    h = (gn - bn) / d + (gn < bn ? 6 : 0);
  } else if (max === gn) {
    h = (bn - rn) / d + 2;
  } else {
    h = (rn - gn) / d + 4;
  }
  return [h * 60, s, l];
}

function hue2rgb(p: number, q: number, t: number): number {
  let tt = t;
  if (tt < 0) tt += 1;
  if (tt > 1) tt -= 1;
  if (tt < 1 / 6) return p + (q - p) * 6 * tt;
  if (tt < 1 / 2) return q;
  if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
  return p;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s <= 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hn = ((h % 360) + 360) % 360 / 360;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, hn) * 255),
    Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  ];
}

function boxBlurLuminance(data: Uint8ClampedArray, w: number, h: number, radius: number): Float32Array {
  const total = w * h;
  const luma = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const p = i * 4;
    luma[i] = (0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2]) / 255;
  }
  if (w < 4 || h < 4 || radius < 1) return luma;
  const rad = Math.min(radius, Math.floor(Math.min(w, h) / 2) - 1);
  if (rad < 1) return luma;

  const win = rad * 2 + 1;
  const tmp = new Float32Array(total);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = 0;
    for (let x = -rad; x <= rad; x++) {
      const cx = x < 0 ? 0 : x >= w ? w - 1 : x;
      sum += luma[row + cx];
    }
    for (let x = 0; x < w; x++) {
      tmp[row + x] = sum / win;
      const outX = x - rad < 0 ? 0 : x - rad;
      const inX = x + rad + 1 >= w ? w - 1 : x + rad + 1;
      sum += luma[row + inX] - luma[row + outX];
    }
  }

  const blurred = new Float32Array(total);
  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let y = -rad; y <= rad; y++) {
      const cy = y < 0 ? 0 : y >= h ? h - 1 : y;
      sum += tmp[cy * w + x];
    }
    for (let y = 0; y < h; y++) {
      blurred[y * w + x] = sum / win;
      const outY = y - rad < 0 ? 0 : y - rad;
      const inY = y + rad + 1 >= h ? h - 1 : y + rad + 1;
      sum += tmp[inY * w + x] - tmp[outY * w + x];
    }
  }
  return blurred;
}

function applySharpen(data: Uint8ClampedArray, w: number, h: number, strength: number): void {
  if (strength <= 0 || w < 3 || h < 3) return;
  const src = new Uint8ClampedArray(data);
  const a = (strength / 100) * 0.85;
  for (let y = 1; y < h - 1; y++) {
    const row = y * w;
    for (let x = 1; x < w - 1; x++) {
      const idx = (row + x) * 4;
      const up = ((y - 1) * w + x) * 4;
      const down = ((y + 1) * w + x) * 4;
      const left = (row + x - 1) * 4;
      const right = (row + x + 1) * 4;
      data[idx] = clamp255(src[idx] * (1 + 4 * a) - (src[up] + src[down] + src[left] + src[right]) * a);
      data[idx + 1] = clamp255(
        src[idx + 1] * (1 + 4 * a) - (src[up + 1] + src[down + 1] + src[left + 1] + src[right + 1]) * a
      );
      data[idx + 2] = clamp255(
        src[idx + 2] * (1 + 4 * a) - (src[up + 2] + src[down + 2] + src[left + 2] + src[right + 2]) * a
      );
    }
  }
}

function deterministicNoise(idx: number): number {
  let n = Math.imul(idx ^ (idx >>> 13), 1274126177);
  n = n ^ (n >>> 16);
  return ((n & 0xffff) / 65535) - 0.5;
}

export function renderGradedBaseToCanvas(
  sourceImg: HTMLImageElement,
  grade: ProColorGrade,
  maxEdge: number
): HTMLCanvasElement {
  const srcW = sourceImg.naturalWidth || sourceImg.width;
  const srcH = sourceImg.naturalHeight || sourceImg.height;
  const scale = maxEdge > 0 && Math.max(srcW, srcH) > maxEdge ? maxEdge / Math.max(srcW, srcH) : 1;
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context tidak tersedia.');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(sourceImg, 0, 0, w, h);

  if (isNeutralGrade(grade)) {
    return canvas;
  }

  let imgData: ImageData;
  try {
    imgData = ctx.getImageData(0, 0, w, h);
  } catch {
    throw new Error(
      'Gambar ini diblokir CORS oleh server asalnya sehingga mesin piksel tidak bisa membacanya. Unggah file langsung dari laptop/HP untuk kontrol penuh.'
    );
  }

  const d = imgData.data;
  const expFactor = Math.pow(2, grade.exposure / 100);
  const contrastFactor = 1 + (grade.contrast / 100) * 0.72;
  const hlAmt = (grade.highlights / 100) * 0.52;
  const shAmt = (grade.shadows / 100) * 0.52;
  const whAmt = (grade.whites / 100) * 0.36;
  const blAmt = (grade.blacks / 100) * 0.36;
  const tempAmt = (grade.temperature / 100) * 40;
  const tintAmt = (grade.tint / 100) * 32;
  const vibAmt = grade.vibrance / 100;
  const satAmt = grade.saturation / 100;
  const dehazeAmt = (grade.dehaze / 100) * 0.42;
  const fadeAmt = (grade.fade / 100) * 0.24;
  const grainAmt = (grade.grain / 100) * 42;

  const hasHsl = HSL_CHANNELS.some((c) => {
    const a = grade.hsl[c.key];
    return a.h !== 0 || a.s !== 0 || a.l !== 0;
  });

  const hasSplitShadow = grade.splitShadowSat > 0;
  const hasSplitHigh = grade.splitHighlightSat > 0;
  const [ssR, ssG, ssB] = hasSplitShadow ? hslToRgb(grade.splitShadowHue, 1, 0.5) : [0, 0, 0];
  const [shR, shG, shB] = hasSplitHigh ? hslToRgb(grade.splitHighlightHue, 1, 0.5) : [0, 0, 0];
  const ssMix = (grade.splitShadowSat / 100) * 0.32;
  const shMix = (grade.splitHighlightSat / 100) * 0.32;

  const totalPx = w * h;
  for (let i = 0; i < totalPx; i++) {
    const p = i * 4;
    let r = d[p];
    let g = d[p + 1];
    let b = d[p + 2];

    if (grade.exposure !== 0) {
      r *= expFactor;
      g *= expFactor;
      b *= expFactor;
    }

    if (grade.temperature !== 0 || grade.tint !== 0) {
      r += tempAmt + tintAmt * 0.5;
      g -= tintAmt * 0.55;
      b -= tempAmt - tintAmt * 0.5;
    }

    let rn = clamp01(r / 255);
    let gn = clamp01(g / 255);
    let bn = clamp01(b / 255);

    if (dehazeAmt !== 0) {
      const dark = Math.min(rn, gn, bn);
      const lift = dehazeAmt * (0.42 - dark * 0.55);
      const dScale = 1 + dehazeAmt * 0.65;
      rn = clamp01((rn - 0.5) * dScale + 0.5 - lift * 0.25);
      gn = clamp01((gn - 0.5) * dScale + 0.5 - lift * 0.25);
      bn = clamp01((bn - 0.5) * dScale + 0.5 - lift * 0.25);
    }

    const lum = 0.299 * rn + 0.587 * gn + 0.114 * bn;

    if (shAmt !== 0 || hlAmt !== 0 || whAmt !== 0 || blAmt !== 0) {
      const shMask = (1 - lum) * (1 - lum);
      const hlMask = lum * lum;
      const whMask = Math.max(0, (lum - 0.52) / 0.48);
      const blMask = Math.max(0, (0.48 - lum) / 0.48);
      const toneDelta = shAmt * shMask + hlAmt * hlMask + whAmt * whMask * whMask + blAmt * blMask * blMask;
      rn = clamp01(rn + toneDelta * 0.85);
      gn = clamp01(gn + toneDelta * 0.85);
      bn = clamp01(bn + toneDelta * 0.85);
    }

    if (grade.contrast !== 0) {
      rn = clamp01((rn - 0.5) * contrastFactor + 0.5);
      gn = clamp01((gn - 0.5) * contrastFactor + 0.5);
      bn = clamp01((bn - 0.5) * contrastFactor + 0.5);
    }

    r = rn * 255;
    g = gn * 255;
    b = bn * 255;

    if (vibAmt !== 0 || satAmt !== 0) {
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const satEst = (maxC - minC) / 255;
      const vibFactor = vibAmt * (1 - satEst);
      const mult = Math.max(0, 1 + satAmt + vibFactor);
      r = gray + (r - gray) * mult;
      g = gray + (g - gray) * mult;
      b = gray + (b - gray) * mult;
    }

    if (hasHsl) {
      const [hh, hs, hl] = rgbToHsl(clamp255(r), clamp255(g), clamp255(b));
      if (hs > 0.04) {
        let dH = 0;
        let dS = 0;
        let dL = 0;
        for (const ch of HSL_CHANNELS) {
          const adj = grade.hsl[ch.key];
          if (adj.h === 0 && adj.s === 0 && adj.l === 0) continue;
          const diff = Math.abs(((hh - ch.hue + 540) % 360) - 180);
          if (diff < 38) {
            const wt = 1 - diff / 38;
            dH += adj.h * wt;
            dS += (adj.s / 100) * wt;
            dL += (adj.l / 100) * wt * 0.35;
          }
        }
        if (dH !== 0 || dS !== 0 || dL !== 0) {
          const [nr, ng, nb] = hslToRgb(hh + dH, clamp01(hs * (1 + dS)), clamp01(hl + dL));
          r = nr;
          g = ng;
          b = nb;
        }
      }
    }

    if (hasSplitShadow || hasSplitHigh) {
      const lPost = (0.299 * clamp255(r) + 0.587 * clamp255(g) + 0.114 * clamp255(b)) / 255;
      if (hasSplitShadow) {
        const wSh = (1 - lPost) * (1 - lPost) * ssMix;
        r = r * (1 - wSh) + ssR * wSh;
        g = g * (1 - wSh) + ssG * wSh;
        b = b * (1 - wSh) + ssB * wSh;
      }
      if (hasSplitHigh) {
        const wHl = lPost * lPost * shMix;
        r = r * (1 - wHl) + shR * wHl;
        g = g * (1 - wHl) + shG * wHl;
        b = b * (1 - wHl) + shB * wHl;
      }
    }

    if (fadeAmt > 0) {
      r = r * (1 - fadeAmt * 0.55) + 255 * fadeAmt * 0.38;
      g = g * (1 - fadeAmt * 0.55) + 255 * fadeAmt * 0.37;
      b = b * (1 - fadeAmt * 0.55) + 255 * fadeAmt * 0.42;
    }

    if (grainAmt > 0) {
      const n = deterministicNoise(i) * grainAmt;
      r += n;
      g += n;
      b += n;
    }

    d[p] = clamp255(r);
    d[p + 1] = clamp255(g);
    d[p + 2] = clamp255(b);
  }

  if (grade.clarity !== 0 && w >= 8 && h >= 8) {
    const rad = Math.max(2, Math.min(10, Math.round(Math.min(w, h) * 0.012)));
    const blurredLuma = boxBlurLuminance(d, w, h, rad);
    const cAmt = (grade.clarity / 100) * 1.45 * 255;
    for (let i = 0; i < totalPx; i++) {
      const p = i * 4;
      const curL = (0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2]) / 255;
      const midW = 4 * curL * (1 - curL);
      const delta = (curL - blurredLuma[i]) * cAmt * midW;
      d[p] = clamp255(d[p] + delta);
      d[p + 1] = clamp255(d[p + 1] + delta);
      d[p + 2] = clamp255(d[p + 2] + delta);
    }
  }

  if (grade.sharpen > 0) {
    applySharpen(d, w, h, grade.sharpen);
  }

  ctx.putImageData(imgData, 0, 0);

  if (grade.bokehStrength > 0) {
    const blurPx = Math.max(1.5, (grade.bokehStrength / 100) * (Math.min(w, h) * 0.028));
    const blurCanvas = document.createElement('canvas');
    blurCanvas.width = w;
    blurCanvas.height = h;
    const bctx = blurCanvas.getContext('2d');
    const sharpCanvas = document.createElement('canvas');
    sharpCanvas.width = w;
    sharpCanvas.height = h;
    const sctx = sharpCanvas.getContext('2d');
    if (bctx && sctx) {
      bctx.drawImage(canvas, 0, 0);
      bctx.filter = `blur(${blurPx.toFixed(1)}px)`;
      bctx.drawImage(canvas, 0, 0);
      bctx.filter = 'none';

      sctx.drawImage(canvas, 0, 0);
      sctx.globalCompositeOperation = 'destination-in';
      const fx = w * clamp01(grade.bokehX);
      const fy = h * clamp01(grade.bokehY);
      const outerR = Math.max(20, Math.min(w, h) * (grade.bokehRadius / 100));
      const innerR = outerR * 0.42;
      const maskGrad = sctx.createRadialGradient(fx, fy, innerR, fx, fy, outerR);
      maskGrad.addColorStop(0, 'rgba(0,0,0,1)');
      maskGrad.addColorStop(1, 'rgba(0,0,0,0)');
      sctx.fillStyle = maskGrad;
      sctx.fillRect(0, 0, w, h);

      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(blurCanvas, 0, 0);
      ctx.drawImage(sharpCanvas, 0, 0);
    }
  }

  if (grade.vignette > 0) {
    const cx = w / 2;
    const cy = h / 2;
    const outerR = Math.hypot(cx, cy);
    const grad = ctx.createRadialGradient(cx, cy, outerR * 0.32, cx, cy, outerR);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.92, (grade.vignette / 100) * 0.88)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  return canvas;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function hexToRgba(hex: string, opacityPct: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(0,0,0,${clamp01(opacityPct / 100)})`;
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return `rgba(${r},${g},${b},${clamp01(opacityPct / 100)})`;
}

export function renderOverlayLayers(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  layers: ProOverlayLayer[],
  imageCache: Map<string, HTMLImageElement>
): void {
  const scaleRef = w / 1000;
  for (const layer of layers) {
    if (!layer.visible || layer.opacity <= 0) continue;
    ctx.save();
    ctx.globalAlpha = clamp01(layer.opacity / 100);
    ctx.globalCompositeOperation = layer.blendMode;
    ctx.translate(layer.x * w, layer.y * h);
    if (layer.rotation !== 0) {
      ctx.rotate((layer.rotation * Math.PI) / 180);
    }

    if (layer.kind === 'text') {
      const content = layer.text.trim();
      if (content) {
        const fontSize = Math.max(10, Math.round(layer.fontSize * scaleRef));
        const stylePrefix = layer.italic ? 'italic ' : '';
        ctx.font = `${stylePrefix}${layer.fontWeight} ${fontSize}px ${layer.fontFamily}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const lsCtx = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
        if (typeof lsCtx.letterSpacing === 'string') {
          lsCtx.letterSpacing = `${(layer.letterSpacing * scaleRef).toFixed(1)}px`;
        }

        const lines = content.split('\n');
        const lineH = fontSize * 1.28;
        const maxLineW = Math.max(...lines.map((ln) => ctx.measureText(ln).width), fontSize);
        const totalH = lines.length * lineH;

        if (layer.bgColor !== 'transparent' && layer.bgOpacity > 0) {
          const padX = fontSize * 0.68;
          const padY = fontSize * 0.36;
          ctx.fillStyle = hexToRgba(layer.bgColor, layer.bgOpacity);
          drawRoundedRect(
            ctx,
            -maxLineW / 2 - padX,
            -totalH / 2 - padY,
            maxLineW + padX * 2,
            totalH + padY * 2,
            layer.bgRadius * scaleRef
          );
          ctx.fill();
        }

        if (layer.shadowBlur > 0) {
          ctx.shadowColor = 'rgba(0,0,0,0.75)';
          ctx.shadowBlur = layer.shadowBlur * scaleRef;
          ctx.shadowOffsetY = Math.max(1, 2 * scaleRef);
        }

        const startY = -totalH / 2 + lineH / 2;
        for (let i = 0; i < lines.length; i++) {
          const ly = startY + i * lineH;
          if (layer.strokeWidth > 0) {
            ctx.lineJoin = 'round';
            ctx.lineWidth = layer.strokeWidth * scaleRef * 1.6;
            ctx.strokeStyle = layer.strokeColor;
            ctx.strokeText(lines[i], 0, ly);
          }
          ctx.fillStyle = layer.color;
          ctx.fillText(lines[i], 0, ly);
        }
      }
    } else {
      const img = imageCache.get(layer.id);
      if (img && img.complete && img.naturalWidth > 0) {
        const targetW = Math.max(16, (layer.scale / 100) * w);
        const ratio = img.naturalHeight / img.naturalWidth;
        const targetH = targetW * ratio;
        ctx.drawImage(img, -targetW / 2, -targetH / 2, targetW, targetH);
      }
    }

    ctx.restore();
  }
}

export async function exportProImageBlob(options: {
  sourceImg: HTMLImageElement;
  grade: ProColorGrade;
  layers: ProOverlayLayer[];
  imageCache: Map<string, HTMLImageElement>;
  format: 'image/png' | 'image/jpeg' | 'image/webp';
  quality: number;
  maxEdge: number;
}): Promise<Blob> {
  const baseCanvas = renderGradedBaseToCanvas(options.sourceImg, options.grade, options.maxEdge);
  const ctx = baseCanvas.getContext('2d');
  if (!ctx) throw new Error('Gagal menyiapkan kanvas ekspor.');
  renderOverlayLayers(ctx, baseCanvas.width, baseCanvas.height, options.layers, options.imageCache);
  return await new Promise<Blob>((resolve, reject) => {
    baseCanvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Gagal mengekspor gambar.'))),
      options.format,
      options.format === 'image/png' ? 1.0 : Math.min(1, Math.max(0.6, options.quality / 100))
    );
  });
}

export function exportProDataUrl(
  sourceImg: HTMLImageElement,
  grade: ProColorGrade,
  layers: ProOverlayLayer[],
  imageCache: Map<string, HTMLImageElement>,
  maxEdge = 2048
): string {
  const baseCanvas = renderGradedBaseToCanvas(sourceImg, grade, maxEdge);
  const ctx = baseCanvas.getContext('2d');
  if (!ctx) throw new Error('Gagal menyiapkan kanvas hasil.');
  renderOverlayLayers(ctx, baseCanvas.width, baseCanvas.height, layers, imageCache);
  return baseCanvas.toDataURL('image/png', 1.0);
}

export function computeCanvasHistogram(canvas: HTMLCanvasElement): HistogramData {
  const bins = 48;
  const luma = new Array<number>(bins).fill(0);
  const r = new Array<number>(bins).fill(0);
  const g = new Array<number>(bins).fill(0);
  const b = new Array<number>(bins).fill(0);

  const sampleW = 140;
  const sampleH = Math.max(1, Math.round((canvas.height / Math.max(1, canvas.width)) * sampleW));
  const tmp = document.createElement('canvas');
  tmp.width = sampleW;
  tmp.height = sampleH;
  const tctx = tmp.getContext('2d');
  if (!tctx) return { luma, r, g, b };
  tctx.drawImage(canvas, 0, 0, sampleW, sampleH);

  try {
    const data = tctx.getImageData(0, 0, sampleW, sampleH).data;
    for (let i = 0; i < data.length; i += 4) {
      const rv = data[i];
      const gv = data[i + 1];
      const bv = data[i + 2];
      const lv = Math.min(255, Math.round(0.299 * rv + 0.587 * gv + 0.114 * bv));
      r[Math.min(bins - 1, Math.floor((rv / 256) * bins))]++;
      g[Math.min(bins - 1, Math.floor((gv / 256) * bins))]++;
      b[Math.min(bins - 1, Math.floor((bv / 256) * bins))]++;
      luma[Math.min(bins - 1, Math.floor((lv / 256) * bins))]++;
    }
    const maxV = Math.max(1, ...luma, ...r, ...g, ...b);
    return {
      luma: luma.map((v) => v / maxV),
      r: r.map((v) => v / maxV),
      g: g.map((v) => v / maxV),
      b: b.map((v) => v / maxV),
    };
  } catch {
    return { luma, r, g, b };
  }
}

export function computeAutoEnhanceGrade(sourceImg: HTMLImageElement): ProColorGrade {
  const next = cloneGrade(DEFAULT_PRO_GRADE);
  const sW = 160;
  const sH = Math.max(1, Math.round(((sourceImg.naturalHeight || sourceImg.height) / Math.max(1, sourceImg.naturalWidth || sourceImg.width)) * sW));
  const tmp = document.createElement('canvas');
  tmp.width = sW;
  tmp.height = sH;
  const tctx = tmp.getContext('2d');
  if (!tctx) return next;
  tctx.drawImage(sourceImg, 0, 0, sW, sH);

  let data: Uint8ClampedArray;
  try {
    data = tctx.getImageData(0, 0, sW, sH).data;
  } catch {
    return next;
  }

  const lHist = new Array<number>(256).fill(0);
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sumSat = 0;
  const total = sW * sH;
  for (let i = 0; i < data.length; i += 4) {
    const rv = data[i];
    const gv = data[i + 1];
    const bv = data[i + 2];
    const lv = Math.min(255, Math.round(0.299 * rv + 0.587 * gv + 0.114 * bv));
    lHist[lv]++;
    sumR += rv;
    sumG += gv;
    sumB += bv;
    const mx = Math.max(rv, gv, bv);
    const mn = Math.min(rv, gv, bv);
    sumSat += mx > 0 ? (mx - mn) / mx : 0;
  }

  const meanL = (0.299 * sumR + 0.587 * sumG + 0.114 * sumB) / Math.max(1, total);
  const avgR = sumR / total;
  const avgG = sumG / total;
  const avgB = sumB / total;
  const avgSat = sumSat / total;

  let acc = 0;
  let p02 = 0;
  let p98 = 255;
  for (let i = 0; i < 256; i++) {
    acc += lHist[i];
    if (acc >= total * 0.02) {
      p02 = i;
      break;
    }
  }
  acc = 0;
  for (let i = 255; i >= 0; i--) {
    acc += lHist[i];
    if (acc >= total * 0.02) {
      p98 = i;
      break;
    }
  }

  next.exposure = Math.max(-55, Math.min(55, Math.round(((132 - meanL) / 132) * 48)));
  next.blacks = p02 > 18 ? Math.max(-30, -Math.round((p02 - 12) * 0.6)) : 0;
  next.whites = p98 < 238 ? Math.min(34, Math.round((245 - p98) * 0.55)) : 0;
  next.shadows = meanL < 118 ? 22 : 12;
  next.highlights = p98 > 246 ? -18 : -8;
  next.contrast = p98 - p02 < 175 ? 20 : 12;
  next.temperature = Math.max(-24, Math.min(24, Math.round((avgB - avgR) * 0.45)));
  next.tint = Math.max(-16, Math.min(16, Math.round((avgG - (avgR + avgB) * 0.5) * 0.45)));
  next.vibrance = avgSat < 0.34 ? 26 : 14;
  next.clarity = 16;
  next.dehaze = p02 > 22 ? 14 : 6;
  next.sharpen = 20;
  return next;
}

const RECIPE_KEY = 'trisuma_pro_recipes_v1';

export function loadCustomRecipes(): ProRecipe[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECIPE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ProRecipe =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as ProRecipe).id === 'string' &&
        typeof (item as ProRecipe).name === 'string' &&
        typeof (item as ProRecipe).grade === 'object'
    );
  } catch {
    return [];
  }
}

export function saveCustomRecipe(name: string, grade: ProColorGrade): ProRecipe[] {
  const existing = loadCustomRecipes();
  const next: ProRecipe[] = [
    {
      id: `rec-${Date.now()}`,
      name: name.trim() || `Resep ${existing.length + 1}`,
      createdAt: Date.now(),
      grade: cloneGrade(grade),
    },
    ...existing,
  ].slice(0, 24);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(RECIPE_KEY, JSON.stringify(next));
    } catch {
      // Abaikan bila quota penuh
    }
  }
  return next;
}

export function deleteCustomRecipe(id: string): ProRecipe[] {
  const next = loadCustomRecipes().filter((r) => r.id !== id);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(RECIPE_KEY, JSON.stringify(next));
    } catch {
      // Abaikan
    }
  }
  return next;
}

export function createDefaultTextLayer(text = 'TRISUMA STUDIO'): ProTextLayer {
  return {
    id: `txt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    kind: 'text',
    text,
    x: 0.5,
    y: 0.84,
    fontSize: 44,
    fontFamily: PRO_FONT_OPTIONS[0].value,
    fontWeight: '700',
    italic: false,
    color: '#ffffff',
    strokeColor: '#000000',
    strokeWidth: 0,
    shadowBlur: 8,
    bgColor: '#09090b',
    bgOpacity: 48,
    bgRadius: 20,
    letterSpacing: 1,
    rotation: 0,
    opacity: 96,
    blendMode: 'source-over',
    visible: true,
  };
}