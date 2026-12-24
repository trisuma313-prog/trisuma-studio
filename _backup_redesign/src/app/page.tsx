'use client';
import ProOfflineEditor from '@/components/ProOfflineEditor';
import { applyOfflinePhotoSkills } from '@/lib/offline-photo-engine';
import VideoAdGenerator from "@/components/VideoAdGenerator";

import React, { useState, useEffect, useMemo } from 'react';
import PhotoStudioDock from '@/components/PhotoStudioDock';
import CreateHubTemplates from '@/components/CreateHubTemplates';
import WorkspacePillDock from '@/components/WorkspacePillDock';
import { supabase } from '@/lib/supabase';
import VideoSuperpowersPanel from '@/components/VideoSuperpowersPanel';
import {
  PHOTO_STUDIO_SKILLS,
  PhotoSkillDefinition,
  SkillCategory,
  resolveStackedSkills,
} from '@/lib/photo-skills';
import {
  Crown, Upload, Wand2, Loader2, Camera, AlertCircle,
  Copy, Check, Share2, Download, Sparkles, Search,
  ChevronDown, ChevronUp, Film, Clapperboard, ExternalLink,
  X, History, SplitSquareHorizontal, BookmarkCheck, Sun, Moon
} from 'lucide-react';

const CATEGORIES: SkillCategory[] = [
  'Restorasi',
  'Fotografi',
  'Cahaya',
  'Film & Era',
  'Futuristik',
  'Alam',
  'Branding',
  'Seni',
  '3D & Anime',
];

const SIGNATURE_PRESETS = [
  {
    label: '🍜 Foto Produk UMKM / Kuliner',
    ratio: '1:1',
    prompt: '/umkm /productphoto /macrophoto /depthoffield sajian kuliner khas Nusantara hangat di atas meja kayu estetis dengan pencahayaan studio komersial',
  },
  {
    label: '📷 Foto Keluarga Jadul',
    ratio: '3:4',
    prompt: '/warnai /photorealistic /portrait perbaiki foto keluarga lama agar tajam HD, hilangkan goresan dan lipatan tanpa mengubah wajah asli',
  },
  {
    label: '📖 Sampul E-Book & Konten Digital',
    ratio: '3:4',
    prompt: '/posterdesign /cinematicphoto /volumetriclight /luxury ilustrasi sampul buku inspiratif modern dengan komposisi bersih dan pencahayaan dramatis',
  },
  {
    label: '🌅 Potret Senja Sinematik',
    ratio: '9:16',
    prompt: '/portrait /goldenhour /bokeh /kodak potret hangat penuh emosi dengan cahaya matahari terbenam keemasan',
  },
];

export default function TrisumaStudioSuite() {
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [activeWorkspace, setActiveWorkspace] = useState<'photo' | 'video'>('photo');

  // State Studio Foto
  const [prompt, setPrompt] = useState('');
  const [openDropdownCat, setOpenDropdownCat] = useState<SkillCategory | null>(null);
  const [searchSkill, setSearchSkill] = useState('');
  const [aspectRatio, setAspectRatio] = useState('3:4');
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [referencePreview, setReferencePreview] = useState<string | null>(null);
  const [activeTemplateFilter, setActiveTemplateFilter] = useState<string>('none');

  // State Before/After Slider
  const [sliderPos, setSliderPos] = useState<number>(50);

  // State Riwayat Karya Supabase
  const [historyList, setHistoryList] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [isExecuting, setIsExecuting] = useState(false);
  const [statusLog, setStatusLog] = useState<string>('Siap berkreasi. Unggah foto atau pilih preset untuk memulai.');
  const [visualNote, setVisualNote] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [scriptOutput, setScriptOutput] = useState<any>(null);
  const [finalAssets, setFinalAssets] = useState<any[]>([]);
  const [selectedHistoryIds, setSelectedHistoryIds] = useState<string[]>([]);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const [videoDockTab, setVideoDockTab] = useState<'opsiA' | 'opsiB' | 'generator'>('opsiA');
  const [photoDockTab, setPhotoDockTab] = useState<'upload' | 'preset' | 'prompt' | 'history'>('preset');
  const [hiddenHistoryIds, setHiddenHistoryIds] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        return JSON.parse(localStorage.getItem('trisuma_hidden_history_ids') || '[]');
      } catch {
        return [];
      }
    }
    return [];
  });

  const hideHistoryIds = async (ids: string[]) => {
    if (ids.length === 0) return;
    const merged = Array.from(new Set([...hiddenHistoryIds, ...ids]));
    setHiddenHistoryIds(merged);
    if (typeof window !== 'undefined') {
      localStorage.setItem('trisuma_hidden_history_ids', JSON.stringify(merged));
    }
    setSelectedHistoryIds((prev) => prev.filter((id) => !ids.includes(id)));
    // Coba hapus juga dari Supabase jika policy DELETE aktif
    try {
      setHistoryList((prev) => prev.filter((item) => !ids.includes(String(item.id))));
      await supabase.from('projects').delete().in('id', ids);
    } catch {}
  };
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // State Studio Video (HyperFrames)
  const [videoSourceImageUrl, setVideoSourceImageUrl] = useState<string | null>(null);
  const [importedVideoFile, setImportedVideoFile] = useState<File | null>(null);
  const [isRenderingVideo, setIsRenderingVideo] = useState(false);
  const [renderedVideoUrl, setRenderedVideoUrl] = useState<string | null>(null);

  const isLight = theme === 'light';

  const toggleTheme = () => {
    const next = isLight ? 'dark' : 'light';
    setTheme(next);
    try {
      localStorage.setItem('trisuma_studio_theme', next);
    } catch {
      // Abaikan jika storage dibatasi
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
        let hidden: string[] = [];
        if (typeof window !== 'undefined') {
          try {
            hidden = JSON.parse(localStorage.getItem('trisuma_hidden_history_ids') || '[]');
          } catch {}
        }
        const filtered = data.filter((item: any) => !hidden.includes(String(item.id))).slice(0, 6);
        setHistoryList(filtered);
      }
    } catch {
      // Abaikan jika tabel belum terisi
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem('trisuma_studio_theme');
      if (saved === 'light' || saved === 'dark') {
        setTheme(saved);
      }
    } catch {
      // Gunakan default dark
    }
    fetchHistory();
  }, []);

  const { matchedSkills, assignedAgents } = useMemo(
    () => resolveStackedSkills(prompt),
    [prompt]
  );

  const dropdownSkills = useMemo(() => {
    const q = searchSkill.trim().toLowerCase();
    if (q) {
      return PHOTO_STUDIO_SKILLS.filter(
        (s) =>
          s.code.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q)
      );
    }
    if (!openDropdownCat) return [];
    return PHOTO_STUDIO_SKILLS.filter((s) => s.category === openDropdownCat);
  }, [openDropdownCat, searchSkill]);

  if (!mounted) return null;

  const copyText = (key: string, text: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const toggleSkillInPrompt = (skill: PhotoSkillDefinition) => {
    const exists = matchedSkills.some((m) => m.code === skill.code);
    if (exists) {
      const cleaned = prompt
        .split(/\s+/)
        .filter((t) => t.toLowerCase() !== skill.code.toLowerCase())
        .join(' ');
      setPrompt(cleaned ? `${cleaned} ` : '');
    } else {
      setPrompt(`${skill.code} ${prompt}`.trim() + ' ');
    }
    setOpenDropdownCat(null);
    setSearchSkill('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReferenceFile(file);
    setReferencePreview(URL.createObjectURL(file));
    setSliderPos(50);
  };

  const handleExecutePhotoStudio = async () => {
    if (!prompt.trim()) {
      setErrorMsg('Pilih preset instan, kode skill dari dropdown, atau tulis perintah terlebih dahulu!');
      return;
    }

    setIsExecuting(true);
    setErrorMsg(null);
    setVisualNote(null);
    setFinalAssets([]);
    setScriptOutput(null);

    try {
      let uploadedReferenceUrl: string | null = referencePreview?.startsWith('http') ? referencePreview : null;

      if (referenceFile) {
        setStatusLog('1/3 Mengunggah foto referensi ke Studio Cloud...');
        const fileExt = referenceFile.name.split('.').pop();
        const fileName = `photo_${Date.now()}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('trisuma-media')
          .upload(fileName, referenceFile);

        if (uploadError) throw new Error(`Gagal upload foto: ${uploadError.message}`);

        const { data: publicUrlData } = supabase.storage
          .from('trisuma-media')
          .getPublicUrl(fileName);

        uploadedReferenceUrl = publicUrlData.publicUrl;
      }

      setStatusLog('2/3 Menyimpan sesi ke database TRISUMA STUDIO...');
      const { data: projectData, error: projectError } = await supabase
        .from('projects')
        .insert({
          title: prompt.slice(0, 45),
          mode: 'photo_edit',
          prompt,
          reference_media_url: uploadedReferenceUrl,
          motion_settings: { skills: matchedSkills.map((s) => s.code) },
          status: 'queued',
        })
        .select()
        .single();

      if (projectError) throw new Error(`Gagal simpan proyek: ${projectError.message}`);

      setStatusLog(`3/3 Mengeksekusi ${matchedSkills.length} Skill via ${assignedAgents.join(' + ')}...`);
      const res = await fetch('/api/produce', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          project_id: projectData.id,
          prompt,
          reference_media_url: uploadedReferenceUrl,
          aspect_ratio: aspectRatio,
        }),
      });

      const apiResult = await res.json();
      if (!res.ok) throw new Error(apiResult.message || 'Gagal memproses visual.');

      if (apiResult.script) setScriptOutput(apiResult.script);
      if (apiResult.visualNote) setVisualNote(apiResult.visualNote);
      if (Array.isArray(apiResult.assets)) {
        setFinalAssets(apiResult.assets);
        if (apiResult.assets[0]?.storage_url) {
          setVideoSourceImageUrl(apiResult.assets[0].storage_url);
        }
      }

      await fetchHistory();
      // Jika API tidak mengembalikan gambar (misal kuota 429 / offline) & ada foto referensi, jalankan Mesin Offline otomatis
      const hasGeneratedImg = Boolean(
        apiResult?.assets && apiResult.assets.length > 0 && apiResult.assets[0]?.storage_url
      );
      if (!hasGeneratedImg && referencePreview) {
        try {
          setStatusLog('Kuota API penuh / offline â€” menjalankan Mesin Edit Foto Offline...');
          const off = await applyOfflinePhotoSkills(referencePreview, prompt);
          const offAsset = {
            asset_type: 'image',
            storage_url: off.dataUrl,
            aspect_ratio: aspectRatio || '3:4',
            label: `Hasil Offline (${off.appliedEffects.join(', ')})`,
          };
          setFinalAssets([offAsset]);
          setVideoSourceImageUrl(off.dataUrl);
          setVisualNote(`âš¡ Diedit Offline: ${off.appliedEffects.join(' â€¢ ')}`);
          setStatusLog(`Selesai (Offline)! Efek diterapkan: ${off.appliedEffects.join(', ')}. Geser slider Before/After!`);
        } catch (offErr: any) {
          setStatusLog(`Selesai! (Mode offline gagal: ${offErr?.message || 'Cek foto referensi'})`);
        }
      } else {
        setStatusLog('Selesai! Geser slider Before/After untuk membandingkan hasil atau unduh.');
      }
    } catch (err: any) {
      setErrorMsg(err.message);
      setStatusLog('Eksekusi terhenti karena kendala di atas.');
    } finally {
      setIsExecuting(false);
    }
  };

  const handleRenderVideoOptionA = async () => {
    const targetImg = videoSourceImageUrl || finalAssets[0]?.storage_url;
    if (!targetImg) {
      setErrorMsg('Belum ada foto dari Studio Foto. Proses foto dulu atau unggah foto!');
      return;
    }

    setIsRenderingVideo(true);
    setErrorMsg(null);
    setStatusLog('Studio Video (Opsi A): Merender video MP4 via HyperFrames...');

    try {
      const res = await fetch('/api/render-hyperframes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageUrl: targetImg,
          title: scriptOutput?.title || prompt.slice(0, 40),
          hook: scriptOutput?.caption?.split('\n')[0] || '',
          prompt,
          motionPrompt: scriptOutput?.visual_prompt || '',
          duration: 8,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal render Opsi A.');
      setRenderedVideoUrl(data.videoUrl);
      setStatusLog(`Selesai! ${data.engine}`);
    } catch (err: any) {
      setErrorMsg(err.message);
      setStatusLog('Render video terhenti.');
    } finally {
      setIsRenderingVideo(false);
    }
  };

  const handleRenderVideoOptionB = async () => {
    if (!importedVideoFile) {
      setErrorMsg('Pilih file video .MP4 dari Hailuo/Kling terlebih dahulu!');
      return;
    }

    setIsRenderingVideo(true);
    setErrorMsg(null);
    setStatusLog('Studio Video (Opsi B): Finishing video MP4 dengan HyperFrames Overlay...');

    try {
      const fileName = `raw_vid_${Date.now()}.mp4`;
      const { error: upErr } = await supabase.storage
        .from('trisuma-media')
        .upload(fileName, importedVideoFile);
      if (upErr) throw new Error(`Gagal unggah video: ${upErr.message}`);

      const { data: pubData } = supabase.storage.from('trisuma-media').getPublicUrl(fileName);
      const res = await fetch('/api/render-hyperframes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          importedVideoUrl: pubData.publicUrl,
          title: scriptOutput?.title || 'TRISUMA STUDIO',
          hook: scriptOutput?.caption?.split('\n')[0] || '',
          duration: 6,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Gagal finishing Opsi B.');
      setRenderedVideoUrl(data.videoUrl);
      setStatusLog(`Selesai! ${data.engine}`);
    } catch (err: any) {
      setErrorMsg(err.message);
      setStatusLog('Finishing video terhenti.');
    } finally {
      setIsRenderingVideo(false);
    }
  };

  // Token kelas dinamis Tema Terang vs Tema Gelap
  const pageBg = isLight ? 'bg-slate-100 text-slate-900' : 'bg-[#070B14] text-slate-100';
  const headerBg = isLight
    ? 'border-b border-slate-200 bg-white/95 shadow-sm'
    : 'border-b border-cyan-500/20 bg-[#0B1221]/95';
  const cardBg = isLight
    ? 'bg-white border border-slate-200 shadow-sm'
    : 'bg-[#0D1627] border border-slate-800';
  const subBoxBg = isLight
    ? 'bg-slate-50 border border-slate-200'
    : 'bg-slate-950 border border-slate-800';
  const inputBg = isLight
    ? 'bg-white border border-slate-300 text-slate-900 focus:border-blue-600'
    : 'bg-slate-950 border border-slate-700 text-cyan-200 focus:border-cyan-400';

  return (
    <div className={`min-h-screen pb-24 font-sans transition-colors duration-300 ${pageBg}`}>
      <header className={`${headerBg} backdrop-blur-md px-6 py-4 flex flex-wrap items-center justify-between gap-4 sticky top-0 z-30 transition-colors duration-300`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/30">
            <Crown className="w-6 h-6 text-slate-950" />
          </div>
          <div>
            <h1 className={`text-xl font-extrabold tracking-wider ${isLight ? 'text-blue-700' : 'bg-gradient-to-r from-cyan-300 to-blue-400 bg-clip-text text-transparent'}`}>
              TRISUMA STUDIO PRO V4.7
            </h1>
            <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              AI Creative Studio • Tema Gelap/Terang • Before/After Slider • HyperFrames
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* SAKLAR TEMA GELAP / TERANG */}
          <button
            type="button"
            onClick={toggleTheme}
            title={isLight ? 'Beralih ke Tema Gelap (Malam)' : 'Beralih ke Tema Terang (Siang)'}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition ${
              isLight
                ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-amber-300'
            }`}
          >
            {isLight ? (
              <>
                <Moon className="w-4 h-4 text-indigo-600" /> Mode Gelap
              </>
            ) : (
              <>
                <Sun className="w-4 h-4 text-amber-400" /> Mode Terang
              </>
            )}
          </button>

          {/* SAKLAR RUANG KERJA */}
          {/* Tab switcher dipindah ke Floating Bottom Pill Dock */}
        </div>
      </header>

      {activeWorkspace === 'photo' && (
        <main className="max-w-5xl mx-auto p-4 sm:p-6 space-y-4 w-full">
          <input
            id="photo-dock-file-input"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          <PhotoStudioDock
            isLight={isLight}
            previewUrl={referencePreview}
            activeFilter={activeTemplateFilter}
            prompt={prompt}
            aspectRatio={aspectRatio}
            isExecuting={isExecuting}
            onPromptChange={(val) => setPrompt(val)}
            onAspectRatioChange={(val) => setAspectRatio(val)}
            onUploadClick={() => document.getElementById('photo-dock-file-input')?.click()}
            onExecute={(overridePrompt) => {
              if (overridePrompt) setPrompt(overridePrompt);
              setTimeout(() => { handleExecutePhotoStudio(); }, 50);
            }}
            onReset={() => {
              setReferenceFile(null);
              setReferencePreview(null);
              setActiveTemplateFilter('none');
              setPrompt('');
              setErrorMsg(null);
            }}
          />

          <CreateHubTemplates
            isLight={isLight}
            previewUrl={referencePreview}
            activeFilter={activeTemplateFilter}
            onSelectTemplate={(tpl) => {
              setPrompt(tpl.prompt);
              setActiveTemplateFilter(tpl.previewFilter);
              setStatusLog(`Template dipilih: ${tpl.title}`);
            }}
          />
          {errorMsg && (
            <div className={`max-w-4xl mx-auto rounded-2xl border p-3 text-xs font-medium flex items-start gap-2 ${isLight ? 'bg-red-50 border-red-200 text-red-700' : 'bg-red-950/50 border-red-800 text-red-200'}`}>
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className={`max-w-4xl mx-auto rounded-2xl border px-4 py-2.5 text-xs ${isLight ? 'bg-white border-slate-200 text-slate-600' : 'bg-slate-900/70 border-slate-800 text-slate-300'}`}>
            Status: {statusLog}
          </div>
        </main>
      )}

      {/* RUANG KERJA 2: STUDIO VIDEO */}
      {activeWorkspace === 'video' && (
        <main className="max-w-5xl mx-auto p-6 space-y-6">
          <div className={`rounded-2xl p-6 space-y-5 transition-colors duration-300 ${cardBg}`}>
            <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-4 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
              <div>
                <h2 className={`text-base font-extrabold uppercase tracking-wider ${isLight ? 'text-purple-700' : 'text-purple-300'}`}>
                  Studio Video HyperFrames (1080×1920 30FPS MP4)
                </h2>
                <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                  Jadikan hasil Studio Foto menjadi video sinematik atau bungkus video gerakan nyata dari Hailuo/Kling.
                </p>
              </div>
              <div className="flex gap-2">
                <a href="https://hailuoai.video/" target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-blue-600/15 border border-blue-500/40 text-blue-600 dark:text-blue-300 text-xs font-semibold flex items-center gap-1">
                  Hailuo AI <ExternalLink className="w-3 h-3" />
                </a>
                <a href="https://klingai.com/" target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-purple-600/15 border border-purple-500/40 text-purple-600 dark:text-purple-300 text-xs font-semibold flex items-center gap-1">
                  Kling AI <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>

            
            {/* Studio Video Dock Tab Bar Minimalis */}
            <div className={`flex flex-wrap items-center justify-center gap-1.5 p-1.5 rounded-2xl border shadow-sm mb-4 max-w-2xl mx-auto ${isLight ? 'bg-white border-slate-200' : 'bg-slate-900/90 border-slate-800'}`}>
              <button
                type="button"
                onClick={() => setVideoDockTab('opsiA')}
                className={`flex-1 min-w-[140px] py-2 px-3 rounded-xl text-xs font-bold transition ${
                  videoDockTab === 'opsiA'
                    ? 'bg-blue-600 text-white shadow'
                    : isLight ? 'text-slate-600 hover:bg-slate-100' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                Opsi A: Studio Foto
              </button>
              <button
                type="button"
                onClick={() => setVideoDockTab('opsiB')}
                className={`flex-1 min-w-[140px] py-2 px-3 rounded-xl text-xs font-bold transition ${
                  videoDockTab === 'opsiB'
                    ? 'bg-emerald-600 text-white shadow'
                    : isLight ? 'text-slate-600 hover:bg-slate-100' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                Opsi B: Finishing MP4
              </button>
              <button
                type="button"
                onClick={() => setVideoDockTab('generator')}
                className={`flex-1 min-w-[140px] py-2 px-3 rounded-xl text-xs font-bold transition ${
                  videoDockTab === 'generator'
                    ? 'bg-amber-600 text-white shadow'
                    : isLight ? 'text-slate-600 hover:bg-slate-100' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                Generator Prompt
              </button>
            </div>
            <div className="max-w-3xl mx-auto w-full space-y-4">
              {videoDockTab === 'opsiA' && (
              <div className={`p-4 rounded-xl space-y-3 ${subBoxBg}`}>
                <div className={`text-xs font-bold uppercase ${isLight ? 'text-blue-700' : 'text-cyan-300'}`}>Opsi A: Render dari Hasil Studio Foto</div>
                {videoSourceImageUrl ? (
                  <img src={videoSourceImageUrl} alt="Sumber Video" className="w-full max-h-56 object-contain rounded-lg bg-black" />
                ) : (
                  <div className="p-8 border border-dashed border-slate-400/40 rounded-lg text-center text-xs text-slate-500">
                    Proses foto di tab Studio Foto terlebih dahulu untuk menjadikannya sumber video.
                  </div>
                )}
                <button
                  type="button"
                  disabled={isRenderingVideo || !videoSourceImageUrl}
                  onClick={handleRenderVideoOptionA}
                  className="w-full py-2.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  {isRenderingVideo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Clapperboard className="w-4 h-4" />}
                  Render Video MP4 (Opsi A)
                </button>
              </div>

              )}
              {videoDockTab === 'opsiB' && (
              <div className={`p-4 rounded-xl space-y-3 ${subBoxBg}`}>
                <div className={`text-xs font-bold uppercase ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`}>Opsi B: Finishing Video Gerakan Nyata (.MP4)</div>
                <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                  Unggah video mentah dari Hailuo / Kling untuk diberi bingkai sinematik, judul, dan teks otomatis oleh HyperFrames:
                </p>
                <input
                  type="file"
                  accept="video/mp4,video/*"
                  onChange={(e) => setImportedVideoFile(e.target.files?.[0] || null)}
                  className="block w-full text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-emerald-500 file:text-slate-950 cursor-pointer"
                />
                <button
                  type="button"
                  disabled={isRenderingVideo || !importedVideoFile}
                  onClick={handleRenderVideoOptionB}
                  className="w-full py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  {isRenderingVideo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Clapperboard className="w-4 h-4" />}
                  Render Finishing MP4 (Opsi B)
                </button>
              </div>
              )}
            </div>
            {videoDockTab === 'generator' && <VideoAdGenerator />}


            <div className={`p-3 rounded-xl text-xs font-medium ${subBoxBg} ${isLight ? 'text-blue-800' : 'text-cyan-300'}`}>
              Status: {statusLog}
            </div>

            {renderedVideoUrl && (
              <div className={`p-4 rounded-xl space-y-3 ${subBoxBg}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-purple-500 uppercase">Hasil Video MP4 Siap Unduh</span>
                  <a
                    href={renderedVideoUrl}
                    download={`trisuma_video_${Date.now()}.mp4`}
                    className="px-3 py-1.5 rounded-lg bg-purple-500 text-white font-bold text-xs flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" /> Unduh MP4
                  </a>
                </div>
                <video src={renderedVideoUrl} controls autoPlay loop className="w-full max-h-96 rounded-lg bg-black mx-auto" />
              </div>
            )}
          </div>
        </main>
      )}
      {(activeWorkspace as string) === 'editor' && <ProOfflineEditor isLight={isLight} />}
      <WorkspacePillDock
        active={activeWorkspace}
        isLight={isLight}
        onChange={(mode) => setActiveWorkspace(mode)}
      />
    </div>
  );
}



