import { PRO_SOUNDTRACKS } from './offline-audio-synth';

export type ExtendedTransition =
  | 'cut'
  | 'crossfade'
  | 'zoom'
  | 'flash'
  | 'slide'
  | 'wipe-left'
  | 'wipe-right'
  | 'wipe-up'
  | 'wipe-down'
  | 'iris-open'
  | 'dip-black'
  | 'dip-white'
  | 'blur-dissolve'
  | 'glitch-cut'
  | 'spin-zoom'
  | 'push-slide';

export interface TransitionOption {
  key: ExtendedTransition;
  label: string;
  category: 'Dasar' | 'Wipe' | 'Kreatif';
}

export const EXTENDED_TRANSITIONS: TransitionOption[] = [
  { key: 'cut', label: 'Cut', category: 'Dasar' },
  { key: 'crossfade', label: 'Fade', category: 'Dasar' },
  { key: 'dip-black', label: 'Dip Black', category: 'Dasar' },
  { key: 'dip-white', label: 'Dip White', category: 'Dasar' },
  { key: 'flash', label: 'Flash', category: 'Dasar' },
  { key: 'wipe-left', label: 'Wipe Kiri', category: 'Wipe' },
  { key: 'wipe-right', label: 'Wipe Kanan', category: 'Wipe' },
  { key: 'wipe-up', label: 'Wipe Atas', category: 'Wipe' },
  { key: 'wipe-down', label: 'Wipe Bawah', category: 'Wipe' },
  { key: 'push-slide', label: 'Push Slide', category: 'Wipe' },
  { key: 'slide', label: 'Slide', category: 'Kreatif' },
  { key: 'zoom', label: 'Zoom', category: 'Kreatif' },
  { key: 'spin-zoom', label: 'Spin Zoom', category: 'Kreatif' },
  { key: 'iris-open', label: 'Iris', category: 'Kreatif' },
  { key: 'blur-dissolve', label: 'Blur Mix', category: 'Kreatif' },
  { key: 'glitch-cut', label: 'Glitch Cut', category: 'Kreatif' },
];

export type VideoFxId =
  | 'glitch'
  | 'rgb-split'
  | 'vhs'
  | 'shake'
  | 'beat-pulse'
  | 'mirror-x'
  | 'mirror-y'
  | 'kaleidoscope'
  | 'light-leak'
  | 'bloom'
  | 'letterbox'
  | 'dust'
  | 'rain'
  | 'snow'
  | 'bokeh'
  | 'sparks'
  | 'spotlight'
  | 'tilt-shift'
  | 'duotone'
  | 'thermal'
  | 'invert'
  | 'pixelate';

export interface VideoFxCatalogItem {
  id: VideoFxId;
  label: string;
  category: 'Kamera' | 'Atmosfer' | 'Optik';
  defaultIntensity: number;
  defaultColor?: string;
}

export const FX_CATALOG: VideoFxCatalogItem[] = [
  { id: 'glitch', label: 'Glitch Cut', category: 'Kamera', defaultIntensity: 55 },
  { id: 'rgb-split', label: 'RGB Split', category: 'Kamera', defaultIntensity: 45 },
  { id: 'vhs', label: 'VHS Retro', category: 'Kamera', defaultIntensity: 60 },
  { id: 'shake', label: 'Handheld Shake', category: 'Kamera', defaultIntensity: 40 },
  { id: 'beat-pulse', label: 'Beat Pulse', category: 'Kamera', defaultIntensity: 50 },
  { id: 'mirror-x', label: 'Mirror Kiri-Kanan', category: 'Kamera', defaultIntensity: 100 },
  { id: 'mirror-y', label: 'Mirror Atas-Bawah', category: 'Kamera', defaultIntensity: 100 },
  { id: 'kaleidoscope', label: 'Kaleidoscope 4x', category: 'Kamera', defaultIntensity: 100 },
  { id: 'light-leak', label: 'Light Leak', category: 'Atmosfer', defaultIntensity: 65, defaultColor: '#ff9e44' },
  { id: 'bloom', label: 'Dreamy Glow', category: 'Atmosfer', defaultIntensity: 45 },
  { id: 'letterbox', label: 'Cinema Bars', category: 'Atmosfer', defaultIntensity: 60 },
  { id: 'dust', label: 'Debu Film', category: 'Atmosfer', defaultIntensity: 50 },
  { id: 'rain', label: 'Hujan', category: 'Atmosfer', defaultIntensity: 60 },
  { id: 'snow', label: 'Salju', category: 'Atmosfer', defaultIntensity: 60 },
  { id: 'bokeh', label: 'Bokeh Apung', category: 'Atmosfer', defaultIntensity: 55, defaultColor: '#fbbf24' },
  { id: 'sparks', label: 'Percikan Api', category: 'Atmosfer', defaultIntensity: 60, defaultColor: '#f97316' },
  { id: 'spotlight', label: 'Spotlight', category: 'Optik', defaultIntensity: 65 },
  { id: 'tilt-shift', label: 'Tilt-Shift Blur', category: 'Optik', defaultIntensity: 50 },
  { id: 'duotone', label: 'Duotone', category: 'Optik', defaultIntensity: 70, defaultColor: '#06b6d4' },
  { id: 'thermal', label: 'Thermal Cam', category: 'Optik', defaultIntensity: 85 },
  { id: 'invert', label: 'Negatif Invert', category: 'Optik', defaultIntensity: 100 },
  { id: 'pixelate', label: 'Pixelate Sensor', category: 'Optik', defaultIntensity: 45 },
];

export interface VideoFxLayer {
  id: string;
  fx: VideoFxId;
  enabled: boolean;
  intensity: number; // 0..100
  startSec: number;
  endSec: number;
  color?: string;
}

export interface LocalAudioTrack {
  id: string;
  name: string;
  url: string;
  durationSec: number;
  startSec: number;
  trimStart: number;
  trimEnd: number;
  volume: number; // 0..150
  fadeIn: number; // seconds
  fadeOut: number; // seconds
  loop: boolean;
  muted: boolean;
  isVoiceover?: boolean;
  waveform: number[];
}

export interface ImageOverlayLayer {
  id: string;
  name: string;
  url: string;
  startSec: number;
  endSec: number;
  x: number; // 0..1
  y: number; // 0..1
  scale: number; // 0.1..2.0
  opacity: number; // 0..100
  rotate: number; // deg
}

export type AdvancedOverlayAnim =
  | 'none'
  | 'fade'
  | 'pop'
  | 'slide-up'
  | 'typewriter'
  | 'bounce'
  | 'neon'
  | 'glitch'
  | 'zoom-in';

export interface SrtCue {
  startSec: number;
  endSec: number;
  text: string;
}

export type ExportResolutionPreset = '480p' | '720p' | '1080p';

export function getScaledDimensions(
  baseW: number,
  baseH: number,
  preset: ExportResolutionPreset
): { w: number; h: number } {
  const targetShort = preset === '480p' ? 480 : preset === '1080p' ? 1080 : 720;
  const currentShort = Math.min(baseW, baseH);
  const scale = currentShort > 0 ? targetShort / currentShort : 1;
  const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);
  return {
    w: even(baseW * scale),
    h: even(baseH * scale),
  };
}

function getAudioCtxCtor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return w.AudioContext || w.webkitAudioContext || null;
}

function seededRand(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export async function decodeLocalAudioMeta(
  source: File | Blob,
  barCount = 80
): Promise<{ durationSec: number; waveform: number[] }> {
  const fallback = {
    durationSec: 10,
    waveform: Array.from({ length: barCount }, (_, i) => 0.25 + Math.abs(Math.sin(i * 0.4)) * 0.55),
  };
  const Ctor = getAudioCtxCtor();
  if (!Ctor) return fallback;

  let ctx: AudioContext | null = null;
  try {
    const ab = await source.arrayBuffer();
    ctx = new Ctor();
    const audioBuf = await ctx.decodeAudioData(ab.slice(0));
    const channel = audioBuf.getChannelData(0);
    const blockSize = Math.max(1, Math.floor(channel.length / barCount));
    const rawBars: number[] = [];
    let maxPeak = 0.01;
    for (let i = 0; i < barCount; i++) {
      const start = i * blockSize;
      const end = Math.min(channel.length, start + blockSize);
      let peak = 0;
      const step = Math.max(1, Math.floor((end - start) / 64));
      for (let j = start; j < end; j += step) {
        const amp = Math.abs(channel[j]);
        if (amp > peak) peak = amp;
      }
      rawBars.push(peak);
      if (peak > maxPeak) maxPeak = peak;
    }
    return {
      durationSec: Math.max(0.5, Number(audioBuf.duration.toFixed(2))),
      waveform: rawBars.map((v) => Math.max(0.1, Math.min(1, v / maxPeak))),
    };
  } catch {
    return fallback;
  } finally {
    if (ctx && ctx.state !== 'closed') {
      try {
        await ctx.close();
      } catch {
        // ignore close error
      }
    }
  }
}

export interface VoiceRecorderSession {
  stop: () => Promise<Blob | null>;
  cancel: () => void;
}

export async function startVoiceRecorder(): Promise<VoiceRecorderSession> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new Error('Browser tidak mendukung akses mikrofon (getUserMedia).');
  }
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
  const mimeType =
    typeof MediaRecorder !== 'undefined'
      ? mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? ''
      : '';
  const chunks: Blob[] = [];
  const recorder = mimeType
    ? new MediaRecorder(stream, { mimeType })
    : new MediaRecorder(stream);

  const stopTracks = () => {
    for (const tr of stream.getTracks()) {
      try {
        tr.stop();
      } catch {
        // ignore
      }
    }
  };

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };
  recorder.start(150);

  return {
    stop: () =>
      new Promise<Blob | null>((resolve) => {
        if (recorder.state === 'inactive') {
          stopTracks();
          resolve(chunks.length > 0 ? new Blob(chunks, { type: mimeType || 'audio/webm' }) : null);
          return;
        }
        recorder.onstop = () => {
          stopTracks();
          if (chunks.length === 0) {
            resolve(null);
            return;
          }
          resolve(new Blob(chunks, { type: mimeType || 'audio/webm' }));
        };
        recorder.stop();
      }),
    cancel: () => {
      try {
        if (recorder.state !== 'inactive') recorder.stop();
      } catch {
        // ignore
      }
      stopTracks();
    },
  };
}

// Persistent singleton AudioContext & WeakMap cache so multiple exports never throw InvalidStateError
let sharedAudioCtx: AudioContext | null = null;
const videoSourceCache = new WeakMap<
  HTMLVideoElement,
  { source: MediaElementAudioSourceNode; gain: GainNode }
>();

function getSharedAudioContext(): AudioContext | null {
  const Ctor = getAudioCtxCtor();
  if (!Ctor) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    try {
      sharedAudioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export interface ExportAudioMixerHandle {
  stream: MediaStream | null;
  warnings: string[];
  stop: () => void;
}

export async function createExportAudioMixer(params: {
  videoElements: HTMLVideoElement[];
  localTracks: LocalAudioTrack[];
  soundtrackId: string;
  synthVolumePct: number;
  synthMuted: boolean;
  totalDurationSec: number;
}): Promise<ExportAudioMixerHandle> {
  const warnings: string[] = [];
  const ctx = getSharedAudioContext();
  if (!ctx || typeof ctx.createMediaStreamDestination !== 'function') {
    return { stream: null, warnings: ['Web Audio API tidak tersedia untuk mixing.'], stop: () => {} };
  }

  const dest = ctx.createMediaStreamDestination();
  const cleanupFns: Array<() => void> = [];

  // 1. Mix audio asli dari setiap elemen <video> yang aktif (WeakMap safe)
  for (const vid of params.videoElements) {
    try {
      let cached = videoSourceCache.get(vid);
      if (!cached) {
        const source = ctx.createMediaElementSource(vid);
        const gain = ctx.createGain();
        gain.gain.value = 1;
        source.connect(gain);
        gain.connect(ctx.destination);
        cached = { source, gain };
        videoSourceCache.set(vid, cached);
      }
      const nodeGain = cached.gain;
      nodeGain.connect(dest);
      cleanupFns.push(() => {
        try {
          nodeGain.disconnect(dest);
        } catch {
          // ignore
        }
      });
    } catch (err) {
      warnings.push(
        `Audio klip video dilewati (${err instanceof Error ? err.message : 'CORS/state'}).`
      );
    }
  }

  // 2. Mix semua LocalAudioTrack (musik lokal & rekam voiceover)
  const baseNow = ctx.currentTime + 0.05;
  for (const track of params.localTracks) {
    if (track.muted || track.volume <= 0) continue;
    const playLen = Math.max(0.1, track.trimEnd - track.trimStart);
    if (track.startSec >= params.totalDurationSec) continue;
    try {
      const resp = await fetch(track.url);
      const ab = await resp.arrayBuffer();
      const buf = await ctx.decodeAudioData(ab.slice(0));
      const src = ctx.createBufferSource();
      src.buffer = buf;

      const gain = ctx.createGain();
      const targetVol = Math.max(0, Math.min(1.5, track.volume / 100));
      const startAt = baseNow + Math.max(0, track.startSec);
      const maxWindow = Math.max(0.1, params.totalDurationSec - track.startSec);
      const actualDur = track.loop ? maxWindow : Math.min(playLen, maxWindow);

      if (track.loop) {
        src.loop = true;
        src.loopStart = Math.max(0, Math.min(buf.duration - 0.1, track.trimStart));
        src.loopEnd = Math.max(src.loopStart + 0.1, Math.min(buf.duration, track.trimEnd));
      }

      if (track.fadeIn > 0) {
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.linearRampToValueAtTime(targetVol, startAt + Math.min(track.fadeIn, actualDur * 0.5));
      } else {
        gain.gain.setValueAtTime(targetVol, startAt);
      }
      if (track.fadeOut > 0) {
        const foStart = Math.max(startAt + 0.05, startAt + actualDur - track.fadeOut);
        gain.gain.setValueAtTime(targetVol, foStart);
        gain.gain.linearRampToValueAtTime(0.0001, startAt + actualDur);
      }

      src.connect(gain);
      gain.connect(dest);
      gain.connect(ctx.destination);
      const safeOffset = Math.max(0, Math.min(buf.duration - 0.05, track.trimStart));
      src.start(startAt, safeOffset, actualDur);

      cleanupFns.push(() => {
        try {
          src.stop();
          src.disconnect();
          gain.disconnect();
        } catch {
          // ignore
        }
      });
    } catch {
      warnings.push(`Audio lokal "${track.name}" gagal di-decode saat export.`);
    }
  }

  // 3. Mix soundtrack synth prosedural bila aktif
  if (!params.synthMuted && params.soundtrackId !== 'none' && params.synthVolumePct > 0) {
    const def = PRO_SOUNDTRACKS.find((t) => t.id === params.soundtrackId);
    if (def && def.chords.length > 0) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = def.filterHz;
      const master = ctx.createGain();
      master.gain.value = Math.max(0, Math.min(1, params.synthVolumePct / 100)) * 0.2;
      filter.connect(master);
      master.connect(dest);
      master.connect(ctx.destination);

      let stopped = false;
      let idx = 0;
      const chordMs = Math.max(1600, Math.round((60 / def.bpm) * 4000));
      const chordSec = chordMs / 1000;
      const playChord = () => {
        if (stopped || ctx.state === 'closed') return;
        const notes = def.chords[idx % def.chords.length];
        idx++;
        const now = ctx.currentTime;
        for (let i = 0; i < notes.length; i++) {
          const osc = ctx.createOscillator();
          const ng = ctx.createGain();
          osc.type = def.wave;
          osc.frequency.setValueAtTime(notes[i], now);
          osc.detune.setValueAtTime((i - 1.5) * 4, now);
          const peak = 0.28 / notes.length;
          ng.gain.setValueAtTime(0.0001, now);
          ng.gain.linearRampToValueAtTime(peak, now + 0.35);
          ng.gain.setValueAtTime(peak * 0.85, now + Math.max(0.45, chordSec - 0.55));
          ng.gain.exponentialRampToValueAtTime(0.0001, now + chordSec + 0.15);
          osc.connect(ng);
          ng.connect(filter);
          osc.start(now);
          osc.stop(now + chordSec + 0.2);
        }
      };
      playChord();
      const iv = window.setInterval(playChord, chordMs);
      cleanupFns.push(() => {
        stopped = true;
        window.clearInterval(iv);
        try {
          master.disconnect();
          filter.disconnect();
        } catch {
          // ignore
        }
      });
    }
  }

  return {
    stream: dest.stream,
    warnings,
    stop: () => {
      for (const fn of cleanupFns) fn();
    },
  };
}

// Reusable scratch canvas for pixel/copy FX (prevents GC stutter on Yoga 260)
let scratchCanvas: HTMLCanvasElement | null = null;
function getScratch(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (!scratchCanvas) scratchCanvas = document.createElement('canvas');
  if (scratchCanvas.width !== w || scratchCanvas.height !== h) {
    scratchCanvas.width = w;
    scratchCanvas.height = h;
  }
  return scratchCanvas;
}

export function applyVideoFxStack(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  timeSec: number,
  layers: VideoFxLayer[]
): void {
  const active = layers.filter(
    (l) => l.enabled && l.intensity > 0 && timeSec >= l.startSec && timeSec <= l.endSec
  );
  if (active.length === 0) return;

  const frameSeed = Math.floor(timeSec * 24);
  const rand = seededRand(frameSeed * 7919 + 13);

  for (const layer of active) {
    const k = Math.max(0, Math.min(1, layer.intensity / 100));
    const fx = layer.fx;

    if (fx === 'mirror-x') {
      const sc = getScratch(w, h);
      const sctx = sc?.getContext('2d');
      if (sc && sctx) {
        sctx.clearRect(0, 0, w, h);
        sctx.drawImage(ctx.canvas, 0, 0);
        ctx.save();
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(sc, 0, 0, w / 2, h, 0, 0, w / 2, h);
        ctx.restore();
      }
    } else if (fx === 'mirror-y') {
      const sc = getScratch(w, h);
      const sctx = sc?.getContext('2d');
      if (sc && sctx) {
        sctx.clearRect(0, 0, w, h);
        sctx.drawImage(ctx.canvas, 0, 0);
        ctx.save();
        ctx.translate(0, h);
        ctx.scale(1, -1);
        ctx.drawImage(sc, 0, 0, w, h / 2, 0, 0, w, h / 2);
        ctx.restore();
      }
    } else if (fx === 'kaleidoscope') {
      const sc = getScratch(w, h);
      const sctx = sc?.getContext('2d');
      if (sc && sctx) {
        sctx.clearRect(0, 0, w, h);
        sctx.drawImage(ctx.canvas, 0, 0);
        const hw = w / 2;
        const hh = h / 2;
        ctx.save();
        ctx.drawImage(sc, 0, 0, hw, hh, 0, 0, hw, hh);
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(sc, 0, 0, hw, hh, 0, 0, hw, hh);
        ctx.restore();
        ctx.save();
        ctx.translate(0, h);
        ctx.scale(1, -1);
        ctx.drawImage(sc, 0, 0, hw, hh, 0, 0, hw, hh);
        ctx.restore();
        ctx.save();
        ctx.translate(w, h);
        ctx.scale(-1, -1);
        ctx.drawImage(sc, 0, 0, hw, hh, 0, 0, hw, hh);
        ctx.restore();
      }
    } else if (fx === 'shake' || fx === 'beat-pulse') {
      const sc = getScratch(w, h);
      const sctx = sc?.getContext('2d');
      if (sc && sctx) {
        sctx.clearRect(0, 0, w, h);
        sctx.drawImage(ctx.canvas, 0, 0);
        ctx.save();
        if (fx === 'shake') {
          const amp = k * Math.min(w, h) * 0.024;
          const dx = (Math.sin(timeSec * 29) * 0.6 + (rand() - 0.5) * 0.8) * amp;
          const dy = (Math.cos(timeSec * 37) * 0.6 + (rand() - 0.5) * 0.8) * amp;
          const scale = 1.05 + k * 0.03;
          ctx.translate(w / 2 + dx, h / 2 + dy);
          ctx.scale(scale, scale);
          ctx.drawImage(sc, -w / 2, -h / 2);
        } else {
          const beat = Math.pow(Math.abs(Math.sin(timeSec * Math.PI * 2)), 4);
          const scale = 1 + beat * k * 0.09;
          ctx.translate(w / 2, h / 2);
          ctx.scale(scale, scale);
          ctx.drawImage(sc, -w / 2, -h / 2);
        }
        ctx.restore();
      }
    } else if (fx === 'rgb-split' || fx === 'glitch') {
      const sc = getScratch(w, h);
      const sctx = sc?.getContext('2d');
      if (sc && sctx) {
        sctx.clearRect(0, 0, w, h);
        sctx.drawImage(ctx.canvas, 0, 0);
        const shift = Math.round((fx === 'glitch' ? 14 : 9) * k * (0.4 + rand() * 0.8));
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = 0.28 * k + 0.12;
        ctx.drawImage(sc, shift, 0);
        ctx.drawImage(sc, -shift, 0);
        ctx.restore();
        if (fx === 'glitch') {
          const slices = 4 + Math.floor(k * 7);
          for (let i = 0; i < slices; i++) {
            const sy = Math.floor(rand() * h);
            const sh = Math.max(4, Math.floor(rand() * (h * 0.07)));
            const dx = Math.floor((rand() - 0.5) * w * 0.12 * k);
            ctx.drawImage(sc, 0, sy, w, sh, dx, sy, w, sh);
            if (rand() > 0.6) {
              ctx.fillStyle = rand() > 0.5 ? `rgba(0,255,255,${0.14 * k})` : `rgba(255,0,128,${0.14 * k})`;
              ctx.fillRect(0, sy, w, Math.max(2, Math.floor(sh * 0.25)));
            }
          }
        }
      }
    } else if (fx === 'pixelate') {
      const block = Math.max(2, Math.round(4 + k * 28));
      const pw = Math.max(12, Math.floor(w / block));
      const ph = Math.max(12, Math.floor(h / block));
      const sc = getScratch(pw, ph);
      const sctx = sc?.getContext('2d');
      if (sc && sctx) {
        sctx.imageSmoothingEnabled = false;
        sctx.drawImage(ctx.canvas, 0, 0, pw, ph);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(sc, 0, 0, pw, ph, 0, 0, w, h);
        ctx.restore();
      }
    } else if (fx === 'bloom') {
      const sc = getScratch(Math.max(16, Math.floor(w / 2)), Math.max(16, Math.floor(h / 2)));
      const sctx = sc?.getContext('2d');
      if (sc && sctx) {
        sctx.clearRect(0, 0, sc.width, sc.height);
        sctx.filter = `blur(${Math.max(2, Math.round(k * 12))}px) brightness(115%)`;
        sctx.drawImage(ctx.canvas, 0, 0, sc.width, sc.height);
        sctx.filter = 'none';
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = 0.48 * k;
        ctx.drawImage(sc, 0, 0, w, h);
        ctx.restore();
      }
    } else if (fx === 'tilt-shift') {
      const sc = getScratch(Math.max(16, Math.floor(w / 2)), Math.max(16, Math.floor(h / 2)));
      const sctx = sc?.getContext('2d');
      if (sc && sctx) {
        sctx.clearRect(0, 0, sc.width, sc.height);
        sctx.filter = `blur(${Math.max(2, Math.round(k * 9))}px)`;
        sctx.drawImage(ctx.canvas, 0, 0, sc.width, sc.height);
        sctx.filter = 'none';
        const bandH = Math.round(h * 0.28);
        ctx.save();
        ctx.drawImage(sc, 0, 0, sc.width, Math.round(sc.height * 0.28), 0, 0, w, bandH);
        ctx.drawImage(
          sc,
          0,
          Math.round(sc.height * 0.72),
          sc.width,
          Math.round(sc.height * 0.28),
          0,
          h - bandH,
          w,
          bandH
        );
        ctx.restore();
      }
    } else if (fx === 'vhs') {
      ctx.save();
      ctx.fillStyle = `rgba(0,0,0,${0.18 * k})`;
      for (let y = 0; y < h; y += 4) {
        ctx.fillRect(0, y, w, 1.5);
      }
      const barY = ((timeSec * 90) % (h + 60)) - 30;
      ctx.fillStyle = `rgba(255,255,255,${0.14 * k})`;
      ctx.fillRect(0, barY, w, 14);
      const fs = Math.max(14, Math.round(h * 0.032));
      ctx.font = `700 ${fs}px ui-monospace, monospace`;
      ctx.fillStyle = `rgba(255,255,255,${0.75 * k})`;
      ctx.textAlign = 'left';
      ctx.fillText(`PLAY ▶  ${timeSec.toFixed(1)}s`, Math.round(w * 0.04), Math.round(h * 0.08));
      ctx.restore();
    } else if (fx === 'light-leak') {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const lx = (0.15 + Math.sin(timeSec * 0.8) * 0.25) * w;
      const ly = (0.2 + Math.cos(timeSec * 0.6) * 0.15) * h;
      const r = Math.hypot(w, h) * 0.55;
      const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, r);
      const tint = layer.color || '#ff9e44';
      g.addColorStop(0, tint);
      g.addColorStop(0.5, 'rgba(255,90,120,0.35)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.55 * k;
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    } else if (fx === 'letterbox') {
      const barH = Math.round(h * 0.14 * k);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, barH);
      ctx.fillRect(0, h - barH, w, barH);
    } else if (fx === 'spotlight') {
      const r = Math.hypot(w, h) * (0.58 - k * 0.2);
      const g = ctx.createRadialGradient(w / 2, h / 2, r * 0.25, w / 2, h / 2, r);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, `rgba(0,0,0,${0.78 * k})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (fx === 'duotone') {
      ctx.save();
      ctx.globalCompositeOperation = 'color';
      ctx.globalAlpha = k * 0.78;
      ctx.fillStyle = layer.color || '#06b6d4';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    } else if (fx === 'thermal') {
      const sc = getScratch(w, h);
      const sctx = sc?.getContext('2d');
      if (sc && sctx) {
        sctx.clearRect(0, 0, w, h);
        sctx.filter = `invert(${Math.round(k * 90)}%) hue-rotate(190deg) saturate(260%) contrast(135%)`;
        sctx.drawImage(ctx.canvas, 0, 0);
        sctx.filter = 'none';
        ctx.drawImage(sc, 0, 0);
      }
    } else if (fx === 'invert') {
      const sc = getScratch(w, h);
      const sctx = sc?.getContext('2d');
      if (sc && sctx) {
        sctx.clearRect(0, 0, w, h);
        sctx.filter = `invert(${Math.round(k * 100)}%)`;
        sctx.drawImage(ctx.canvas, 0, 0);
        sctx.filter = 'none';
        ctx.drawImage(sc, 0, 0);
      }
    } else if (fx === 'rain') {
      ctx.save();
      ctx.strokeStyle = `rgba(210,235,255,${0.55 * k})`;
      ctx.lineWidth = Math.max(1, w / 640);
      const count = Math.round(45 + k * 90);
      const pRand = seededRand(2026);
      for (let i = 0; i < count; i++) {
        const bx = pRand() * w;
        const speed = 380 + pRand() * 320;
        const y = (pRand() * h + timeSec * speed) % (h + 40) - 20;
        const x = (bx + y * 0.14) % w;
        const len = 14 + pRand() * 18;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + len * 0.2, y + len);
        ctx.stroke();
      }
      ctx.restore();
    } else if (fx === 'snow') {
      ctx.save();
      ctx.fillStyle = `rgba(255,255,255,${0.78 * k})`;
      const count = Math.round(35 + k * 75);
      const pRand = seededRand(4049);
      for (let i = 0; i < count; i++) {
        const bx = pRand() * w;
        const speed = 35 + pRand() * 75;
        const y = (pRand() * h + timeSec * speed) % (h + 16) - 8;
        const x = bx + Math.sin(timeSec * 1.4 + i) * 18;
        const r = 1.5 + pRand() * 3.8;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (fx === 'bokeh' || fx === 'sparks') {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const count = Math.round(14 + k * (fx === 'sparks' ? 38 : 22));
      const pRand = seededRand(fx === 'sparks' ? 8081 : 5053);
      for (let i = 0; i < count; i++) {
        const bx = pRand() * w;
        const speed = fx === 'sparks' ? 90 + pRand() * 150 : 18 + pRand() * 32;
        const y = (h + 30 - ((pRand() * h + timeSec * speed) % (h + 60)));
        const x = bx + Math.sin(timeSec * 1.8 + i * 2.1) * (fx === 'sparks' ? 28 : 16);
        const r = fx === 'sparks' ? 2 + pRand() * 4 : Math.max(10, (0.018 + pRand() * 0.04) * Math.min(w, h));
        ctx.fillStyle = layer.color || (fx === 'sparks' ? '#f97316' : '#fbbf24');
        ctx.globalAlpha = (fx === 'sparks' ? 0.85 : 0.25) * k * (0.45 + 0.55 * Math.sin(timeSec * 3 + i));
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (fx === 'dust') {
      ctx.save();
      ctx.fillStyle = `rgba(255,244,214,${0.48 * k})`;
      const dots = Math.round(12 + k * 25);
      for (let i = 0; i < dots; i++) {
        ctx.fillRect(rand() * w, rand() * h, 1.5 + rand() * 2, 1.5 + rand() * 2);
      }
      if (rand() > 0.55) {
        ctx.strokeStyle = `rgba(255,255,255,${0.25 * k})`;
        ctx.lineWidth = 1;
        const sx = rand() * w;
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx + (rand() - 0.5) * 14, h);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

export function renderTransitionOverlay(params: {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  transition: ExtendedTransition;
  tNorm: number; // 0..1
  drawPrev: (alpha: number, scale?: number, tx?: number, ty?: number, rotDeg?: number, blurPx?: number) => void;
  drawCurr: (alpha: number, scale?: number, tx?: number, ty?: number, rotDeg?: number, blurPx?: number) => void;
}): void {
  const { ctx, w, h, transition, tNorm, drawPrev, drawCurr } = params;
  const p = Math.max(0, Math.min(1, tNorm));
  const ease = p * p * (3 - 2 * p);

  switch (transition) {
    case 'crossfade':
      drawPrev(1);
      drawCurr(ease);
      break;
    case 'dip-black':
      if (p < 0.5) drawPrev(1 - p * 2);
      else drawCurr((p - 0.5) * 2);
      break;
    case 'dip-white':
      if (p < 0.5) drawPrev(1);
      else drawCurr(1);
      ctx.fillStyle = `rgba(255,255,255,${p < 0.5 ? p * 2 : (1 - p) * 2})`;
      ctx.fillRect(0, 0, w, h);
      break;
    case 'flash':
      drawCurr(1);
      ctx.fillStyle = `rgba(255,255,255,${Math.max(0, 1 - p * 1.45) * 0.9})`;
      ctx.fillRect(0, 0, w, h);
      break;
    case 'zoom':
      drawPrev(1 - ease, 1 + ease * 0.16);
      drawCurr(ease, 1.24 - ease * 0.24);
      break;
    case 'spin-zoom':
      drawPrev(1 - ease, 1 + ease * 0.2, 0, 0, ease * 20);
      drawCurr(ease, 0.72 + ease * 0.28, 0, 0, -(1 - ease) * 24);
      break;
    case 'slide':
    case 'push-slide':
      drawPrev(1, 1, -w * ease);
      drawCurr(1, 1, w * (1 - ease));
      break;
    case 'wipe-left':
    case 'wipe-right':
    case 'wipe-up':
    case 'wipe-down': {
      drawPrev(1);
      ctx.save();
      ctx.beginPath();
      if (transition === 'wipe-left') ctx.rect(w * (1 - ease), 0, w * ease, h);
      else if (transition === 'wipe-right') ctx.rect(0, 0, w * ease, h);
      else if (transition === 'wipe-up') ctx.rect(0, h * (1 - ease), w, h * ease);
      else ctx.rect(0, 0, w, h * ease);
      ctx.clip();
      drawCurr(1);
      ctx.restore();
      break;
    }
    case 'iris-open': {
      drawPrev(1);
      ctx.save();
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, Math.hypot(w, h) * 0.55 * ease, 0, Math.PI * 2);
      ctx.clip();
      drawCurr(1);
      ctx.restore();
      break;
    }
    case 'blur-dissolve': {
      const b = Math.sin(p * Math.PI) * 14;
      drawPrev(1 - ease, 1.03, 0, 0, 0, b);
      drawCurr(ease, 1.03, 0, 0, 0, b);
      break;
    }
    case 'glitch-cut': {
      if (p < 0.5) drawPrev(1);
      else drawCurr(1);
      const r = seededRand(Math.floor(p * 18) + 99);
      ctx.fillStyle = r() > 0.5 ? `rgba(0,255,255,${0.35 * (1 - p)})` : `rgba(255,0,128,${0.35 * (1 - p)})`;
      ctx.fillRect(0, r() * h * 0.7, w, h * 0.12);
      break;
    }
    default:
      drawCurr(1);
  }
}

export function getAnimatedTextTransform(params: {
  text: string;
  animation: AdvancedOverlayAnim;
  localSec: number;
  durSec: number;
  scaleRef: number;
}): { displayText: string; alpha: number; yOff: number; scale: number; glow: boolean; jitterX: number } {
  const { text, animation, localSec, durSec, scaleRef } = params;
  let displayText = text;
  let alpha = 1;
  let yOff = 0;
  let scale = 1;
  let glow = false;
  let jitterX = 0;

  if (animation === 'fade') {
    if (localSec < 0.35) alpha = localSec / 0.35;
    else if (durSec - localSec < 0.35) alpha = (durSec - localSec) / 0.35;
  } else if (animation === 'pop') {
    if (localSec < 0.28) {
      const p = localSec / 0.28;
      scale = 0.6 + p * 0.45 - Math.max(0, p - 0.7) * 0.16;
      alpha = p;
    }
  } else if (animation === 'slide-up') {
    if (localSec < 0.35) {
      const p = localSec / 0.35;
      yOff = (1 - p) * 28 * scaleRef;
      alpha = p;
    }
  } else if (animation === 'typewriter') {
    const revealDur = Math.min(durSec * 0.7, Math.max(0.6, text.length * 0.065));
    const count = Math.max(1, Math.min(text.length, Math.ceil((localSec / revealDur) * text.length)));
    displayText = text.slice(0, count);
  } else if (animation === 'bounce') {
    if (localSec < 0.6) {
      const p = localSec / 0.6;
      yOff = -Math.abs(Math.sin(p * Math.PI * 2.5)) * (1 - p) * 32 * scaleRef;
    }
  } else if (animation === 'neon') {
    glow = true;
    alpha = 0.78 + Math.sin(localSec * 12) * 0.22;
  } else if (animation === 'glitch') {
    const r = seededRand(Math.floor(localSec * 20) + 7);
    if (r() > 0.65) jitterX = (r() - 0.5) * 14 * scaleRef;
  } else if (animation === 'zoom-in') {
    if (localSec < 0.45) {
      const p = localSec / 0.45;
      scale = 1.4 - p * 0.4;
      alpha = p;
    }
  }
  return {
    displayText,
    alpha: Math.max(0, Math.min(1, alpha)),
    yOff,
    scale,
    glow,
    jitterX,
  };
}

function parseSrtTime(raw: string): number {
  const m = raw.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
  if (!m) return 0;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4]) / 1000;
}

function formatSrtTime(sec: number): string {
  const s = Math.max(0, sec);
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = Math.floor(s % 60);
  const ms = Math.round((s % 1) * 1000);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
}

export function parseSrt(content: string): SrtCue[] {
  const blocks = content.replace(/\r\n/g, '\n').trim().split(/\n{2,}/);
  const cues: SrtCue[] = [];
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const timeIdx = lines.findIndex((l) => l.includes('-->'));
    if (timeIdx === -1) continue;
    const [a, b] = lines[timeIdx].split('-->');
    const text = lines.slice(timeIdx + 1).join('\n').trim();
    if (!text) continue;
    const startSec = parseSrtTime(a);
    const endSec = Math.max(startSec + 0.5, parseSrtTime(b));
    cues.push({ startSec, endSec, text });
  }
  return cues;
}

export function formatSrt(cues: SrtCue[]): string {
  return cues
    .filter((c) => c.text.trim())
    .map((c, idx) => `${idx + 1}\n${formatSrtTime(c.startSec)} --> ${formatSrtTime(c.endSec)}\n${c.text.trim()}`)
    .join('\n\n');
}