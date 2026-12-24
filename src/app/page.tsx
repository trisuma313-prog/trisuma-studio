'use client';
import StudioDiscoveryHub from '@/components/StudioDiscoveryHub';
import StudioRoomWorkspace from '@/components/StudioRoomWorkspace';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import ProOfflineEditor from '@/components/ProOfflineEditor';
import VideoAdGenerator from '@/components/VideoAdGenerator';
import VideoSuperpowersPanel from '@/components/VideoSuperpowersPanel';
import PhotoStudio from '@/components/PhotoStudio';
import WorkspacePillDock, { WorkspaceMode } from '@/components/WorkspacePillDock';
import { TrisumaLogo } from '@/components/TrisumaLogo';
import { applyOfflinePhotoSkills } from '@/lib/offline-photo-engine';
import { resolveStackedSkills } from '@/lib/skill-registry';
import { supabase } from '@/lib/supabase';
import { getQuotaStatus, consumeOnlineQuota, DAILY_ONLINE_LIMIT } from '@/lib/studio-quota';
import {
  Loader2,
  AlertCircle,
  Copy,
  Check,
  Download,
  Clapperboard,
  ExternalLink,
  Sun,
  Moon,
  X,
  Sparkles,
  Film,
  Mic,
  Sliders,
} from 'lucide-react';

// ---------- Tipe ----------
interface StudioAsset {
  asset_type: string;
  storage_url: string;
  aspect_ratio?: string;
  label?: string;
}

interface VideoScene {
  scene: number;
  duration: string;
  camera_motion: string;
  visual_prompt: string;
  voiceover: string;
  screen_text: string;
}

interface PhotoGrading {
  brightness?: number;
  contrast?: number;
  saturation?: number;
  warmth?: number;
  sharpness?: number;
  vignette?: number;
  style_note?: string;
}

interface ScriptOutput {
  title?: string;
  technical_summary?: string;
  visual_prompt?: string;
  caption?: string;
  narration_vo?: string;
  video_scenes?: VideoScene[];
  photo_grading?: PhotoGrading;
}

interface HistoryItem {
  id: string | number;
  title: string | null;
  prompt: string | null;
  reference_media_url: string | null;
  status: string | null;
  created_at: string;
}

type Theme = 'dark' | 'light';
type VideoTab = 'opsiA' | 'opsiB' | 'tokoh' | 'generator';

const HIDDEN_KEY = 'trisuma_hidden_history_ids';
const THEME_KEY = 'trisuma_studio_theme';

const VIDEO_TABS: { id: VideoTab; label: string }[] = [
  { id: 'opsiA', label: 'Dari foto' },
  { id: 'opsiB', label: 'Finishing MP4' },
  { id: 'tokoh', label: 'Gerakkan tokoh' },
  { id: 'generator', label: 'Prompt Studio' },
];

export default function TrisumaStudioSuite() {
  const [theme, setTheme] = useState<Theme>('dark');
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceMode>('photo');
  const [showHub, setShowHub] = useState(true);
  const [activeRoom, setActiveRoom] = useState<string>('remix-foto');
  const [openProEditor, setOpenProEditor] = useState<boolean>(false);

  // Studio Foto
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState('3:4');
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [referencePreview, setReferencePreview] = useState<string | null>(null);

  const [isExecuting, setIsExecuting] = useState(false);
  const [statusLog, setStatusLog] = useState('Unggah foto, pilih preset atau skill, lalu klik Jalankan.');
  const [visualNote, setVisualNote] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [scriptOutput, setScriptOutput] = useState<ScriptOutput | null>(null);
  const [finalAssets, setFinalAssets] = useState<StudioAsset[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [quotaRemaining, setQuotaRemaining] = useState(DAILY_ONLINE_LIMIT);

  // Riwayat
  const [historyList, setHistoryList] = useState<HistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  // Studio Video
  const [videoTab, setVideoTab] = useState<VideoTab>('opsiA');
  const [videoSourceImageUrl, setVideoSourceImageUrl] = useState<string | null>(null);
  const [importedVideoFile, setImportedVideoFile] = useState<File | null>(null);
  const [isRenderingVideo, setIsRenderingVideo] = useState(false);
  const [renderedVideoUrl, setRenderedVideoUrl] = useState<string | null>(null);

  const previewRef = useRef<string | null>(null);
  const isLight = theme === 'light';

  const resolved = useMemo(() => resolveStackedSkills(prompt), [prompt]);
  const scenes = scriptOutput?.video_scenes ?? [];
  const activeScene = scenes[activeSceneIndex] ?? scenes[0] ?? null;

  // ---------- Efek awal ----------
  useEffect(() => {
    const current = document.documentElement.dataset.theme;
    if (current === 'light' || current === 'dark') setTheme(current);
    void fetchHistory();
    setQuotaRemaining(getQuotaStatus().remaining);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (previewRef.current?.startsWith('blob:')) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  // ---------- Util ----------
  const readHidden = (): string[] => {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(HIDDEN_KEY) || '[]');
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  };

  const toggleTheme = () => {
    const next: Theme = isLight ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // storage dibatasi
    }
  };

  const copyText = async (key: string, text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setErrorMsg('Gagal menyalin otomatis. Blok teksnya lalu salin manual.');
    }
  };

  const fetchHistory = async () => {
    setLoadingHistory(true);
    try {
      const { data } = await supabase
        .from('projects')
        .select('id, title, prompt, reference_media_url, status, created_at')
        .order('created_at', { ascending: false })
        .limit(30);
      if (data) {
        const hidden = readHidden();
        setHistoryList(
          (data as HistoryItem[]).filter((item) => !hidden.includes(String(item.id))).slice(0, 6)
        );
      }
    } catch {
      // tabel belum ada atau belum terisi
    } finally {
      setLoadingHistory(false);
    }
  };

  const clearAllHistory = () => {
    const allIds = historyList.map((i) => String(i.id));
    try {
      localStorage.setItem(HIDDEN_KEY, JSON.stringify(Array.from(new Set([...readHidden(), ...allIds]))));
    } catch {}
    setHistoryList([]);
    setStatusLog('Semua riwayat lokal telah dibersihkan.');
  };

  const hideHistoryItem = async (id: string | number) => {
    const key = String(id);
    try {
      localStorage.setItem(HIDDEN_KEY, JSON.stringify(Array.from(new Set([...readHidden(), key]))));
    } catch {
      // abaikan
    }
    setHistoryList((prev) => prev.filter((item) => String(item.id) !== key));
    try {
      await supabase.from('projects').delete().eq('id', id);
    } catch {
      // bila policy DELETE tidak aktif, item tetap disembunyikan secara lokal
    }
  };

  // ---------- Foto referensi ----------
  const replacePreview = (next: string | null) => {
    if (previewRef.current?.startsWith('blob:')) URL.revokeObjectURL(previewRef.current);
    previewRef.current = next;
    setReferencePreview(next);
  };

  const handleFile = (file: File) => {
    setReferenceFile(file);
    replacePreview(URL.createObjectURL(file));
    setFinalAssets([]);
    setScriptOutput(null);
    setVisualNote(null);
    setActiveSceneIndex(0);
  };

  const handleReset = () => {
    setReferenceFile(null);
    replacePreview(null);
    setPrompt('');
    setErrorMsg(null);
    setFinalAssets([]);
    setScriptOutput(null);
    setVisualNote(null);
    setActiveSceneIndex(0);
  };

  // ---------- Eksekusi Studio Foto ----------
  const handleExecutePhotoStudio = async () => {
    const activePrompt = prompt.trim();
    if (!activePrompt) {
      setErrorMsg('Pilih preset, skill, atau tulis perintah terlebih dahulu.');
      return;
    }
    if (isExecuting) return;

    const stacked = resolveStackedSkills(activePrompt);

    setIsExecuting(true);
    setErrorMsg(null);
    setVisualNote(null);
    setFinalAssets([]);
    setScriptOutput(null);
    setActiveSceneIndex(0);

    let onlineError: string | null = null;
    let generated: StudioAsset | null = null;

    try {
      const q = consumeOnlineQuota();
      setQuotaRemaining(q.remaining);
      if (!q.allowed) throw new Error('Kuota AI online hari ini sudah habis (3/3). Menggunakan mode offline & Prompt Studio tanpa batas.');
      let uploadedReferenceUrl: string | null = null;

      if (referenceFile) {
        setStatusLog('1/3 Mengunggah foto referensi...');
        const fileExt = referenceFile.name.split('.').pop() || 'jpg';
        const fileName = `photo_${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('trisuma-media')
          .upload(fileName, referenceFile);
        if (uploadError) throw new Error(`Gagal upload foto: ${uploadError.message}`);
        const { data: publicUrlData } = supabase.storage.from('trisuma-media').getPublicUrl(fileName);
        uploadedReferenceUrl = publicUrlData.publicUrl;
      }

      setStatusLog('2/3 Menyimpan sesi proyek...');
      const { data: projectData, error: projectError } = await supabase
        .from('projects')
        .insert({
          title: activePrompt.slice(0, 45),
          mode: 'photo_edit',
          prompt: activePrompt,
          reference_media_url: uploadedReferenceUrl,
          motion_settings: { skills: stacked.matchedSkills.map((s) => s.code) },
          status: 'queued',
        })
        .select()
        .single();
      if (projectError) throw new Error(`Gagal simpan proyek: ${projectError.message}`);

      setStatusLog(
        `3/3 Menjalankan Director Engine (${stacked.matchedSkills.length} skill via ${stacked.assignedAgents.join(' + ')})...`
      );
      const res = await fetch('/api/produce', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_id: projectData.id,
          prompt: activePrompt,
          reference_media_url: uploadedReferenceUrl,
          aspect_ratio: aspectRatio,
        }),
      });
      const apiResult = await res.json();
      if (!res.ok) throw new Error(apiResult.message || 'Gagal memproses visual.');

      if (apiResult.script) setScriptOutput(apiResult.script as ScriptOutput);
      if (apiResult.visualNote) setVisualNote(String(apiResult.visualNote));
      if (Array.isArray(apiResult.assets) && apiResult.assets[0]?.storage_url) {
        generated = apiResult.assets[0] as StudioAsset;
      }
    } catch (err) {
      onlineError = err instanceof Error ? err.message : 'Proses online gagal.';
    }

    if (generated) {
      setFinalAssets([generated]);
      setVideoSourceImageUrl(generated.storage_url);
      setStatusLog('Selesai. Foto, Narasi VO, Color Grading & Timeline Scene siap dipakai.');
    } else if (referencePreview) {
      try {
        setStatusLog(
          onlineError
            ? 'Proses online gagal. Menjalankan edit offline...'
            : 'Server tidak mengembalikan gambar. Menjalankan edit offline...'
        );
        const off = await applyOfflinePhotoSkills(referencePreview, activePrompt);
        const offAsset: StudioAsset = {
          asset_type: 'image',
          storage_url: off.dataUrl,
          aspect_ratio: aspectRatio,
          label: `Hasil offline: ${off.appliedEffects.join(', ')}`,
        };
        setFinalAssets([offAsset]);
        setVideoSourceImageUrl(off.dataUrl);
        const skippedNote = off.skipped.length
          ? ` Butuh AI online (belum diterapkan): ${off.skipped.join(', ')}.`
          : '';
        setVisualNote(`Diedit offline: ${off.appliedEffects.join(', ')}.${skippedNote}`);
        setStatusLog('Selesai (offline).');
        if (onlineError) setErrorMsg(`Catatan: ${onlineError}`);
      } catch (offErr) {
        setErrorMsg(offErr instanceof Error ? offErr.message : 'Mode offline gagal.');
        setStatusLog('Eksekusi terhenti.');
      }
    } else {
      setErrorMsg(onlineError || 'Server tidak mengembalikan gambar. Coba lagi sebentar lagi.');
      setStatusLog('Eksekusi terhenti.');
    }

    await fetchHistory();
    setIsExecuting(false);
  };

  // ---------- Studio Video ----------
  const handleRenderVideoOptionA = async () => {
    const targetImg = videoSourceImageUrl || finalAssets[0]?.storage_url;
    if (!targetImg) {
      setErrorMsg('Belum ada foto dari Studio Foto. Proses foto dulu atau unggah foto.');
      return;
    }
    setIsRenderingVideo(true);
    setErrorMsg(null);
    setStatusLog('Merender video dari foto...');
    try {
      const res = await fetch('/api/render-hyperframes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageUrl: targetImg,
          title: scriptOutput?.title || prompt.slice(0, 40),
          hook: scriptOutput?.narration_vo?.split('.')[0] || scriptOutput?.caption?.split('\n')[0] || '',
          prompt,
          motionPrompt: activeScene?.visual_prompt || scriptOutput?.visual_prompt || '',
          duration: 8,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal render video.');
      setRenderedVideoUrl(data.videoUrl);
      setStatusLog(`Selesai. ${data.engine}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal render video.');
      setStatusLog('Render video terhenti.');
    } finally {
      setIsRenderingVideo(false);
    }
  };

  const handleRenderVideoOptionB = async () => {
    if (!importedVideoFile) {
      setErrorMsg('Pilih file video .MP4 terlebih dahulu.');
      return;
    }
    setIsRenderingVideo(true);
    setErrorMsg(null);
    setStatusLog('Finishing video dengan overlay...');
    try {
      const fileName = `raw_vid_${Date.now()}.mp4`;
      const { error: upErr } = await supabase.storage.from('trisuma-media').upload(fileName, importedVideoFile);
      if (upErr) throw new Error(`Gagal unggah video: ${upErr.message}`);
      const { data: pubData } = supabase.storage.from('trisuma-media').getPublicUrl(fileName);
      const res = await fetch('/api/render-hyperframes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          importedVideoUrl: pubData.publicUrl,
          title: scriptOutput?.title || 'Trisuma Studio',
          hook: scriptOutput?.narration_vo?.split('.')[0] || scriptOutput?.caption?.split('\n')[0] || '',
          duration: 6,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal finishing video.');
      setRenderedVideoUrl(data.videoUrl);
      setStatusLog(`Selesai. ${data.engine}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal finishing video.');
      setStatusLog('Finishing video terhenti.');
    } finally {
      setIsRenderingVideo(false);
    }
  };

  const handleRenderRecipeVideo = async (recipeId: string) => {
    setErrorMsg(
      `Resep ${recipeId} berhasil dimuat, tetapi render resep belum terhubung ke server. Endpoint-nya perlu dibuat dulu.`
    );
  };

  const resultAsset = finalAssets[0] ?? null;

  const errorBox = errorMsg && (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-danger/40 bg-danger/10 px-3 py-2.5 text-xs text-ink"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
      <span className="flex-1">{errorMsg}</span>
      <button type="button" onClick={() => setErrorMsg(null)} aria-label="Tutup pesan" className="text-muted hover:text-ink">
        <X className="h-4 w-4" />
      </button>
    </div>
  );

  return (
    <div className="studio-ambient min-h-screen bg-bg pb-28 text-ink">
      {/* HEADER EKSKLUSIF MAHKOTA TRISULA */}
      <header className="sticky top-0 z-30 border-b border-amber-500/15 bg-bg/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <TrisumaLogo size={36} />
          <div className="flex items-center gap-2">
            <span className="hidden rounded-full border border-amber-600/40 bg-amber-500/15 px-2.5 py-1 text-[10px] font-bold tracking-wider text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-500 sm:inline-flex">
              DIRECTOR EDITION</span>
            <span className={`hidden rounded-full border px-2.5 py-1 text-[10px] font-bold tracking-wider sm:inline-flex ${isLight ? "border-emerald-700/40 bg-emerald-500/15 text-emerald-900" : "border-emerald-400/40 bg-emerald-400/15 text-emerald-300"}`}>Kuota AI: {quotaRemaining}/{DAILY_ONLINE_LIMIT}</span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isLight ? 'Beralih ke tema gelap' : 'Beralih ke tema terang'}
              className="rounded-xl border border-line bg-surface p-2 text-muted transition hover:border-amber-400/40 hover:text-amber-500"
            >
              {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* ===== Studio Foto (Google Photos + VivaVideo + KineMaster) ===== */}
      {activeWorkspace === 'photo' && (
        <main className="mx-auto max-w-6xl space-y-5 p-4 sm:p-6">
                          {showHub ? (
          <StudioDiscoveryHub
            onSelectMode={(m) => {
              setActiveWorkspace(m);
              setShowHub(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectPresetPrompt={(p, r, roomId) => {
              if (roomId) setActiveRoom(roomId);
              setPrompt(p);
              if (r) setAspectRatio(r);
              setActiveWorkspace('photo');
              setShowHub(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : null}

          {!showHub && activeWorkspace === 'photo' && !openProEditor && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setOpenProEditor(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-1.5 text-xs font-semibold text-ink shadow-sm transition hover:border-accent"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  Buka Editor Pro &amp; Semua Skill
                </button>
              </div>
              <StudioRoomWorkspace
                roomId={activeRoom}
                onBack={() => {
                  setShowHub(true);
                  setActiveWorkspace('photo');
                  setOpenProEditor(false);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onRunInMainEditor={(p, r) => {
                  setPrompt(p);
                  if (r) setAspectRatio(r);
                  setOpenProEditor(true);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </div>
          )}

          {!showHub && activeWorkspace === 'photo' && openProEditor && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setOpenProEditor(false)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-1.5 text-xs font-semibold text-ink shadow-sm transition hover:border-accent"
                >
                  &larr; Kembali ke Ruang
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowHub(true);
                    setOpenProEditor(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-raised px-3.5 py-1.5 text-xs font-medium text-muted transition hover:text-ink"
                >
                  Beranda
                </button>
              </div>
              <PhotoStudio
                roomId={activeRoom}
                previewUrl={referencePreview}
                resultUrl={videoSourceImageUrl ?? null}
                prompt={prompt}
                aspectRatio={aspectRatio}
                isExecuting={isExecuting}
                matchedNames={resolved.matchedSkills.map((s) => s.name)}
                droppedNames={resolved.droppedSkills.map((s) => s.name)}
                onPromptChange={setPrompt}
                onAspectRatioChange={setAspectRatio}
                onFile={handleFile}
                onExecute={() => void handleExecutePhotoStudio()}
                onReset={handleReset}
              />
            </div>
          )}


          {errorBox}

          <div className="flex items-center gap-2 text-xs text-muted">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span>{statusLog}</span>
          </div>

          {resultAsset && (
            <section className="space-y-4 rounded-3xl border border-amber-500/20 bg-surface/95 p-4 shadow-xl sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                <div>
                  <h2 className="text-sm font-bold text-ink">
                    {scriptOutput?.title || resultAsset.label || 'Hasil Studio'}
                  </h2>
                  {scriptOutput?.technical_summary && (
                    <p className="mt-0.5 text-xs text-muted">{scriptOutput.technical_summary}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={resultAsset.storage_url}
                    download={`trisuma_${Date.now()}.jpg`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-raised px-3 py-1.5 text-xs font-medium text-ink transition hover:border-amber-400/40"
                  >
                    <Download className="h-3.5 w-3.5" /> Unduh
                  </a>
                  <button
                    type="button"
                    onClick={() => setActiveWorkspace('video')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition hover:opacity-90"
                  >
                    <Clapperboard className="h-3.5 w-3.5" /> Jadikan Video
                  </button>
                </div>
              </div>

              {visualNote && (
                <p className="rounded-xl bg-raised px-3 py-2 text-xs text-muted">{visualNote}</p>
              )}

              {/* VIVAVIDEO-STYLE: NARASI VO + PROMPT + CAPTION */}
              {scriptOutput && (
                <div className="grid gap-3 md:grid-cols-2">
                  {scriptOutput.narration_vo && (
                    <div className="space-y-2 rounded-2xl border border-amber-500/20 bg-raised/80 p-3.5 md:col-span-2">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-500">
                          <Mic className="h-3.5 w-3.5" /> Narasi Voice-Over (Siap TTS / Dubbing)
                        </span>
                        <button
                          type="button"
                          onClick={() => void copyText('vo', scriptOutput.narration_vo || '')}
                          className="inline-flex items-center gap-1 text-xs font-medium text-amber-500"
                        >
                          {copiedKey === 'vo' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                          {copiedKey === 'vo' ? 'Tersalin' : 'Salin VO'}
                        </button>
                      </div>
                      <p className="text-xs leading-relaxed text-ink/90">{scriptOutput.narration_vo}</p>
                    </div>
                  )}

                  {scriptOutput.visual_prompt && (
                    <div className="space-y-2 rounded-2xl bg-raised p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold">Prompt Gabungan</span>
                        <button
                          type="button"
                          onClick={() => void copyText('vp', scriptOutput.visual_prompt || '')}
                          className="inline-flex items-center gap-1 text-xs text-accent"
                        >
                          {copiedKey === 'vp' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                          {copiedKey === 'vp' ? 'Tersalin' : 'Salin'}
                        </button>
                      </div>
                      <p className="text-xs leading-relaxed text-muted">{scriptOutput.visual_prompt}</p>
                    </div>
                  )}

                  {scriptOutput.caption && (
                    <div className="space-y-2 rounded-2xl bg-raised p-3.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold">Caption Media Sosial</span>
                        <button
                          type="button"
                          onClick={() => void copyText('cap', scriptOutput.caption || '')}
                          className="inline-flex items-center gap-1 text-xs text-accent"
                        >
                          {copiedKey === 'cap' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                          {copiedKey === 'cap' ? 'Tersalin' : 'Salin'}
                        </button>
                      </div>
                      <p className="whitespace-pre-wrap text-xs leading-relaxed text-muted">{scriptOutput.caption}</p>
                    </div>
                  )}
                </div>
              )}

              {/* GOOGLE PHOTOS-STYLE: REKOMENDASI COLOR GRADING */}
              {scriptOutput?.photo_grading && (
                <div className="rounded-2xl border border-line bg-raised/60 p-3.5">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Sliders className="h-3.5 w-3.5 text-amber-400" />
                    <span>Rekomendasi Color Grading (Buka di tab Editor)</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center sm:grid-cols-6">
                    {[
                      ['Brightness', scriptOutput.photo_grading.brightness],
                      ['Contrast', scriptOutput.photo_grading.contrast],
                      ['Saturation', scriptOutput.photo_grading.saturation],
                      ['Warmth', scriptOutput.photo_grading.warmth],
                      ['Sharpness', scriptOutput.photo_grading.sharpness],
                      ['Vignette', scriptOutput.photo_grading.vignette],
                    ].map(([label, val]) => (
                      <div key={String(label)} className="rounded-xl bg-surface p-2">
                        <div className="text-[10px] text-muted">{label}</div>
                        <div className="mt-0.5 text-xs font-bold text-amber-500">
                          {Number(val ?? 0) > 0 ? `+${val}` : val ?? 0}
                        </div>
                      </div>
                    ))}
                  </div>
                  {scriptOutput.photo_grading.style_note && (
                    <p className="mt-2 text-[11px] text-muted">{scriptOutput.photo_grading.style_note}</p>
                  )}
                </div>
              )}

              {/* KINEMASTER-STYLE: MULTI-SCENE TIMELINE DOCK */}
              {scenes.length > 0 && (
                <div className="space-y-3 rounded-2xl border border-amber-500/20 bg-raised/70 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
                      <Film className="h-3.5 w-3.5 text-amber-400" />
                      Timeline Storyboard ({scenes.length} Scene)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void copyText(
                          'all-scenes',
                          scenes
                            .map(
                              (s) =>
                                `Scene ${s.scene} (${s.duration})\nKamera: ${s.camera_motion}\nPrompt: ${s.visual_prompt}\nVO: ${s.voiceover}\nTeks Layar: ${s.screen_text}`
                            )
                            .join('\n\n')
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-amber-500"
                    >
                      {copiedKey === 'all-scenes' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {copiedKey === 'all-scenes' ? 'Tersalin' : 'Salin Semua Scene'}
                    </button>
                  </div>

                  {/* Deretan Kartu Scene Horizontal */}
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {scenes.map((sc, idx) => (
                      <button
                        key={sc.scene}
                        type="button"
                        onClick={() => setActiveSceneIndex(idx)}
                        className={`min-w-[145px] shrink-0 rounded-xl border p-2.5 text-left transition ${
                          idx === activeSceneIndex
                            ? 'border-amber-400 bg-amber-400/15 text-ink'
                            : 'border-line bg-surface text-muted hover:border-amber-400/40'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-bold">
                          <span className="text-amber-500">SCENE {sc.scene}</span>
                          <span>{sc.duration}</span>
                        </div>
                        <p className="mt-1 truncate text-[11px] font-medium text-ink">
                          {sc.screen_text || sc.camera_motion}
                        </p>
                      </button>
                    ))}
                  </div>

                  {/* Detail Scene Aktif */}
                  {activeScene && (
                    <div className="space-y-2 rounded-xl border border-line bg-surface p-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-amber-500">
                          Scene {activeScene.scene} ({activeScene.duration}) — {activeScene.camera_motion}
                        </span>
                        <button
                          type="button"
                          onClick={() => void copyText('scene-prompt', activeScene.visual_prompt)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-accent"
                        >
                          {copiedKey === 'scene-prompt' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                          {copiedKey === 'scene-prompt' ? 'Tersalin' : 'Salin Prompt Motion'}
                        </button>
                      </div>
                      <p className="text-muted">
                        <strong className="text-ink">Motion Prompt:</strong> {activeScene.visual_prompt}
                      </p>
                      <p className="text-muted">
                        <strong className="text-ink">Voice-Over:</strong> &ldquo;{activeScene.voiceover}&rdquo;
                      </p>
                      <p className="text-muted">
                        <strong className="text-ink">Teks Layar:</strong> {activeScene.screen_text}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* GOOGLE PHOTOS-STYLE: GALERI RIWAYAT */}
          <section className="studio-card-pro rounded-2xl border border-line bg-surface/90 p-4 backdrop-blur sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Galeri Riwayat ({historyList.length})</h2>              <div className="flex items-center gap-2">{historyList.length > 0 && (<button type="button" onClick={clearAllHistory} className="rounded-lg border border-danger/30 bg-danger/10 px-2.5 py-1 text-[11px] font-medium text-danger transition hover:bg-danger/20">Hapus Semua</button>)}
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                className="rounded-lg border border-line bg-raised px-3 py-1 text-xs font-medium text-ink transition hover:border-amber-400/50 hover:text-amber-500"
              >
                {showHistory ? 'Sembunyikan' : 'Tampilkan'}
              </button></div>
            </div>
            {showHistory && (
              <div className="mt-3 space-y-3">
                {loadingHistory && <p className="text-xs text-muted">Memuat riwayat...</p>}
                {!loadingHistory && historyList.length === 0 && (
                  <p className="text-xs text-muted">Belum ada riwayat. Karya yang kamu proses akan muncul di sini.</p>
                )}
                <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {historyList.map((item) => (
                    <div key={String(item.id)} className="flex items-center gap-3 rounded-xl bg-raised p-2.5">
                      {item.reference_media_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.reference_media_url}
                          alt=""
                          className="h-12 w-12 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="h-12 w-12 shrink-0 rounded-lg bg-line" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-medium">{item.title || 'Tanpa judul'}</div>
                        <div className="text-[11px] text-muted">{item.status || '-'}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (item.prompt) {
                            setPrompt(item.prompt);
                            setStatusLog('Prompt dari riwayat dimuat. Klik Jalankan untuk mengulang.');
                          }
                        }}
                        className="text-xs font-semibold text-amber-500"
                      >
                        Pakai
                      </button>
                      <button
                        type="button"
                        onClick={() => void hideHistoryItem(item.id)}
                        aria-label="Hapus dari riwayat"
                        className="text-muted hover:text-ink"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </main>
      )}

      {/* ===== Studio Video ===== */}
      {(activeWorkspace as string) === 'video' && (
        <main className="mx-auto max-w-4xl space-y-4 p-4 sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
          <div className="mb-4 flex items-center">
            <button
              type="button"
              onClick={() => {
                setShowHub(true);
                setActiveWorkspace('photo');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-1.5 text-xs font-semibold text-ink shadow-sm transition hover:border-accent"
            >
              &larr; Kembali ke Beranda
            </button>
          </div>

                        
<h2 className="text-xl font-extrabold tracking-tight text-amber-800 dark:text-amber-500">
                Studio Video
              </h2>
              <p className="text-sm text-muted">Jadikan hasil foto menjadi video, atau rapikan video gerakan nyata.</p>
            </div>
            <div className="flex gap-2">
              <a
                href="https://hailuoai.video/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-xs text-muted transition hover:text-ink"
              >
                Hailuo <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="https://klingai.com/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-xs text-muted transition hover:text-ink"
              >
                Kling <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <div className="flex gap-1 overflow-x-auto rounded-xl border border-line bg-surface p-1 whitespace-nowrap">
            {VIDEO_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setVideoTab(t.id)}
                className={`flex-1 rounded-lg px-2 py-2 text-xs transition sm:text-sm ${
                  videoTab === t.id ? 'border border-amber-600/30 bg-amber-500/15 font-bold text-amber-900 dark:border-amber-400/30 dark:bg-raised dark:text-amber-500' : 'text-muted hover:text-ink'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {errorBox}

          {videoTab === 'opsiA' && (
            <section className="studio-card-pro space-y-4 rounded-2xl border border-line bg-surface/90 p-5 backdrop-blur">
              <h3 className="text-sm font-medium">Render dari hasil Studio Foto</h3>
              {videoSourceImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={videoSourceImageUrl}
                  alt="Sumber video"
                  className="max-h-64 w-full rounded-xl bg-black object-contain"
                />
              ) : (
                <div className="rounded-xl border border-dashed border-line p-8 text-center text-xs text-muted">
                  Proses foto di Studio Foto lebih dulu untuk menjadikannya sumber video.
                </div>
              )}
              <button
                type="button"
                disabled={isRenderingVideo || !videoSourceImageUrl}
                onClick={() => void handleRenderVideoOptionA()}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 py-2.5 text-sm font-bold text-slate-950 shadow-md transition hover:from-amber-400 hover:to-amber-500 disabled:bg-none disabled:bg-raised disabled:text-muted disabled:border disabled:border-line disabled:shadow-none"
              >
                {isRenderingVideo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Clapperboard className="h-4 w-4" />}
                Render video MP4
              </button>
            </section>
          )}

          {videoTab === 'opsiB' && (
            <section className="space-y-3 rounded-2xl border border-line bg-surface p-4">
              <h3 className="text-sm font-medium">Finishing video gerakan nyata</h3>
              <p className="text-xs text-muted">
                Unggah video dari Hailuo atau Kling untuk diberi judul dan teks otomatis.
              </p>
              <input
                type="file"
                accept="video/mp4,video/*"
                onChange={(e) => setImportedVideoFile(e.target.files?.[0] || null)}
                className="block w-full cursor-pointer text-xs text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-raised file:px-3 file:py-1.5 file:text-xs file:text-ink"
              />
              <button
                type="button"
                disabled={isRenderingVideo || !importedVideoFile}
                onClick={() => void handleRenderVideoOptionB()}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 py-2.5 text-sm font-bold text-slate-950 shadow-md transition hover:from-amber-400 hover:to-amber-500 disabled:bg-none disabled:bg-raised disabled:text-muted disabled:border disabled:border-line disabled:shadow-none"
              >
                {isRenderingVideo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Clapperboard className="h-4 w-4" />}
                Render finishing MP4
              </button>
            </section>
          )}

          {videoTab === 'tokoh' && (
            <VideoSuperpowersPanel
              isLight={isLight}
              subBoxBg="bg-surface border border-line"
              baseTopic={scriptOutput?.title || prompt.slice(0, 60)}
              sourceImageUrl={videoSourceImageUrl}
              isRenderingVideo={isRenderingVideo}
              onRenderRecipeVideo={handleRenderRecipeVideo}
            />
          )}

          {videoTab === 'generator' && <VideoAdGenerator />}

          <p className="text-xs text-muted">{statusLog}</p>

          {renderedVideoUrl && (
            <section className="space-y-3 rounded-2xl border border-line bg-surface p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Video siap diunduh</span>
                <a
                  href={renderedVideoUrl}
                  download={`trisuma_video_${Date.now()}.mp4`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950"
                >
                  <Download className="h-3.5 w-3.5" /> Unduh MP4
                </a>
              </div>
              <video src={renderedVideoUrl} controls autoPlay loop className="mx-auto max-h-96 w-full rounded-xl bg-black" />
            </section>
          )}
        </main>
      )}

      {/* Dock bawah dihilangkan karena navigasi sudah lengkap di atas */}
    </div>
  );
}