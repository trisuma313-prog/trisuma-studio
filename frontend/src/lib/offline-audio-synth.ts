export interface SoundtrackDef {
  id: string;
  title: string;
  mood: string;
  bpm: number;
  accent: string;
  chords: number[][];
  wave: OscillatorType;
  filterHz: number;
}

export const PRO_SOUNDTRACKS: SoundtrackDef[] = [
  {
    id: 'none',
    title: 'Tanpa Musik',
    mood: 'Audio asli klip saja',
    bpm: 0,
    accent: '#71717a',
    chords: [],
    wave: 'sine',
    filterHz: 800,
  },
  {
    id: 'sunset-lofi',
    title: 'Sunset Lo-Fi',
    mood: 'Santai, hangat & estetik',
    bpm: 78,
    accent: '#f59e0b',
    chords: [
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 392.0],
      [164.81, 196.0, 246.94, 293.66],
    ],
    wave: 'triangle',
    filterHz: 680,
  },
  {
    id: 'cinematic-rise',
    title: 'Cinematic Rise',
    mood: 'Epik, dalam & dramatis',
    bpm: 64,
    accent: '#06b6d4',
    chords: [
      [130.81, 196.0, 261.63, 311.13],
      [116.54, 174.61, 233.08, 293.66],
      [103.83, 155.56, 207.65, 261.63],
      [98.0, 146.83, 196.0, 246.94],
    ],
    wave: 'sawtooth',
    filterHz: 460,
  },
  {
    id: 'acoustic-day',
    title: 'Acoustic Morning',
    mood: 'Ceria, ringan & natural',
    bpm: 96,
    accent: '#10b981',
    chords: [
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ],
    wave: 'sine',
    filterHz: 1100,
  },
  {
    id: 'night-synth',
    title: 'Night Drive Synth',
    mood: 'Modern, neon & ritmis',
    bpm: 108,
    accent: '#a855f7',
    chords: [
      [146.83, 220.0, 261.63, 349.23],
      [116.54, 174.61, 233.08, 293.66],
      [130.81, 196.0, 261.63, 329.63],
      [110.0, 164.81, 220.0, 261.63],
    ],
    wave: 'sawtooth',
    filterHz: 620,
  },
  {
    id: 'ambient-focus',
    title: 'Ambient Focus',
    mood: 'Lembut, bersih & tenang',
    bpm: 56,
    accent: '#38bdf8',
    chords: [
      [196.0, 246.94, 293.66, 369.99],
      [164.81, 246.94, 329.63, 392.0],
      [146.83, 220.0, 293.66, 369.99],
      [130.81, 196.0, 261.63, 329.63],
    ],
    wave: 'sine',
    filterHz: 540,
  },
];

export interface ActiveAudioEngine {
  setVolume: (volPct: number) => void;
  setMuted: (muted: boolean) => void;
  stop: () => void;
  stream: MediaStream | null;
}

export function generateWaveformBars(seed: string, count: number): number[] {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  }
  const bars: number[] = [];
  for (let i = 0; i < count; i++) {
    h = Math.imul(h ^ (i * 37 + 17), 16777619);
    const val = ((h >>> 0) % 100) / 100;
    const wave = 0.25 + Math.sin(i * 0.45) * 0.2 + val * 0.55;
    bars.push(Math.max(0.14, Math.min(1, wave)));
  }
  return bars;
}

export function startProceduralSoundtrack(
  trackId: string,
  volumePct: number,
  muted: boolean,
  captureStream: boolean
): ActiveAudioEngine | null {
  if (typeof window === 'undefined' || trackId === 'none') return null;
  const def = PRO_SOUNDTRACKS.find((t) => t.id === trackId);
  if (!def || def.chords.length === 0) return null;

  const AudioCtxCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtxCtor) return null;

  let ctx: AudioContext;
  try {
    ctx = new AudioCtxCtor();
  } catch {
    return null;
  }

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = def.filterHz;

  const master = ctx.createGain();
  const safeVol = (v: number) => Math.max(0, Math.min(1, v / 100)) * 0.22;
  master.gain.value = muted ? 0 : safeVol(volumePct);

  filter.connect(master);
  master.connect(ctx.destination);

  let stream: MediaStream | null = null;
  if (captureStream && typeof ctx.createMediaStreamDestination === 'function') {
    const dest = ctx.createMediaStreamDestination();
    master.connect(dest);
    stream = dest.stream;
  }

  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }

  let stopped = false;
  let chordIndex = 0;
  const chordMs = Math.max(1600, Math.round((60 / def.bpm) * 4000));
  const chordSec = chordMs / 1000;

  const playChord = () => {
    if (stopped || ctx.state === 'closed') return;
    const notes = def.chords[chordIndex % def.chords.length];
    chordIndex++;
    const now = ctx.currentTime;

    for (let i = 0; i < notes.length; i++) {
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      osc.type = def.wave;
      osc.frequency.setValueAtTime(notes[i], now);
      osc.detune.setValueAtTime((i - 1.5) * 4, now);

      const peak = 0.28 / notes.length;
      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(peak, now + 0.35);
      noteGain.gain.setValueAtTime(peak * 0.85, now + Math.max(0.45, chordSec - 0.55));
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + chordSec + 0.15);

      osc.connect(noteGain);
      noteGain.connect(filter);
      osc.start(now);
      osc.stop(now + chordSec + 0.2);
    }
  };

  playChord();
  const intervalId = window.setInterval(playChord, chordMs);

  let currentVol = volumePct;
  let currentMuted = muted;

  return {
    stream,
    setVolume: (volPct: number) => {
      currentVol = volPct;
      if (ctx.state !== 'closed') {
        master.gain.setTargetAtTime(currentMuted ? 0 : safeVol(currentVol), ctx.currentTime, 0.08);
      }
    },
    setMuted: (m: boolean) => {
      currentMuted = m;
      if (ctx.state !== 'closed') {
        master.gain.setTargetAtTime(currentMuted ? 0 : safeVol(currentVol), ctx.currentTime, 0.05);
      }
    },
    stop: () => {
      if (stopped) return;
      stopped = true;
      window.clearInterval(intervalId);
      try {
        master.disconnect();
        filter.disconnect();
        if (ctx.state !== 'closed') {
          void ctx.close().catch(() => {});
        }
      } catch {
        // ignore audio cleanup errors
      }
    },
  };
}