'use client';

import React, { useRef, useState } from 'react';
import {
  Upload,
  Mic,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  Sparkles,
  Repeat,
  FileText,
  Download,
  ImagePlus,
} from 'lucide-react';
import {
  FX_CATALOG,
  EXTENDED_TRANSITIONS,
  decodeLocalAudioMeta,
  startVoiceRecorder,
  parseSrt,
  formatSrt,
  type LocalAudioTrack,
  type VideoFxLayer,
  type VideoFxCatalogItem,
  type ExtendedTransition,
  type ExportResolutionPreset,
  type VoiceRecorderSession,
  type SrtCue,
  type ImageOverlayLayer,
} from '@/lib/video-fx-audio-engine';

interface VideoFxAudioPanelProps {
  totalDurationSec: number;
  audioTracks: LocalAudioTrack[];
  onAudioTracksChange: (next: LocalAudioTrack[]) => void;
  fxLayers: VideoFxLayer[];
  onFxLayersChange: (next: VideoFxLayer[]) => void;
  selectedTransition: ExtendedTransition;
  onTransitionChange: (next: ExtendedTransition) => void;
  resolutionPreset: ExportResolutionPreset;
  onResolutionChange: (next: ExportResolutionPreset) => void;
  onImportSrt?: (cues: SrtCue[]) => void;
  srtCuesForExport?: SrtCue[];
  imageOverlays?: ImageOverlayLayer[];
  onImageOverlaysChange?: (next: ImageOverlayLayer[]) => void;
}

export default function VideoFxAudioPanel({
  totalDurationSec,
  audioTracks,
  onAudioTracksChange,
  fxLayers,
  onFxLayersChange,
  selectedTransition,
  onTransitionChange,
  resolutionPreset,
  onResolutionChange,
  onImportSrt,
  srtCuesForExport = [],
  imageOverlays = [],
  onImageOverlaysChange,
}: VideoFxAudioPanelProps) {
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const srtInputRef = useRef<HTMLInputElement | null>(null);
  const imgOverlayInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<VoiceRecorderSession | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [activeFxCat, setActiveFxCat] = useState<'Kamera' | 'Atmosfer' | 'Optik'>('Kamera');

  const handleUploadAudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setStatusMsg('Membaca audio & menyusun waveform...');
    const added: LocalAudioTrack[] = [];
    for (const file of files) {
      const url = URL.createObjectURL(file);
      const meta = await decodeLocalAudioMeta(file, 48);
      added.push({
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        url,
        durationSec: meta.durationSec,
        startSec: 0,
        trimStart: 0,
        trimEnd: meta.durationSec,
        volume: 100,
        fadeIn: 0.4,
        fadeOut: 0.8,
        loop: false,
        muted: false,
        waveform: meta.waveform,
      });
    }
    onAudioTracksChange([...audioTracks, ...added]);
    setStatusMsg(`${added.length} audio lokal ditambahkan.`);
  };

  const handleToggleMic = async () => {
    if (isRecording && recorderRef.current) {
      setStatusMsg('Menyimpan rekaman voiceover...');
      const blob = await recorderRef.current.stop();
      recorderRef.current = null;
      setIsRecording(false);
      if (!blob) {
        setStatusMsg('Rekaman kosong.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const meta = await decodeLocalAudioMeta(blob, 48);
      const track: LocalAudioTrack = {
        id: `vo-${Date.now()}`,
        name: `Voiceover ${audioTracks.filter((t) => t.isVoiceover).length + 1}`,
        url,
        durationSec: meta.durationSec,
        startSec: 0,
        trimStart: 0,
        trimEnd: meta.durationSec,
        volume: 115,
        fadeIn: 0.1,
        fadeOut: 0.2,
        loop: false,
        muted: false,
        isVoiceover: true,
        waveform: meta.waveform,
      };
      onAudioTracksChange([...audioTracks, track]);
      setStatusMsg(`Voiceover siap (${meta.durationSec.toFixed(1)}s).`);
      return;
    }

    try {
      const session = await startVoiceRecorder();
      recorderRef.current = session;
      setIsRecording(true);
      setStatusMsg('Merekam mikrofon... klik Stop jika selesai.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Gagal mengakses mikrofon.');
    }
  };

  const updateTrack = (id: string, patch: Partial<LocalAudioTrack>) => {
    onAudioTracksChange(audioTracks.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const removeTrack = (track: LocalAudioTrack) => {
    try {
      URL.revokeObjectURL(track.url);
    } catch {
      // ignore
    }
    onAudioTracksChange(audioTracks.filter((t) => t.id !== track.id));
  };

  const toggleFx = (item: VideoFxCatalogItem) => {
    const existing = fxLayers.find((l) => l.fx === item.id);
    if (existing) {
      onFxLayersChange(fxLayers.filter((l) => l.fx !== item.id));
      return;
    }
    onFxLayersChange([
      ...fxLayers,
      {
        id: `fx-${item.id}-${Date.now()}`,
        fx: item.id,
        enabled: true,
        intensity: item.defaultIntensity,
        startSec: 0,
        endSec: Math.max(1, totalDurationSec),
        color: item.defaultColor,
      },
    ]);
  };

  const handleImportSrtFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onImportSrt) return;
    const text = await file.text();
    const cues = parseSrt(text);
    onImportSrt(cues);
    setStatusMsg(`${cues.length} baris subtitle SRT diimpor.`);
  };


  const handleUploadImageOverlay = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0 || !onImageOverlaysChange) return;
    const safeEnd = Math.max(1, Number(totalDurationSec.toFixed(1)));
    const added: ImageOverlayLayer[] = files.map((file, idx) => ({
      id: `pip-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      url: URL.createObjectURL(file),
      startSec: 0,
      endSec: safeEnd,
      x: 0.78,
      y: 0.2,
      scale: 0.55,
      opacity: 100,
      rotate: 0,
    }));
    onImageOverlaysChange([...imageOverlays, ...added]);
    setStatusMsg(`${added.length} stiker/logo PiP ditambahkan.`);
  };

  const updateImageOverlay = (id: string, patch: Partial<ImageOverlayLayer>) => {
    if (!onImageOverlaysChange) return;
    onImageOverlaysChange(imageOverlays.map((ov) => (ov.id === id ? { ...ov, ...patch } : ov)));
  };

  const removeImageOverlay = (ov: ImageOverlayLayer) => {
    if (!onImageOverlaysChange) return;
    try {
      if (ov.url.startsWith('blob:')) URL.revokeObjectURL(ov.url);
    } catch {
      // ignore
    }
    onImageOverlaysChange(imageOverlays.filter((item) => item.id !== ov.id));
  };
  const handleDownloadSrt = () => {
    const content = formatSrt(srtCuesForExport);
    if (!content) {
      setStatusMsg('Belum ada teks/subtitle untuk diekspor.');
      return;
    }
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trisuma-subtitles-${Date.now()}.srt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-4 rounded-2xl border border-white/10 bg-black/35 p-4 text-xs text-white backdrop-blur-md">
      {/* BARIS 1: Audio Lokal & Rekam Mic */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-amber-300">Audio Lokal & Voiceover</span>
          <div className="flex items-center gap-2">
            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac"
              multiple
              onChange={handleUploadAudio}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => audioInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 font-medium hover:bg-white/20"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Audio
            </button>
            <button
              type="button"
              onClick={handleToggleMic}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-medium ${
                isRecording
                  ? 'border-red-400 bg-red-500/30 text-red-100'
                  : 'border-white/20 bg-white/10 hover:bg-white/20'
              }`}
            >
              {isRecording ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              {isRecording ? 'Stop Mic' : 'Rekam Mic'}
            </button>
          </div>
        </div>

        {audioTracks.length > 0 && (
          <div className="space-y-2">
            {audioTracks.map((tr) => (
              <div key={tr.id} className="rounded-xl border border-white/10 bg-white/5 p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="truncate font-medium">
                    {tr.isVoiceover ? '🎙 ' : '🎵 '}
                    {tr.name} <span className="text-white/50">({tr.durationSec.toFixed(1)}s)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateTrack(tr.id, { loop: !tr.loop })}
                      title="Loop"
                      className={`rounded p-1 ${tr.loop ? 'bg-amber-500/30 text-amber-200' : 'text-white/60 hover:bg-white/10'}`}
                    >
                      <Repeat className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateTrack(tr.id, { muted: !tr.muted })}
                      title="Mute"
                      className="rounded p-1 text-white/70 hover:bg-white/10"
                    >
                      {tr.muted ? <VolumeX className="h-3.5 w-3.5 text-red-300" /> : <Volume2 className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeTrack(tr)}
                      title="Hapus"
                      className="rounded p-1 text-red-300 hover:bg-red-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="flex h-6 items-end gap-[2px] overflow-hidden rounded bg-black/40 px-1 py-0.5">
                  {tr.waveform.map((amp, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-t bg-amber-400/75"
                      style={{ height: `${Math.max(12, Math.round(amp * 100))}%` }}
                    />
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2 text-[10px] text-white/70">
                  <label className="space-y-0.5">
                    <span>Vol {tr.volume}%</span>
                    <input
                      type="range"
                      min={0}
                      max={150}
                      value={tr.volume}
                      onChange={(e) => updateTrack(tr.id, { volume: Number(e.target.value) })}
                      className="w-full accent-amber-400"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span>Fade In {tr.fadeIn}s</span>
                    <input
                      type="range"
                      min={0}
                      max={3}
                      step={0.1}
                      value={tr.fadeIn}
                      onChange={(e) => updateTrack(tr.id, { fadeIn: Number(e.target.value) })}
                      className="w-full accent-amber-400"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span>Fade Out {tr.fadeOut}s</span>
                    <input
                      type="range"
                      min={0}
                      max={3}
                      step={0.1}
                      value={tr.fadeOut}
                      onChange={(e) => updateTrack(tr.id, { fadeOut: Number(e.target.value) })}
                      className="w-full accent-amber-400"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* BARIS 2: 22 Efek Video Real-Time */}
      <div className="space-y-2 border-t border-white/10 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-300">
            <Sparkles className="h-3.5 w-3.5" />
            Efek Video ({fxLayers.length} aktif)
          </span>
          <div className="flex gap-1">
            {(['Kamera', 'Atmosfer', 'Optik'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveFxCat(cat)}
                className={`rounded-md px-2 py-1 text-[10px] font-semibold ${
                  activeFxCat === cat ? 'bg-cyan-500/30 text-cyan-100' : 'bg-white/5 text-white/60 hover:bg-white/10'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FX_CATALOG.filter((f) => f.category === activeFxCat).map((item) => {
            const active = fxLayers.some((l) => l.fx === item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleFx(item)}
                className={`rounded-full border px-2.5 py-1 text-[10px] font-medium transition ${
                  active
                    ? 'border-cyan-400 bg-cyan-500/25 text-cyan-100'
                    : 'border-white/15 bg-white/5 text-white/75 hover:bg-white/15'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        {fxLayers.length > 0 && (
          <div className="space-y-1.5 pt-1">
            {fxLayers.map((layer) => {
              const def = FX_CATALOG.find((c) => c.id === layer.fx);
              return (
                <div key={layer.id} className="flex items-center gap-2 rounded-lg bg-white/5 px-2.5 py-1.5">
                  <span className="w-28 truncate text-[11px] font-medium">{def?.label ?? layer.fx}</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={layer.intensity}
                    onChange={(e) =>
                      onFxLayersChange(
                        fxLayers.map((l) =>
                          l.id === layer.id ? { ...l, intensity: Number(e.target.value) } : l
                        )
                      )
                    }
                    className="flex-1 accent-cyan-400"
                  />
                  <span className="w-8 text-right text-[10px] text-white/70">{layer.intensity}%</span>
                  <button
                    type="button"
                    onClick={() => onFxLayersChange(fxLayers.filter((l) => l.id !== layer.id))}
                    className="text-red-300 hover:text-red-200"
                    title="Hapus efek"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* BARIS 2B: Stiker / Logo / PiP Gambar */}
      {onImageOverlaysChange && (
        <div className="space-y-2 border-t border-white/10 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-semibold text-fuchsia-300">
              <ImagePlus className="h-3.5 w-3.5" />
              Stiker / Logo / PiP ({imageOverlays.length})
            </span>
            <input
              ref={imgOverlayInputRef}
              type="file"
              accept="image/*,.png,.webp,.jpg,.jpeg"
              multiple
              onChange={handleUploadImageOverlay}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => imgOverlayInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 font-medium hover:bg-white/20"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              Upload Stiker / Logo
            </button>
          </div>
          {imageOverlays.length > 0 && (
            <div className="space-y-2">
              {imageOverlays.map((ov) => (
                <div key={ov.id} className="space-y-2 rounded-xl border border-white/10 bg-white/5 p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <img src={ov.url} alt={ov.name} className="h-7 w-7 shrink-0 rounded bg-black/40 object-contain" />
                      <span className="truncate font-medium">{ov.name}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeImageOverlay(ov)}
                      title="Hapus stiker"
                      className="rounded p-1 text-red-300 hover:bg-red-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[10px] text-white/70 sm:grid-cols-3">
                    <label className="space-y-0.5">
                      <span>X {Math.round(ov.x * 100)}%</span>
                      <input type="range" min={0} max={100} value={Math.round(ov.x * 100)} onChange={(e) => updateImageOverlay(ov.id, { x: Number(e.target.value) / 100 })} className="w-full accent-fuchsia-400" />
                    </label>
                    <label className="space-y-0.5">
                      <span>Y {Math.round(ov.y * 100)}%</span>
                      <input type="range" min={0} max={100} value={Math.round(ov.y * 100)} onChange={(e) => updateImageOverlay(ov.id, { y: Number(e.target.value) / 100 })} className="w-full accent-fuchsia-400" />
                    </label>
                    <label className="space-y-0.5">
                      <span>Ukuran {Math.round(ov.scale * 100)}%</span>
                      <input type="range" min={10} max={200} value={Math.round(ov.scale * 100)} onChange={(e) => updateImageOverlay(ov.id, { scale: Number(e.target.value) / 100 })} className="w-full accent-fuchsia-400" />
                    </label>
                    <label className="space-y-0.5">
                      <span>Opacity {ov.opacity}%</span>
                      <input type="range" min={10} max={100} value={ov.opacity} onChange={(e) => updateImageOverlay(ov.id, { opacity: Number(e.target.value) })} className="w-full accent-fuchsia-400" />
                    </label>
                    <label className="space-y-0.5">
                      <span>Rotasi {ov.rotate}°</span>
                      <input type="range" min={-180} max={180} value={ov.rotate} onChange={(e) => updateImageOverlay(ov.id, { rotate: Number(e.target.value) })} className="w-full accent-fuchsia-400" />
                    </label>
                    <div className="grid grid-cols-2 gap-1">
                      <label className="space-y-0.5">
                        <span>Mulai</span>
                        <input type="number" min={0} max={Math.max(0.5, totalDurationSec)} step={0.1} value={ov.startSec} onChange={(e) => updateImageOverlay(ov.id, { startSec: Math.max(0, Number(e.target.value) || 0) })} className="w-full rounded border border-white/15 bg-black/50 px-1 py-0.5 text-[10px] text-white" />
                      </label>
                      <label className="space-y-0.5">
                        <span>Akhir</span>
                        <input type="number" min={0.1} max={Math.max(1, totalDurationSec)} step={0.1} value={ov.endSec} onChange={(e) => updateImageOverlay(ov.id, { endSec: Math.max(ov.startSec + 0.1, Number(e.target.value) || 0.5) })} className="w-full rounded border border-white/15 bg-black/50 px-1 py-0.5 text-[10px] text-white" />
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* BARIS 3: 16 Transisi + Resolusi + SRT */}
      <div className="grid gap-3 border-t border-white/10 pt-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <span className="font-semibold text-pink-300">Transisi (16 Preset)</span>
          <select
            value={selectedTransition}
            onChange={(e) => onTransitionChange(e.target.value as ExtendedTransition)}
            className="w-full rounded-lg border border-white/20 bg-black/60 px-2.5 py-1.5 text-xs text-white focus:border-pink-400 focus:outline-none"
          >
            {EXTENDED_TRANSITIONS.map((tr) => (
              <option key={tr.key} value={tr.key}>
                [{tr.category}] {tr.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <span className="font-semibold text-emerald-300">Resolusi & Subtitle (.srt)</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['480p', '720p', '1080p'] as const).map((res) => (
              <button
                key={res}
                type="button"
                onClick={() => onResolutionChange(res)}
                className={`rounded-md border px-2 py-1 text-[10px] font-semibold ${
                  resolutionPreset === res
                    ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100'
                    : 'border-white/15 bg-white/5 text-white/70 hover:bg-white/15'
                }`}
              >
                {res}
              </button>
            ))}
            <input ref={srtInputRef} type="file" accept=".srt,text/plain" onChange={handleImportSrtFile} className="hidden" />
            <button
              type="button"
              onClick={() => srtInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2 py-1 text-[10px] hover:bg-white/15"
            >
              <FileText className="h-3 w-3" /> Import SRT
            </button>
            <button
              type="button"
              onClick={handleDownloadSrt}
              className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2 py-1 text-[10px] hover:bg-white/15"
            >
              <Download className="h-3 w-3" /> Export SRT
            </button>
          </div>
        </div>
      </div>

      {statusMsg && <p className="text-[11px] text-amber-200/90">{statusMsg}</p>}
    </div>
  );
}