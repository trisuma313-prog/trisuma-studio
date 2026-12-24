'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Plus, Trash2, Play, Pause, Download, Music, Mic, MicOff,
  Sliders, Sparkles, ArrowLeft, ArrowRight, Film, Loader2,
  Check, Subtitles, Clapperboard, Wand2, RotateCcw
} from 'lucide-react';

type FilterId =
  | 'none' | 'hd' | 'bw' | 'noir' | 'golden' | 'cinematic' | 'vintage' | 'sepia'
  | 'sunset' | 'coolNight' | 'pastel' | 'vivid' | 'moody' | 'matte' | 'kodak' | 'neon';

type TransitionId =
  | 'none' | 'fade' | 'slideLeft' | 'slideRight' | 'slideUp' | 'slideDown'
  | 'zoom' | 'zoomOut' | 'flash' | 'blur';

interface ClipItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  name: string;
  duration: number;
  trimStart: number;
  speed: number;
  fitMode: 'cover' | 'blur';
  transition: TransitionId;
  filter: FilterId;
}

interface TextLayer {
  id: string;
  text: string;
  color: string;
  size: number;
  position: 'top' | 'center' | 'bottom';
  animation: 'none' | 'fade' | 'slideUp' | 'pop' | 'typewriter' | 'marquee' | 'bounce' | 'glow';
  fontStyle?: 'sans' | 'serif' | 'mono' | 'display' | 'hand';
  bgPill?: 'none' | 'dark' | 'amber' | 'red' | 'emerald' | 'blue';
  marqueeSpeed?: number;
}

interface SubtitleItem {
  id: string;
  start: number;
  end: number;
  text: string;
}

const FILTERS: { id: FilterId; label: string; css: string }[] = [
  { id: 'none', label: 'Normal (Asli)', css: 'none' },
  { id: 'hd', label: 'HD Tajam & Jernih', css: 'contrast(118%) saturate(112%) brightness(105%)' },
  { id: 'bw', label: 'Hitam Putih Klasik', css: 'grayscale(100%) contrast(120%)' },
  { id: 'noir', label: 'Noir Dramatis', css: 'grayscale(100%) contrast(155%) brightness(88%)' },
  { id: 'golden', label: 'Golden Hour', css: 'sepia(28%) saturate(135%) brightness(106%) contrast(108%)' },
  { id: 'cinematic', label: 'Cinematic Studio', css: 'contrast(128%) saturate(112%) brightness(94%)' },
  { id: 'vintage', label: 'Vintage Retro', css: 'sepia(42%) contrast(92%) brightness(105%) saturate(85%)' },
  { id: 'sepia', label: 'Sepia Kenangan', css: 'sepia(85%) contrast(105%) brightness(98%)' },
  { id: 'sunset', label: 'Warm Sunset', css: 'sepia(22%) hue-rotate(-14deg) saturate(145%) brightness(104%)' },
  { id: 'coolNight', label: 'Cool Night (Biru)', css: 'hue-rotate(15deg) saturate(110%) brightness(90%) contrast(120%)' },
  { id: 'pastel', label: 'Pastel Lembut', css: 'contrast(90%) brightness(112%) saturate(88%)' },
  { id: 'vivid', label: 'Vivid Cerah', css: 'saturate(155%) contrast(115%) brightness(103%)' },
  { id: 'moody', label: 'Moody Dark', css: 'contrast(135%) brightness(82%) saturate(78%)' },
  { id: 'matte', label: 'Matte Film', css: 'contrast(88%) brightness(106%) saturate(92%)' },
  { id: 'kodak', label: 'Analog Kodak 400', css: 'sepia(18%) contrast(116%) saturate(122%) brightness(102%)' },
  { id: 'neon', label: 'Cyberpunk Neon', css: 'hue-rotate(-25deg) saturate(165%) contrast(130%)' },
];

const TRANSITIONS: { id: TransitionId; label: string }[] = [
  { id: 'fade', label: 'Fade (Halus)' },
  { id: 'slideLeft', label: 'Slide Kiri' },
  { id: 'slideRight', label: 'Slide Kanan' },
  { id: 'slideUp', label: 'Slide Atas' },
  { id: 'slideDown', label: 'Slide Bawah' },
  { id: 'zoom', label: 'Zoom In (Ken Burns)' },
  { id: 'zoomOut', label: 'Zoom Out' },
  { id: 'flash', label: 'Flash Putih' },
  { id: 'blur', label: 'Blur Dissolve' },
  { id: 'none', label: 'Cut (Langsung)' },
];

const MOOD_EFFECTS = [
  { id: 'vignette', label: 'Vignette Lembut' },
  { id: 'grain', label: 'Film Grain Analog' },
  { id: 'glow', label: 'Warm Glow' },
  { id: 'dreamy', label: 'Dreamy Soft Focus' },
  { id: 'letterbox', label: 'Letterbox Bioskop' },
  { id: 'lightleak', label: 'Light Leak Emas' },
  { id: 'bokeh', label: 'Bokeh Cahaya' },
  { id: 'polaroid', label: 'Bingkai Putih Klasik' },
] as const;

const VFX_EFFECTS = [
  { id: 'none', label: 'Tanpa VFX Dinamis' },
  { id: 'rain', label: 'Hujan Sinematik' },
  { id: 'snow', label: 'Salju & Debu Ajaib' },
  { id: 'embers', label: 'Bara Api' },
  { id: 'lightning', label: 'Petir & Kilat' },
  { id: 'glitch', label: 'Glitch VHS' },
  { id: 'shake', label: 'Camera Shake' },
  { id: 'sparkle', label: 'Kilau Emas (Sparkle)' },
  { id: 'fog', label: 'Kabut Tipis' },
  { id: 'confetti', label: 'Confetti Pesta' },
] as const;

const DRAFT_KEY = 'trisuma_pro_editor_draft_v1';

export default function ProOfflineEditor({ isLight = false }: { isLight?: boolean }) {
  const [clips, setClips] = useState<ClipItem[]>([]);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);

  const [activeMoods, setActiveMoods] = useState<string[]>([]);
  const [activeFx, setActiveFx] = useState<string>('none');

  const [introEnabled, setIntroEnabled] = useState(true);
  const [introTitle, setIntroTitle] = useState('TRISUMA STUDIO PRO');
  const [introSub, setIntroSub] = useState('Karya Kreatif Digital');
  const [introDuration] = useState(2);
  const [introAnim, setIntroAnim] = useState<'fadeUp' | 'zoom' | 'slideLeft' | 'typewriter' | 'glow'>('fadeUp');
  const [outroAnim, setOutroAnim] = useState<'fadeUp' | 'zoom' | 'slideLeft' | 'typewriter' | 'glow'>('zoom');
  const [gradeBright, setGradeBright] = useState(100);
  const [gradeContrast, setGradeContrast] = useState(100);
  const [gradeSat, setGradeSat] = useState(100);
  const [gradeWarmth, setGradeWarmth] = useState(0);
  const [showColorGrade, setShowColorGrade] = useState(false);
  const [activeDockTab, setActiveDockTab] = useState<'clips' | 'vfx' | 'audio' | 'text'>('clips');

  const [outroEnabled, setOutroEnabled] = useState(true);
  const [outroTitle, setOutroTitle] = useState('TERIMA KASIH');
  const [outroSub, setOutroSub] = useState('Like, Share & Subscribe');
  const [outroDuration] = useState(2);

  const [textLayers, setTextLayers] = useState<TextLayer[]>([]);
  const [subtitles, setSubtitles] = useState<SubtitleItem[]>([
    { id: 's1', start: 2, end: 5, text: 'Contoh subtitle otomatis di bawah layar...' },
  ]);

  // Audio Mixer (Jalur 1: Musik, Jalur 2: Voice Over)
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioVolume, setAudioVolume] = useState<number>(0.7);

  const [isRecordingVo, setIsRecordingVo] = useState(false);
  const [voUrl, setVoUrl] = useState<string | null>(null);
  const [voVolume, setVoVolume] = useState<number>(1.0);
  const voRecorderRef = useRef<MediaRecorder | null>(null);

  // Auto-Caption (Web Speech API)
  const [isDictating, setIsDictating] = useState(false);
  const speechRef = useRef<any>(null);

  // Resolusi & Rasio
  const [aspect, setAspect] = useState<'9:16' | '16:9' | '1:1'>('9:16');
  const [quality, setQuality] = useState<'720p' | '1080p'>('720p');

  const [isPlaying, setIsPlaying] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportedUrl, setExportedUrl] = useState<string | null>(null);
  const [exportedExt, setExportedExt] = useState<'mp4' | 'webm'>('webm');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaRef = useRef<Record<string, HTMLImageElement | HTMLVideoElement>>({});
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const voElRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const scaleMult = quality === '1080p' ? 1.5 : 1;
  const canvasW = Math.round((aspect === '16:9' ? 1280 : 720) * scaleMult);
  const canvasH = Math.round((aspect === '16:9' ? 720 : aspect === '1:1' ? 720 : 1280) * scaleMult);

  const introDur = introEnabled ? introDuration : 0;
  const outroDur = outroEnabled ? outroDuration : 0;
  const clipsDur = clips.reduce((acc, c) => acc + c.duration, 0);
  const totalDuration = introDur + clipsDur + outroDur;

  // Muat draft otomatis dari localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      if (saved) {
        const d = JSON.parse(saved);
        if (d.introTitle) setIntroTitle(d.introTitle);
        if (d.introSub) setIntroSub(d.introSub);
        if (d.outroTitle) setOutroTitle(d.outroTitle);
        if (d.outroSub) setOutroSub(d.outroSub);
        if (d.introAnim) setIntroAnim(d.introAnim);
        if (d.outroAnim) setOutroAnim(d.outroAnim);
        if (typeof d.gradeBright === 'number') setGradeBright(d.gradeBright);
        if (typeof d.gradeContrast === 'number') setGradeContrast(d.gradeContrast);
        if (typeof d.gradeSat === 'number') setGradeSat(d.gradeSat);
        if (typeof d.gradeWarmth === 'number') setGradeWarmth(d.gradeWarmth);
        if (Array.isArray(d.activeMoods)) setActiveMoods(d.activeMoods);
        if (typeof d.activeFx === 'string') setActiveFx(d.activeFx);
        if (Array.isArray(d.textLayers)) setTextLayers(d.textLayers);
        if (Array.isArray(d.subtitles)) setSubtitles(d.subtitles);
      }
    } catch {}
  }, []);

  // Simpan draft otomatis saat ada perubahan teks/efek
  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({
        introTitle, introSub, outroTitle, outroSub, introAnim, outroAnim, gradeBright, gradeContrast, gradeSat, gradeWarmth,
        activeMoods, activeFx, textLayers, subtitles,
      }));
    } catch {}
  }, [introTitle, introSub, outroTitle, outroSub, introAnim, outroAnim, gradeBright, gradeContrast, gradeSat, gradeWarmth, activeMoods, activeFx, textLayers, subtitles]);

  const getFilterCss = (id: FilterId) => FILTERS.find((f) => f.id === id)?.css || 'none';

  const toggleMood = (id: string) => {
    setActiveMoods((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  };

  // Rekam Voice Over langsung dari Mikrofon
  const toggleRecordVo = async () => {
    if (isRecordingVo) {
      voRecorderRef.current?.stop();
      setIsRecordingVo(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setVoUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      voRecorderRef.current = rec;
      rec.start();
      setIsRecordingVo(true);
    } catch {
      alert('Izin mikrofon ditolak atau perangkat mic tidak ditemukan.');
    }
  };

  // Auto-Caption (Dikte Bahasa Indonesia dengan Web Speech API)
  const toggleDictateSubtitle = () => {
    if (isDictating) {
      speechRef.current?.stop();
      setIsDictating(false);
      return;
    }
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      alert('Browser ini belum mendukung dikte suara otomatis. Gunakan Chrome atau Edge.');
      return;
    }
    const rec = new SpeechRec();
    rec.lang = 'id-ID';
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (event: any) => {
      const last = event.results[event.results.length - 1];
      const text = last?.[0]?.transcript?.trim();
      if (text) {
        setSubtitles((prev) => {
          const lastEnd = prev.length > 0 ? prev[prev.length - 1].end : introDur;
          return [...prev, { id: String(Date.now()), start: lastEnd, end: lastEnd + 3, text }];
        });
      }
    };
    rec.onend = () => setIsDictating(false);
    speechRef.current = rec;
    rec.start();
    setIsDictating(true);
  };

  const handleAddMedia = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const newItems: ClipItem[] = files.map((file) => {
      const url = URL.createObjectURL(file);
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const isVideo = file.type.startsWith('video/');
      if (isVideo) {
        const vid = document.createElement('video');
        vid.src = url; vid.muted = true; vid.playsInline = true; vid.preload = 'auto';
        mediaRef.current[id] = vid;
      } else {
        const img = new Image();
        img.src = url;
        mediaRef.current[id] = img;
      }
      return {
        id, type: isVideo ? 'video' : 'image', url, name: file.name,
        duration: isVideo ? 5 : 3, trimStart: 0, speed: 1, fitMode: 'blur',
        transition: 'fade', filter: 'none',
      };
    });
    setClips((prev) => {
      const merged = [...prev, ...newItems];
      if (!selectedClipId && merged.length > 0) setSelectedClipId(merged[0].id);
      return merged;
    });
    e.target.value = '';
  };

  const handleAddAudio = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAudioFile(file);
    setAudioUrl(URL.createObjectURL(file));
    e.target.value = '';
  };

  const moveClip = (idx: number, dir: -1 | 1) => {
    setClips((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const updateClip = (id: string, patch: Partial<ClipItem>) => {
    setClips((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const removeClip = (id: string) => {
    setClips((prev) => prev.filter((c) => c.id !== id));
    if (selectedClipId === id) setSelectedClipId(null);
  };

  const drawCard = (ctx: CanvasRenderingContext2D, title: string, sub: string, localT: number, dur: number, isOutro: boolean) => {
    const grad = ctx.createLinearGradient(0, 0, canvasW, canvasH);
    grad.addColorStop(0, isOutro ? '#064e3b' : '#0f172a');
    grad.addColorStop(1, isOutro ? '#022c22' : '#1e3a8a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvasW, canvasH);

    const anim = isOutro ? outroAnim : introAnim;
    const p = Math.min(1, localT / Math.max(0.4, dur * 0.45));
    let alpha = p;
    let tx = canvasW / 2;
    let ty = canvasH / 2 - 20;
    let scale = 1;
    let shownTitle = title;

    if (anim === 'fadeUp') {
      ty += (1 - p) * 36;
    } else if (anim === 'zoom') {
      scale = 0.72 + 0.28 * p;
    } else if (anim === 'slideLeft') {
      tx += (1 - p) * canvasW * 0.35;
    } else if (anim === 'typewriter') {
      alpha = 1;
      const chars = Math.max(1, Math.floor(title.length * p));
      shownTitle = title.slice(0, chars);
    } else if (anim === 'glow') {
      ctx.save();
      ctx.shadowColor = isOutro ? '#34d399' : '#38bdf8';
      ctx.shadowBlur = 18 + Math.sin(localT * 8) * 10;
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(tx, ty);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round(canvasW * 0.075)}px sans-serif`;
    ctx.fillText(shownTitle, 0, 0);
    ctx.fillStyle = isOutro ? '#6ee7b7' : '#67e8f9';
    ctx.font = `600 ${Math.round(canvasW * 0.036)}px sans-serif`;
    ctx.fillText(sub, 0, Math.round(canvasW * 0.08));
    ctx.restore();
    if (anim === 'glow') ctx.restore();
  };

  const applyMoodLayers = (ctx: CanvasRenderingContext2D, timeSec: number) => {
    if (activeMoods.includes('glow')) {
      const grad = ctx.createRadialGradient(canvasW * 0.25, canvasH * 0.2, 20, canvasW * 0.5, canvasH * 0.5, canvasW * 0.9);
      grad.addColorStop(0, 'rgba(255, 200, 120, 0.28)'); grad.addColorStop(1, 'rgba(255, 160, 80, 0)');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, canvasW, canvasH);
    }
    if (activeMoods.includes('lightleak')) {
      const lx = (Math.sin(timeSec * 0.7) * 0.5 + 0.5) * canvasW;
      const lg = ctx.createRadialGradient(lx, canvasH * 0.15, 10, lx, canvasH * 0.3, canvasW * 0.7);
      lg.addColorStop(0, 'rgba(255, 120, 60, 0.36)'); lg.addColorStop(0.5, 'rgba(255, 200, 80, 0.14)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg; ctx.fillRect(0, 0, canvasW, canvasH);
    }
    if (activeMoods.includes('bokeh')) {
      ctx.save();
      for (let i = 0; i < 16; i++) {
        const bx = ((i * 193 + Math.sin(timeSec * 0.6 + i) * 30) % canvasW + canvasW) % canvasW;
        const by = ((i * 127 + Math.cos(timeSec * 0.5 + i) * 25) % canvasH + canvasH) % canvasH;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(254, 240, 138, 0.12)' : 'rgba(186, 230, 253, 0.1)';
        ctx.beginPath(); ctx.arc(bx, by, 24 + (i % 5) * 14, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    if (activeMoods.includes('dreamy')) {
      ctx.fillStyle = 'rgba(255, 245, 235, 0.14)'; ctx.fillRect(0, 0, canvasW, canvasH);
    }
    if (activeMoods.includes('vignette')) {
      const vg = ctx.createRadialGradient(canvasW / 2, canvasH / 2, Math.min(canvasW, canvasH) * 0.28, canvasW / 2, canvasH / 2, Math.max(canvasW, canvasH) * 0.72);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.58)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, canvasW, canvasH);
    }
    if (activeMoods.includes('grain')) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      const seed = Math.floor(timeSec * 12);
      for (let i = 0; i < 140; i++) {
        ctx.fillRect((((i * 97 + seed * 31) % 997) / 997) * canvasW, (((i * 53 + seed * 17) % 991) / 991) * canvasH, 2, 2);
      }
    }
    if (activeMoods.includes('letterbox')) {
      const barH = Math.round(canvasH * 0.1);
      ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, canvasW, barH); ctx.fillRect(0, canvasH - barH, canvasW, barH);
    }
    if (activeMoods.includes('polaroid')) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.round(Math.min(canvasW, canvasH) * 0.045); ctx.strokeRect(0, 0, canvasW, canvasH);
    }
  };

  const applyFxOverlay = (ctx: CanvasRenderingContext2D, timeSec: number) => {
    if (activeFx === 'rain') {
      ctx.save(); ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)'; ctx.lineWidth = 2;
      for (let i = 0; i < 75; i++) {
        const x = ((i * 137 + timeSec * 220) % (canvasW + 120)) - 60;
        const y = ((i * 89 + timeSec * 900) % (canvasH + 100)) - 50;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 10, y + 36); ctx.stroke();
      }
      ctx.restore();
    } else if (activeFx === 'snow') {
      ctx.save(); ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      for (let i = 0; i < 55; i++) {
        const x = ((i * 173 + Math.sin(timeSec * 2 + i) * 40) % canvasW + canvasW) % canvasW;
        const y = (i * 67 + timeSec * (70 + (i % 4) * 20)) % canvasH;
        ctx.beginPath(); ctx.arc(x, y, 2 + (i % 4), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else if (activeFx === 'embers') {
      ctx.save();
      for (let i = 0; i < 45; i++) {
        const x = ((i * 149 + Math.sin(timeSec * 3 + i) * 35) % canvasW + canvasW) % canvasW;
        const y = canvasH - ((i * 71 + timeSec * (110 + (i % 5) * 30)) % canvasH);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 146, 60, 0.85)' : 'rgba(250, 204, 21, 0.75)';
        ctx.beginPath(); ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else if (activeFx === 'sparkle') {
      ctx.save();
      for (let i = 0; i < 32; i++) {
        const pulse = Math.abs(Math.sin(timeSec * 4 + i));
        ctx.fillStyle = `rgba(253, 224, 71, ${pulse * 0.9})`;
        ctx.beginPath(); ctx.arc((i * 211) % canvasW, (i * 139) % canvasH, 2 + pulse * 4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    } else if (activeFx === 'fog') {
      const fg = ctx.createLinearGradient(0, canvasH * 0.45, 0, canvasH);
      fg.addColorStop(0, 'rgba(226, 232, 240, 0)'); fg.addColorStop(1, 'rgba(226, 232, 240, 0.34)');
      ctx.fillStyle = fg; ctx.fillRect(0, 0, canvasW, canvasH);
    } else if (activeFx === 'confetti') {
      const colors = ['#f43f5e', '#38bdf8', '#facc15', '#34d399', '#a78bfa'];
      for (let i = 0; i < 40; i++) {
        const x = ((i * 157 + Math.sin(timeSec * 2 + i) * 30) % canvasW + canvasW) % canvasW;
        const y = (i * 83 + timeSec * (130 + (i % 4) * 35)) % canvasH;
        ctx.fillStyle = colors[i % colors.length]; ctx.fillRect(x, y, 8, 5);
      }
    } else if (activeFx === 'lightning') {
      if (Math.sin(timeSec * 9) > 0.92 || Math.sin(timeSec * 23) > 0.97) {
        ctx.fillStyle = 'rgba(240, 249, 255, 0.55)'; ctx.fillRect(0, 0, canvasW, canvasH);
        ctx.save(); ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 4; ctx.beginPath();
        let bx = canvasW * 0.5 + Math.sin(timeSec * 5) * 80; ctx.moveTo(bx, 0);
        for (let step = 1; step <= 6; step++) { bx += step % 2 === 0 ? 45 : -40; ctx.lineTo(bx, (canvasH / 7) * step); }
        ctx.stroke(); ctx.restore();
      }
    } else if (activeFx === 'glitch') {
      ctx.fillStyle = 'rgba(0, 255, 255, 0.08)'; ctx.fillRect(0, (Math.floor(timeSec * 30) * 37) % canvasH, canvasW, 14);
      ctx.fillStyle = 'rgba(255, 0, 128, 0.09)'; ctx.fillRect(0, (Math.floor(timeSec * 25) * 53) % canvasH, canvasW, 8);
      for (let y = 0; y < canvasH; y += 6) { ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(0, y, canvasW, 2); }
    }
  };

  const drawFrameAtTime = (ctx: CanvasRenderingContext2D, timeSec: number) => {
    ctx.save();
    if (activeFx === 'shake' || (activeFx === 'lightning' && Math.sin(timeSec * 9) > 0.92)) {
      ctx.translate(Math.sin(timeSec * 55) * 8, Math.cos(timeSec * 48) * 6);
    }
    ctx.fillStyle = '#070b14'; ctx.fillRect(0, 0, canvasW, canvasH);

    if (introEnabled && timeSec < introDur) {
      drawCard(ctx, introTitle, introSub, timeSec, introDur, false);
    } else if (outroEnabled && timeSec >= introDur + clipsDur) {
      drawCard(ctx, outroTitle, outroSub, timeSec - (introDur + clipsDur), outroDur, true);
    } else if (clips.length > 0) {
      let elapsed = introDur, activeClip = clips[0], localTime = 0;
      for (const c of clips) {
        if (timeSec <= elapsed + c.duration) { activeClip = c; localTime = Math.max(0, timeSec - elapsed); break; }
        elapsed += c.duration; activeClip = c; localTime = c.duration;
      }

      const el = mediaRef.current[activeClip.id];
      const progress = Math.min(1, Math.max(0, localTime / Math.max(0.1, activeClip.duration)));
      if (el) {
        const isReady = activeClip.type === 'video'
          ? (el as HTMLVideoElement).readyState >= 2
          : (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0;
        if (isReady) {
          const nw = activeClip.type === 'video' ? (el as HTMLVideoElement).videoWidth : (el as HTMLImageElement).naturalWidth;
          const nh = activeClip.type === 'video' ? (el as HTMLVideoElement).videoHeight : (el as HTMLImageElement).naturalHeight;
          const ratio = nw / Math.max(1, nh);
          const cr = canvasW / canvasH;

          // Jika mode 'blur', gambar background blur penuh terlebih dahulu
          if (activeClip.fitMode === 'blur') {
            ctx.save();
            ctx.filter = 'blur(24px) brightness(0.65)';
            let bw = canvasW, bh = canvasH;
            if (ratio > cr) bw = canvasH * ratio; else bh = canvasW / ratio;
            ctx.drawImage(el, (canvasW - bw) / 2 - 20, (canvasH - bh) / 2 - 20, bw + 40, bh + 40);
            ctx.restore();
          }

          ctx.save();
          let extraBlur = '', alpha = 1, offsetX = 0, offsetY = 0, scale = 1;
          if (activeClip.transition === 'fade') {
            if (localTime < 0.4) alpha = localTime / 0.4;
            else if (localTime > activeClip.duration - 0.4) alpha = (activeClip.duration - localTime) / 0.4;
          } else if (activeClip.transition === 'slideLeft' && localTime < 0.45) offsetX = (1 - localTime / 0.45) * canvasW;
          else if (activeClip.transition === 'slideRight' && localTime < 0.45) offsetX = -(1 - localTime / 0.45) * canvasW;
          else if (activeClip.transition === 'slideUp' && localTime < 0.45) offsetY = (1 - localTime / 0.45) * canvasH;
          else if (activeClip.transition === 'slideDown' && localTime < 0.45) offsetY = -(1 - localTime / 0.45) * canvasH;
          else if (activeClip.transition === 'zoom') scale = 1 + progress * 0.16;
          else if (activeClip.transition === 'zoomOut') scale = 1.18 - progress * 0.16;
          else if (activeClip.transition === 'blur' && localTime < 0.4) extraBlur = ` blur(${Math.round((1 - localTime / 0.4) * 14)}px)`;

          const baseCss = getFilterCss(activeClip.filter);
          ctx.filter = baseCss === 'none' ? (extraBlur.trim() || 'none') : `${baseCss}${extraBlur}`;
          ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

          let dw = canvasW, dh = canvasH;
          if (activeClip.fitMode === 'blur') {
            if (ratio > cr) dh = canvasW / ratio; else dw = canvasH * ratio;
          } else {
            if (ratio > cr) dw = canvasH * ratio; else dh = canvasW / ratio;
          }
          dw *= scale; dh *= scale;
          ctx.drawImage(el, (canvasW - dw) / 2 + offsetX, (canvasH - dh) / 2 + offsetY, dw, dh);
          ctx.restore();

          if (activeClip.transition === 'flash' && localTime < 0.25) {
            ctx.fillStyle = `rgba(255,255,255,${1 - localTime / 0.25})`; ctx.fillRect(0, 0, canvasW, canvasH);
          }
        }
      }

      applyMoodLayers(ctx, timeSec);
      applyFxOverlay(ctx, timeSec);

      textLayers.forEach((layer) => {
        if (!layer.text.trim()) return;
        ctx.save();
        let displayText = layer.text, alpha = 1, offsetX = 0, offsetY = 0, textScale = 1;
        const t = Math.min(1, localTime / 0.8);
        if (layer.animation === 'fade') alpha = t;
        else if (layer.animation === 'slideUp') { alpha = t; offsetY = (1 - t) * 40; }
        else if (layer.animation === 'pop') { textScale = 0.6 + 0.4 * Math.min(1, t * 1.2); alpha = t; }
        else if (layer.animation === 'typewriter') displayText = layer.text.slice(0, Math.max(1, Math.floor(layer.text.length * t)));
        else if (layer.animation === 'marquee') offsetX = canvasW * 0.75 - ((localTime * (layer.marqueeSpeed || 190)) % (canvasW * 1.5));
        else if (layer.animation === 'bounce') offsetY = -Math.abs(Math.sin(localTime * 6)) * 26;
        else if (layer.animation === 'glow') { ctx.shadowColor = layer.color; ctx.shadowBlur = 12 + Math.sin(localTime * 8) * 10; }

        const baseY = layer.position === 'top' ? canvasH * 0.16 : layer.position === 'center' ? canvasH * 0.5 : canvasH * 0.78;
        const fontFamily =
          layer.fontStyle === 'serif' ? 'Georgia, serif' :
          layer.fontStyle === 'mono' ? '"Courier New", monospace' :
          layer.fontStyle === 'display' ? 'Impact, "Arial Black", sans-serif' :
          layer.fontStyle === 'hand' ? 'italic Georgia, serif' :
          'sans-serif';
        const fontWeight = layer.fontStyle === 'hand' ? '700' : '900';
        const fontSizePx = Math.round(layer.size * scaleMult);

        ctx.globalAlpha = alpha;
        ctx.translate(canvasW / 2 + offsetX, baseY + offsetY);
        ctx.scale(textScale, textScale);
        ctx.font = `${fontWeight} ${fontSizePx}px ${fontFamily}`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';

        if (layer.bgPill && layer.bgPill !== 'none') {
          const metrics = ctx.measureText(displayText);
          const padX = Math.round(fontSizePx * 0.65);
          const padY = Math.round(fontSizePx * 0.35);
          const boxW = metrics.width + padX * 2;
          const boxH = fontSizePx + padY * 2;
          const pillColors: Record<string, string> = {
            dark: 'rgba(15, 23, 42, 0.82)',
            amber: 'rgba(217, 119, 6, 0.90)',
            red: 'rgba(220, 38, 38, 0.90)',
            emerald: 'rgba(5, 150, 105, 0.90)',
            blue: 'rgba(37, 99, 235, 0.90)',
          };
          ctx.save();
          ctx.shadowBlur = 0;
          ctx.fillStyle = pillColors[layer.bgPill] || pillColors.dark;
          ctx.beginPath();
          if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, Math.round(boxH * 0.35));
          } else {
            ctx.rect(-boxW / 2, -boxH / 2, boxW, boxH);
          }
          ctx.fill();
          ctx.restore();
        }

        ctx.lineWidth = Math.max(4, fontSizePx * 0.14);
        ctx.strokeStyle = 'rgba(0,0,0,0.75)';
        ctx.strokeText(displayText, 0, 0);
        ctx.fillStyle = layer.color;
        ctx.fillText(displayText, 0, 0);
        ctx.restore();
      });
    } else {
      ctx.fillStyle = '#64748b'; ctx.font = `bold ${Math.round(26 * scaleMult)}px sans-serif`; ctx.textAlign = 'center';
      ctx.fillText('Tambahkan foto atau klip video untuk mulai', canvasW / 2, canvasH / 2);
    }

    const activeSub = subtitles.find((s) => s.text.trim() && timeSec >= s.start && timeSec <= s.end);
    if (activeSub) {
      ctx.save();
      const fontSize = Math.round(canvasW * 0.036);
      ctx.font = `700 ${fontSize}px sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const metrics = ctx.measureText(activeSub.text);
      const boxW = Math.min(canvasW * 0.9, metrics.width + 48);
      const boxH = fontSize + 24;
      const sy = canvasH * 0.89;
      ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect((canvasW - boxW) / 2, sy - boxH / 2, boxW, boxH);
      ctx.fillStyle = '#fde047'; ctx.fillText(activeSub.text, canvasW / 2, sy, canvasW * 0.86);
      ctx.restore();
    }
    ctx.restore();
  };

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx && !isPlaying && !isExporting) drawFrameAtTime(ctx, introEnabled ? 0.8 : 0.5);
  }, [clips, textLayers, subtitles, introEnabled, introTitle, introSub, outroEnabled, aspect, quality, activeMoods, activeFx, isPlaying, isExporting]);

  const syncVideosAtTime = (timeSec: number) => {
    let elapsed = introDur;
    for (const c of clips) {
      const el = mediaRef.current[c.id];
      if (c.type === 'video' && el) {
        const vid = el as HTMLVideoElement;
        if (timeSec >= elapsed && timeSec < elapsed + c.duration) {
          vid.playbackRate = c.speed || 1;
          const targetT = c.trimStart + (timeSec - elapsed) * (c.speed || 1);
          if (Math.abs(vid.currentTime - targetT) > 0.35) vid.currentTime = targetT;
          if (vid.paused) vid.play().catch(() => {});
        } else if (!vid.paused) vid.pause();
      }
      elapsed += c.duration;
    }
  };

  const pauseAllAudioVideo = () => {
    Object.values(mediaRef.current).forEach((el) => { if (el instanceof HTMLVideoElement) el.pause(); });
    if (audioElRef.current) audioElRef.current.pause();
    if (voElRef.current) voElRef.current.pause();
  };

  const togglePlay = () => {
    if (totalDuration <= 0) return;
    if (isPlaying) {
      setIsPlaying(false);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      pauseAllAudioVideo();
      return;
    }
    setIsPlaying(true);
    const start = performance.now();
    if (audioElRef.current && audioUrl) { audioElRef.current.volume = audioVolume; audioElRef.current.currentTime = 0; audioElRef.current.play().catch(() => {}); }
    if (voElRef.current && voUrl) { voElRef.current.volume = voVolume; voElRef.current.currentTime = 0; voElRef.current.play().catch(() => {}); }
    const loop = (now: number) => {
      const elapsed = (now - start) / 1000;
      syncVideosAtTime(elapsed);
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) drawFrameAtTime(ctx, elapsed);
      if (elapsed < totalDuration) rafRef.current = requestAnimationFrame(loop);
      else { setIsPlaying(false); pauseAllAudioVideo(); }
    };
    rafRef.current = requestAnimationFrame(loop);
  };

  const handleExportVideo = async () => {
    if (totalDuration <= 0 || !canvasRef.current) return;
    setIsExporting(true); setExportedUrl(null); setExportProgress(0);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d')!;
    const stream = canvas.captureStream(30);

    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const dest = audioCtx.createMediaStreamDestination();
      let hasAudio = false;
      if (audioElRef.current && audioUrl) {
        const s1 = audioCtx.createMediaElementSource(audioElRef.current);
        const g1 = audioCtx.createGain(); g1.gain.value = audioVolume;
        s1.connect(g1); g1.connect(dest); g1.connect(audioCtx.destination);
        audioElRef.current.currentTime = 0; await audioElRef.current.play().catch(() => {});
        hasAudio = true;
      }
      if (voElRef.current && voUrl) {
        const s2 = audioCtx.createMediaElementSource(voElRef.current);
        const g2 = audioCtx.createGain(); g2.gain.value = voVolume;
        s2.connect(g2); g2.connect(dest); g2.connect(audioCtx.destination);
        voElRef.current.currentTime = 0; await voElRef.current.play().catch(() => {});
        hasAudio = true;
      }
      if (hasAudio) dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
    } catch {}

    const mp4Supported = MediaRecorder.isTypeSupported('video/mp4');
    const mimeType = mp4Supported ? 'video/mp4' : (MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm');
    setExportedExt(mp4Supported ? 'mp4' : 'webm');

    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: quality === '1080p' ? 5000000 : 2500000 });
    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
    recorder.onstop = () => {
      setExportedUrl(URL.createObjectURL(new Blob(chunks, { type: mimeType })));
      setIsExporting(false); setExportProgress(100); pauseAllAudioVideo();
    };
    recorder.start();
    const start = performance.now();
    const renderLoop = (now: number) => {
      const elapsed = (now - start) / 1000;
      syncVideosAtTime(elapsed); drawFrameAtTime(ctx, elapsed);
      setExportProgress(Math.min(99, Math.round((elapsed / Math.max(0.1, totalDuration)) * 100)));
      if (elapsed < totalDuration) requestAnimationFrame(renderLoop);
      else recorder.stop();
    };
    requestAnimationFrame(renderLoop);
  };

  const selectedClip = clips.find((c) => c.id === selectedClipId) || clips[0];
  const cardCls = isLight ? 'bg-white border border-slate-200 text-slate-900 shadow-sm' : 'bg-slate-900/90 border border-cyan-500/20 text-slate-100';
  const subBoxCls = isLight ? 'bg-slate-50 border border-slate-200 text-slate-900' : 'bg-slate-950 border border-slate-800 text-slate-100';
  const inputCls = isLight ? 'bg-white border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:border-blue-500 outline-none' : 'bg-slate-900 border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 outline-none';

  return (
    <div className="max-w-7xl mx-auto p-4 pt-6 md:p-6 space-y-5">
      {audioUrl && <audio ref={audioElRef} src={audioUrl} loop crossOrigin="anonymous" />}
      {voUrl && <audio ref={voElRef} src={voUrl} crossOrigin="anonymous" />}

      <div className={`rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 ${cardCls}`}>
        <div>
          <h2 className={`text-lg font-extrabold flex items-center gap-2 ${isLight ? 'text-blue-700' : 'text-cyan-400'}`}>
            <Film className="w-5 h-5" /> EDITOR PRO OFFLINE — STUDIO KREASI ALL-IN-ONE
          </h2>
          <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            Filter Sinematik • Transisi Halus • Efek VFX • Voice Over Mic • Auto-Caption ID • Blur BG • Ekspor HD 1080p/MP4.
          </p>
                    </div>
            
        <div className="flex flex-wrap items-center gap-2">
          <select value={aspect} onChange={(e) => setAspect(e.target.value as any)} className={`px-2.5 py-1.5 rounded-lg text-xs ${inputCls}`}>
            <option value="9:16">9:16 (Reels/TikTok)</option>
            <option value="1:1">1:1 (Feed/UMKM)</option>
            <option value="16:9">16:9 (YouTube)</option>
          </select>
          <select value={quality} onChange={(e) => setQuality(e.target.value as any)} className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${inputCls}`}>
            <option value="720p">HD 720p</option>
            <option value="1080p">Full HD 1080p</option>
          </select>
          <button type="button" onClick={togglePlay} className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5">
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {isPlaying ? 'Berhenti' : 'Preview'}
          </button>
          <button type="button" disabled={totalDuration <= 0 || isExporting} onClick={handleExportVideo} className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold flex items-center gap-1.5">
            {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {isExporting ? `Ekspor ${exportProgress}%` : 'Ekspor Video'}
          </button>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-4 max-w-5xl mx-auto w-full">
        <div className="w-full space-y-3">
          {/* Studio Dock Tab Bar Minimalis */}
          <div className={`flex items-center justify-center gap-1.5 p-1.5 rounded-2xl border shadow-sm ${isLight ? 'bg-white border-slate-200' : 'bg-slate-900/90 border-slate-800'}`}>
            <button
              type="button"
              onClick={() => setActiveDockTab('clips')}
              className={`flex-1 max-w-[180px] py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                activeDockTab === 'clips'
                  ? 'bg-cyan-600 text-white shadow'
                  : isLight ? 'text-slate-600 hover:bg-slate-100' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" /> Klip ({clips.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveDockTab('vfx')}
              className={`flex-1 max-w-[180px] py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                activeDockTab === 'vfx'
                  ? 'bg-cyan-600 text-white shadow'
                  : isLight ? 'text-slate-600 hover:bg-slate-100' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" /> Efek &amp; Warna
            </button>
            <button
              type="button"
              onClick={() => setActiveDockTab('audio')}
              className={`flex-1 max-w-[180px] py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                activeDockTab === 'audio'
                  ? 'bg-cyan-600 text-white shadow'
                  : isLight ? 'text-slate-600 hover:bg-slate-100' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Music className="w-3.5 h-3.5" /> Audio &amp; VO
            </button>
            <button
              type="button"
              onClick={() => setActiveDockTab('text')}
              className={`flex-1 max-w-[180px] py-2 px-3 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                activeDockTab === 'text'
                  ? 'bg-cyan-600 text-white shadow'
                  : isLight ? 'text-slate-600 hover:bg-slate-100' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Subtitles className="w-3.5 h-3.5" /> Teks &amp; Intro
            </button>
          </div>
          {/* 1. Klip Video / Foto */}
          {activeDockTab === 'clips' && (
          <div className={`rounded-2xl p-4 space-y-3 ${cardCls}`}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold uppercase flex items-center gap-1.5 ${isLight ? 'text-blue-700' : 'text-cyan-400'}`}>
                <Sliders className="w-4 h-4" /> 1. Klip Video / Foto ({clips.length})
              </span>
              <label className={`px-3 py-1 rounded-lg border text-xs font-bold cursor-pointer flex items-center gap-1 ${isLight ? 'bg-blue-50 border-blue-300 text-blue-700' : 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'}`}>
                <Plus className="w-3.5 h-3.5" /> Tambah Foto / Clip
                <input type="file" accept="image/*,video/*" multiple onChange={handleAddMedia} className="hidden" />
              </label>
            </div>
            {selectedClip && (
              <div className={`grid grid-cols-2 gap-2 pt-2 border-t text-[11px] ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                <div>
                  <label className="block opacity-70 mb-1">Durasi (dtk)</label>
                  <input type="number" min={1} max={30} value={selectedClip.duration} onChange={(e) => updateClip(selectedClip.id, { duration: Math.max(1, Number(e.target.value)) })} className={`w-full px-2 py-1 rounded ${inputCls}`} />
                </div>
                <div>
                  <label className="block opacity-70 mb-1">Tampilan Frame</label>
                  <select value={selectedClip.fitMode} onChange={(e) => updateClip(selectedClip.id, { fitMode: e.target.value as any })} className={`w-full px-2 py-1 rounded ${inputCls}`}>
                    <option value="blur">Blur Background (Utuh)</option>
                    <option value="cover">Full Crop (Penuh)</option>
                  </select>
                </div>
                {selectedClip.type === 'video' && (
                  <>
                    <div>
                      <label className="block opacity-70 mb-1">Mulai Trim (dtk)</label>
                      <input type="number" min={0} step={0.5} value={selectedClip.trimStart} onChange={(e) => updateClip(selectedClip.id, { trimStart: Math.max(0, Number(e.target.value)) })} className={`w-full px-2 py-1 rounded ${inputCls}`} />
                    </div>
                    <div>
                      <label className="block opacity-70 mb-1">Kecepatan (Speed)</label>
                      <select value={selectedClip.speed} onChange={(e) => updateClip(selectedClip.id, { speed: Number(e.target.value) })} className={`w-full px-2 py-1 rounded ${inputCls}`}>
                        <option value={0.5}>0.5Ãƒâ€” (Slow-Mo)</option>
                        <option value={1}>1Ãƒâ€” (Normal)</option>
                        <option value={1.5}>1.5Ãƒâ€” (Cepat)</option>
                        <option value={2}>2Ãƒâ€” (Sangat Cepat)</option>
                      </select>
                    </div>
                  </>
                )}
                <div>
                  <label className="block opacity-70 mb-1">Transisi ({TRANSITIONS.length})</label>
                  <select value={selectedClip.transition} onChange={(e) => updateClip(selectedClip.id, { transition: e.target.value as TransitionId })} className={`w-full px-2 py-1 rounded ${inputCls}`}>
                    {TRANSITIONS.map((tr) => <option key={tr.id} value={tr.id}>{tr.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block opacity-70 mb-1">Filter Warna ({FILTERS.length})</label>
                  <select value={selectedClip.filter} onChange={(e) => updateClip(selectedClip.id, { filter: e.target.value as FilterId })} className={`w-full px-2 py-1 rounded ${inputCls}`}>
                    {FILTERS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                  </select>
                </div>
              </div>
            )}
          </div>

          )}
          {/* 2. Efek Visual & Suasana (Dropdown) */}
          {activeDockTab === 'vfx' && (
          <div className={`rounded-2xl p-4 space-y-2.5 ${cardCls}`}>
            <span className={`text-xs font-bold uppercase flex items-center gap-1.5 ${isLight ? 'text-indigo-700' : 'text-indigo-300'}`}>
              <Wand2 className="w-4 h-4" /> 2. Efek Visual & Suasana (Studio VFX)
            </span>
            <select value={activeFx} onChange={(e) => setActiveFx(e.target.value)} className={`w-full px-2.5 py-2 rounded-lg text-xs font-semibold ${inputCls}`}>
              {VFX_EFFECTS.map((fx) => <option key={fx.id} value={fx.id}>{fx.label}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-1.5">
              {MOOD_EFFECTS.map((m) => (
                <label key={m.id} className={`flex items-center gap-2 px-2 py-1 rounded-lg border text-[11px] cursor-pointer ${activeMoods.includes(m.id) ? (isLight ? 'bg-indigo-50 border-indigo-400 text-indigo-800 font-semibold' : 'bg-indigo-500/20 border-indigo-400 text-indigo-200 font-semibold') : subBoxCls}`}>
                  <input type="checkbox" checked={activeMoods.includes(m.id)} onChange={() => toggleMood(m.id)} className="accent-indigo-600" />
                  <span className="truncate">{m.label}</span>
                </label>
              ))}
            </div>
          </div>

          )}
          {/* 3. Mixer Audio (Musik + Voice Over Mic) */}
          {activeDockTab === 'audio' && (
          <div className={`rounded-2xl p-4 space-y-2.5 ${cardCls}`}>
            <span className={`text-xs font-bold uppercase flex items-center gap-1.5 ${isLight ? 'text-emerald-700' : 'text-emerald-400'}`}>
              <Music className="w-4 h-4" /> 3. Mixer Audio (Musik & Voice Over)
            </span>
            <div className={`p-2.5 rounded-xl space-y-2 text-[11px] ${subBoxCls}`}>
              <div className="flex items-center justify-between">
                <span className="font-bold">Jalur 1: Musik Latar</span>
                <label className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-700 font-bold cursor-pointer">
                  Pilih Lagu
                  <input type="file" accept="audio/*" onChange={handleAddAudio} className="hidden" />
                </label>
              </div>
              {audioFile && (
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate">{audioFile.name}</span>
                  <input type="range" min={0} max={1} step={0.05} value={audioVolume} onChange={(e) => setAudioVolume(Number(e.target.value))} className="w-20 accent-emerald-500" />
                </div>
              )}
            </div>
            <div className={`p-2.5 rounded-xl space-y-2 text-[11px] ${subBoxCls}`}>
              <div className="flex items-center justify-between">
                <span className="font-bold">Jalur 2: Voice Over (Mic)</span>
                <button type="button" onClick={toggleRecordVo} className={`px-2.5 py-1 rounded font-bold flex items-center gap-1 ${isRecordingVo ? 'bg-rose-600 text-white animate-pulse' : 'bg-blue-600 text-white'}`}>
                  {isRecordingVo ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  {isRecordingVo ? 'Stop Rekam' : 'Rekam Suara'}
                </button>
              </div>
              {voUrl && (
                <div className="flex items-center gap-2">
                  <audio src={voUrl} controls className="h-7 flex-1" />
                  <input type="range" min={0} max={1} step={0.05} value={voVolume} onChange={(e) => setVoVolume(Number(e.target.value))} className="w-16 accent-blue-600" />
                  <button type="button" onClick={() => setVoUrl(null)} className="text-rose-500"><RotateCcw className="w-3.5 h-3.5" /></button>
                </div>
              )}
            </div>
          </div>

          )}
          {/* 4. Intro/Outro, Auto-Caption & Teks */}
          {activeDockTab === 'text' && (
          <div className={`rounded-2xl p-4 space-y-2.5 ${cardCls}`}>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold uppercase flex items-center gap-1.5 ${isLight ? 'text-amber-700' : 'text-amber-400'}`}>
                <Clapperboard className="w-4 h-4" /> 4. Intro, Subtitle (Auto-Caption) & Teks
              </span>
              <button type="button" onClick={() => setTextLayers((prev) => [...prev, { id: String(Date.now()), text: 'Teks Bergerak', color: '#fde047', size: 38, position: 'top', animation: 'marquee' }])} className={`px-2 py-0.5 rounded border text-[11px] font-bold ${isLight ? 'bg-slate-100 border-slate-300' : 'bg-slate-800 border-slate-700'}`}>
                + Teks
              </button>
            </div>
            <div className={`p-2 rounded-xl grid grid-cols-2 gap-1.5 text-[11px] ${subBoxCls}`}>
              <input value={introTitle} onChange={(e) => setIntroTitle(e.target.value)} placeholder="Judul Intro" className={`px-2 py-1 rounded ${inputCls}`} />
              <input value={outroTitle} onChange={(e) => setOutroTitle(e.target.value)} placeholder="Judul Outro" className={`px-2 py-1 rounded ${inputCls}`} />
              <select value={introAnim} onChange={(e) => setIntroAnim(e.target.value as any)} className={`px-2 py-1 rounded ${inputCls}`} title="Animasi Intro">
                <option value="fadeUp">Intro: Fade Naik</option>
                <option value="zoom">Intro: Zoom Sinematik</option>
                <option value="slideLeft">Intro: Slide Kiri</option>
                <option value="typewriter">Intro: Ketik Otomatis</option>
                <option value="glow">Intro: Glow Bersinar</option>
              </select>
              <select value={outroAnim} onChange={(e) => setOutroAnim(e.target.value as any)} className={`px-2 py-1 rounded ${inputCls}`} title="Animasi Outro">
                <option value="fadeUp">Outro: Fade Naik</option>
                <option value="zoom">Outro: Zoom Sinematik</option>
                <option value="slideLeft">Outro: Slide Kiri</option>
                <option value="typewriter">Outro: Ketik Otomatis</option>
                <option value="glow">Outro: Glow Bersinar</option>
              </select>
            </div>
            <div className="flex items-center justify-between text-[11px] pt-1">
              <span className="font-bold flex items-center gap-1"><Subtitles className="w-3.5 h-3.5" /> Subtitle ({subtitles.length})</span>
              <div className="flex items-center gap-2">
                <button type="button" onClick={toggleDictateSubtitle} className={`px-2 py-0.5 rounded font-bold flex items-center gap-1 ${isDictating ? 'bg-rose-600 text-white animate-pulse' : 'bg-amber-500 text-slate-950'}`}>
                  <Mic className="w-3 h-3" /> {isDictating ? 'Mendengar...' : 'Dikte Auto-Caption'}
                </button>
                <button type="button" onClick={() => setSubtitles((prev) => [...prev, { id: String(Date.now()), start: Math.max(0, totalDuration - 3), end: totalDuration, text: 'Subtitle baru...' }])} className="text-blue-600 font-bold hover:underline">+ Manual</button>
              </div>
            </div>
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {subtitles.map((s) => (
                <div key={s.id} className={`p-1.5 rounded-lg flex items-center gap-1 text-[11px] ${subBoxCls}`}>
                  <input type="number" min={0} step={0.5} value={s.start} onChange={(e) => setSubtitles((prev) => prev.map((x) => x.id === s.id ? { ...x, start: Number(e.target.value) } : x))} className={`w-10 px-1 py-0.5 rounded ${inputCls}`} />
                  <span>-</span>
                  <input type="number" min={0} step={0.5} value={s.end} onChange={(e) => setSubtitles((prev) => prev.map((x) => x.id === s.id ? { ...x, end: Number(e.target.value) } : x))} className={`w-10 px-1 py-0.5 rounded ${inputCls}`} />
                  <input value={s.text} onChange={(e) => setSubtitles((prev) => prev.map((x) => x.id === s.id ? { ...x, text: e.target.value } : x))} className={`flex-1 px-1.5 py-0.5 rounded ${inputCls}`} />
                  <button type="button" onClick={() => setSubtitles((prev) => prev.filter((x) => x.id !== s.id))} className="text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>
            {textLayers.map((t) => (
              <div key={t.id} className={`p-2 rounded-lg space-y-1.5 text-[11px] ${subBoxCls}`}>
                <div className="flex items-center gap-1.5">
                  <input value={t.text} onChange={(e) => setTextLayers((prev) => prev.map((x) => x.id === t.id ? { ...x, text: e.target.value } : x))} className={`flex-1 px-1.5 py-0.5 rounded ${inputCls}`} />
                  <button type="button" onClick={() => setTextLayers((prev) => prev.filter((x) => x.id !== t.id))} className="text-rose-500"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
                  <select value={t.animation} onChange={(e) => setTextLayers((prev) => prev.map((x) => x.id === t.id ? { ...x, animation: e.target.value as any } : x))} className={`px-1 py-0.5 rounded ${inputCls}`} title="Animasi Teks">
                    <option value="marquee">Berjalan</option><option value="slideUp">Slide Up</option><option value="bounce">Memantul</option><option value="glow">Glow</option><option value="pop">Pop</option><option value="typewriter">Typewriter</option><option value="none">Diam</option>
                  </select>
                  <select value={t.position} onChange={(e) => setTextLayers((prev) => prev.map((x) => x.id === t.id ? { ...x, position: e.target.value as any } : x))} className={`px-1 py-0.5 rounded ${inputCls}`} title="Posisi">
                    <option value="top">Atas</option><option value="center">Tengah</option><option value="bottom">Bawah</option>
                  </select>
                  <select value={t.fontStyle || 'sans'} onChange={(e) => setTextLayers((prev) => prev.map((x) => x.id === t.id ? { ...x, fontStyle: e.target.value as any } : x))} className={`px-1 py-0.5 rounded ${inputCls}`} title="Gaya Font">
                    <option value="sans">Sans</option><option value="display">Promo Tebal</option><option value="serif">Serif</option><option value="mono">Mono</option><option value="hand">Estetik</option>
                  </select>
                  <select value={t.bgPill || 'none'} onChange={(e) => setTextLayers((prev) => prev.map((x) => x.id === t.id ? { ...x, bgPill: e.target.value as any } : x))} className={`px-1 py-0.5 rounded ${inputCls}`} title="Kotak Latar">
                    <option value="none">Tanpa Latar</option><option value="dark">Latar Gelap</option><option value="amber">Kuning</option><option value="red">Merah</option><option value="emerald">Hijau</option><option value="blue">Biru</option>
                  </select>
                </div>
                {t.animation === 'marquee' && (
                  <div className="flex items-center gap-2 text-[10px]">
                    <span className="opacity-75">Kecepatan:</span>
                    <input type="range" min={100} max={320} step={20} value={t.marqueeSpeed || 190} onChange={(e) => setTextLayers((prev) => prev.map((x) => x.id === t.id ? { ...x, marqueeSpeed: Number(e.target.value) } : x))} className="flex-1" />
                    <span className="font-mono">{t.marqueeSpeed || 190}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
                  )}
        </div>

        {/* MONITOR PREVIEW */}
        <div className="w-full space-y-3">
          <div className={`rounded-2xl p-4 flex flex-col items-center justify-center min-h-[420px] ${cardCls}`}>
            <canvas ref={canvasRef} width={canvasW} height={canvasH} className="max-h-[460px] w-auto rounded-xl bg-black border border-slate-300 dark:border-slate-800 shadow-lg" />
            <div className={`text-[11px] mt-2.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
              Total Durasi: {totalDuration} detik • Resolusi: {canvasW}×{canvasH} ({quality})
            </div>
          </div>

          {exportedUrl && (
            <div className={`rounded-2xl p-4 space-y-2 border-2 border-emerald-500 ${cardCls}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-600 flex items-center gap-1.5"><Check className="w-4 h-4" /> Video {quality} ({exportedExt.toUpperCase()}) Selesai!</span>
                <a href={exportedUrl} download={`trisuma-pro-${quality}-${Date.now()}.${exportedExt}`} className="px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs flex items-center gap-1"><Download className="w-3.5 h-3.5" /> Unduh Video</a>
              </div>
              <video src={exportedUrl} controls className="w-full max-h-64 rounded-lg bg-black" />
            </div>
          )}
        </div>
      </div>

      {/* TIMELINE BAWAH */}
      <div className={`rounded-2xl p-4 space-y-2 ${cardCls}`}>
        <div className={`text-xs font-bold uppercase flex items-center gap-1.5 ${isLight ? 'text-slate-700' : 'text-slate-400'}`}>
          <Sparkles className="w-3.5 h-3.5 text-cyan-500" /> Timeline Clip & Slide (Draft Teks/Efek Tersimpan Otomatis)
        </div>
        {clips.length === 0 ? (
          <p className="text-xs text-slate-500 py-2">Belum ada klip/foto. Klik <strong>+ Tambah Foto / Clip</strong> di kiri atas.</p>
        ) : (
          <div className="flex items-center gap-3 overflow-x-auto pb-2">
            {clips.map((c, idx) => (
              <div key={c.id} onClick={() => setSelectedClipId(c.id)} className={`relative shrink-0 w-32 rounded-xl overflow-hidden border-2 cursor-pointer transition ${selectedClip?.id === c.id ? 'border-blue-500' : isLight ? 'border-slate-300' : 'border-slate-800'}`}>
                {c.type === 'video' ? <video src={c.url} className="w-full h-20 object-cover bg-black" muted /> : <img src={c.url} alt={c.name} className="w-full h-20 object-cover" />}
                <div className={`px-1.5 py-1 flex items-center justify-between text-[10px] ${isLight ? 'bg-slate-100 text-slate-800' : 'bg-slate-950/90 text-slate-200'}`}>
                  <span>{c.type === 'video' ? 'Ã°Å¸Å½Â¬' : 'Ã°Å¸â€“Â¼'} {c.duration}s</span>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={(e) => { e.stopPropagation(); moveClip(idx, -1); }}><ArrowLeft className="w-3 h-3" /></button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); moveClip(idx, 1); }}><ArrowRight className="w-3 h-3" /></button>
                    <button type="button" onClick={(e) => { e.stopPropagation(); removeClip(c.id); }} className="text-rose-500"><Trash2 className="w-3 h-3" /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}