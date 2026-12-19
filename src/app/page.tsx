'use client';
import ProOfflineEditor from '@/components/ProOfflineEditor';
import { applyOfflinePhotoSkills } from '@/lib/offline-photo-engine';
import VideoAdGenerator from "@/components/VideoAdGenerator";

import React, { useState, useEffect, useMemo } from 'react';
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

  // State Before/After Slider
  const [sliderPos, setSliderPos] = useState<number>(50);

  // State Riwayat Karya Supabase
  const [historyList, setHistoryList] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [isExecuting, setIsExecuting] = useState(false);
  const [statusLog, setStatusLog] = useState<string>('TRISUMA STUDIO V4.7 siap. Unggah foto lalu tulis sentuhan ajaibmu!');
  const [visualNote, setVisualNote] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [scriptOutput, setScriptOutput] = useState<any>(null);
  const [finalAssets, setFinalAssets] = useState<any[]>([]);
  const [selectedHistoryIds, setSelectedHistoryIds] = useState<string[]>([]);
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
    <div className={`min-h-screen font-sans transition-colors duration-300 ${pageBg}`}>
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
          <div className={`flex items-center gap-1.5 p-1.5 rounded-xl border ${isLight ? 'bg-slate-100 border-slate-300' : 'bg-slate-950 border-slate-800'}`}>
            <button
              type="button"
              onClick={() => setActiveWorkspace('photo')}
              className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition ${
                activeWorkspace === 'photo'
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow'
                  : isLight
                  ? 'text-slate-600 hover:text-slate-900'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Camera className="w-4 h-4" /> Studio Foto
            </button>
            <button
              type="button"
              onClick={() => setActiveWorkspace('video')}
              className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition ${
                activeWorkspace === 'video'
                  ? 'bg-gradient-to-r from-purple-500 to-indigo-600 text-white shadow'
                  : isLight
                  ? 'text-slate-600 hover:text-slate-900'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Film className="w-4 h-4" /> Studio Video
            </button>
            <button
              type="button"
              onClick={() => setActiveWorkspace('editor' as any)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                (activeWorkspace as string) === 'editor'
                  ? 'bg-emerald-500 text-slate-950 shadow'
                  : isLight
                  ? 'text-slate-600 hover:bg-slate-200'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Sparkles className="w-4 h-4" /> Editor Pro
            </button>
          </div>
        </div>
      </header>

      {activeWorkspace === 'photo' && (
        <main className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* PANEL KIRI */}
          <section className={`lg:col-span-5 space-y-4 rounded-2xl p-5 transition-colors duration-300 ${cardBg}`}>
            {/* PRESET INSTAN */}
            <div>
              <label className={`text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 mb-2 ${isLight ? 'text-emerald-700' : 'text-emerald-400'}`}>
                <BookmarkCheck className="w-3.5 h-3.5" /> Preset Instan Kreator & UMKM (1-Klik)
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {SIGNATURE_PRESETS.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setPrompt(p.prompt);
                      setAspectRatio(p.ratio);
                    }}
                    className={`p-2 rounded-lg border text-left text-[11px] font-medium transition line-clamp-1 ${
                      isLight
                        ? 'bg-slate-50 hover:bg-emerald-50 border-slate-200 hover:border-emerald-400 text-slate-800'
                        : 'bg-slate-900 hover:bg-emerald-500/15 border-slate-800 hover:border-emerald-400/60 text-slate-200'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 1. UPLOAD FOTO */}
            <div>
              <label className={`text-xs font-semibold uppercase tracking-wider block mb-2 ${isLight ? 'text-blue-700' : 'text-cyan-400'}`}>
                1. Unggah Foto Asli (Opsional — Kosongkan untuk Buat Baru)
              </label>
              <label className={`border-2 border-dashed rounded-xl p-3.5 flex flex-col items-center justify-center cursor-pointer transition min-h-[115px] ${
                isLight
                  ? 'border-slate-300 hover:border-blue-500 bg-slate-50'
                  : 'border-slate-700 hover:border-cyan-400/70 bg-slate-900/50'
              }`}>
                {referencePreview ? (
                  <div className="w-full text-center space-y-1.5">
                    <img src={referencePreview} alt="Sampel" className="max-h-32 mx-auto rounded-lg object-contain" />
                    <p className={`text-xs truncate ${isLight ? 'text-blue-700' : 'text-cyan-300'}`}>
                      {referenceFile?.name || 'Foto Referensi'} (Klik ganti)
                    </p>
                  </div>
                ) : (
                  <>
                    <Upload className={`w-6 h-6 mb-1.5 ${isLight ? 'text-blue-600' : 'text-cyan-400'}`} />
                    <span className={`text-xs font-medium ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                      Klik untuk unggah foto yang akan diedit
                    </span>
                  </>
                )}
                <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </label>
            </div>

            {/* 2. DROPDOWN SKILL */}
            <div className="space-y-2 relative" style={{ display: "none" }}><div><label>2. DROPDOWN 106 SKILL
                </label>
                <div className="hidden relative w-44">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                  <input
                    type="text"
                    value={searchSkill}
                    onChange={(e) => {
                      setSearchSkill(e.target.value);
                      if (e.target.value) setOpenDropdownCat(null);
                    }}
                    placeholder="Cari efek: kodak, ghibli, ..."
                    className={`w-full rounded-lg pl-8 pr-2 py-1 text-xs outline-none ${inputBg}`}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => {
                  const isOpen = openDropdownCat === cat;
                  const countInCat = matchedSkills.filter((m) => m.category === cat).length;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSearchSkill('');
                        setOpenDropdownCat(isOpen ? null : cat);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1 transition ${
                        isOpen
                          ? 'bg-blue-600 text-white border-blue-500 font-bold'
                          : countInCat > 0
                          ? isLight
                            ? 'bg-blue-50 border-blue-400 text-blue-800'
                            : 'bg-cyan-500/15 border-cyan-500/50 text-cyan-200'
                          : isLight
                          ? 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span>{cat}</span>
                      {countInCat > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full bg-cyan-400 text-slate-950 text-[10px] font-extrabold">
                          {countInCat}
                        </span>
                      )}
                      {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
              </div>

              {(openDropdownCat || searchSkill.trim().length > 0) && (
                <div className={`mt-2 p-3 rounded-xl shadow-2xl space-y-2 z-20 ${
                  isLight ? 'bg-white border border-blue-300' : 'bg-slate-950 border border-cyan-500/40'
                }`}>
                  <div className={`flex items-center justify-between border-b pb-1.5 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                    <span className={`text-[11px] font-bold uppercase ${isLight ? 'text-blue-700' : 'text-cyan-300'}`}>
                      {searchSkill ? `Hasil Pencarian "${searchSkill}"` : `Kategori: ${openDropdownCat}`} ({dropdownSkills.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenDropdownCat(null);
                        setSearchSkill('');
                      }}
                      className="text-slate-400 hover:text-rose-500 p-0.5"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
                    {dropdownSkills.map((skill) => {
                      const active = matchedSkills.some((m) => m.code === skill.code);
                      return (
                        <button
                          key={skill.code}
                          type="button"
                          onClick={() => toggleSkillInPrompt(skill)}
                          className={`p-2 rounded-lg border text-left transition ${
                            active
                              ? isLight
                                ? 'bg-blue-50 border-blue-500 text-blue-950'
                                : 'bg-cyan-500/20 border-cyan-400 text-cyan-100'
                              : isLight
                              ? 'bg-slate-50 border-slate-200 text-slate-800 hover:border-blue-400'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-cyan-500/50'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className={`font-mono text-xs font-bold ${isLight ? 'text-blue-700' : 'text-cyan-400'}`}>
                              {skill.code}
                            </span>
                            <span className={`text-[9px] px-1 rounded ${isLight ? 'bg-slate-200 text-slate-600' : 'bg-slate-800 text-slate-400'}`}>
                              {skill.agent.replace('AGENT_', 'A')}
                            </span>
                          </div>
                          <div className={`text-[11px] line-clamp-1 mt-0.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                            {skill.description}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {matchedSkills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {matchedSkills.map((s) => (
                    <span
                      key={s.code}
                      onClick={() => toggleSkillInPrompt(s)}
                      title="Klik untuk hapus"
                      className={`cursor-pointer px-2 py-0.5 rounded-md border font-mono text-[11px] transition ${
                        isLight
                          ? 'bg-blue-50 border-blue-300 text-blue-800 hover:bg-rose-50 hover:border-rose-400 hover:text-rose-700'
                          : 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 hover:bg-rose-500/20 hover:border-rose-400'
                      }`}
                    >
                      {s.code} Ã—
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* 3. KOTAK PERINTAH */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className={`text-xs font-semibold uppercase tracking-wider ${isLight ? 'text-blue-700' : 'text-cyan-400'}`}>
                  2. ✨ SENTUHAN AJAIB UNTUK FOTO INI
                </label>
                <select
                  value={aspectRatio}
                  onChange={(e) => setAspectRatio(e.target.value)}
                  className={`rounded-lg px-2 py-1 text-[11px] ${inputBg}`}
                >
                  <option value="3:4">Rasio 3:4 (Portrait)</option>
                  <option value="1:1">Rasio 1:1 (Square / UMKM)</option>
                  <option value="9:16">Rasio 9:16 (Story)</option>
                  <option value="16:9">Rasio 16:9 (Landscape)</option>
                </select>
              </div>
              <textarea
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Sentuhan ajaib apa yang kamu inginkan untuk menyempurnakan foto ini?"
                className={`w-full rounded-xl p-3 font-mono text-xs outline-none ${inputBg}`}
              />
            </div>

            <button
              onClick={handleExecutePhotoStudio}
              disabled={isExecuting}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg transition disabled:opacity-50"
            >
              {isExecuting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Wand2 className="w-5 h-5" />}
              {isExecuting ? 'MEMPROSES STUDIO FOTO...' : 'JALANKAN SKILL STUDIO FOTO'}
            </button>

            <div className={`p-3 rounded-xl text-xs font-medium ${subBoxBg} ${isLight ? 'text-blue-800' : 'text-cyan-300'}`}>
              Status: {statusLog}
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-500 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
          </section>

          {/* PANEL KANAN */}
          <section className="lg:col-span-7 space-y-5">
            <div className={`rounded-2xl p-5 space-y-4 transition-colors duration-300 ${cardBg}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className={`text-sm font-bold uppercase tracking-wider flex items-center gap-2 ${isLight ? 'text-blue-700' : 'text-cyan-300'}`}>
                  <Camera className="w-4 h-4" /> Meja Tinjau & Before/After Slider
                </h2>
                {visualNote && <span className={`text-[11px] font-medium ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`}>{visualNote}</span>}
              </div>

              {finalAssets.length === 0 ? (
                <div className={`border border-dashed rounded-xl p-12 text-center text-xs ${isLight ? 'border-slate-300 text-slate-500' : 'border-slate-800 text-slate-500'}`}>
                  Pilih salah satu Preset Instan atau kode skill di kiri, lalu klik Jalankan untuk melihat hasil & slider perbandingan.
                </div>
              ) : (
                <div className="space-y-4">
                  {finalAssets.map((asset, idx) => (
                    <div key={idx} className={`rounded-xl overflow-hidden border ${isLight ? 'bg-slate-50 border-emerald-400' : 'bg-slate-950 border-emerald-500/40'}`}>
                      <div className={`px-3 py-1.5 text-[11px] font-bold flex items-center justify-between ${isLight ? 'bg-emerald-100 text-emerald-800' : 'bg-emerald-500/15 text-emerald-300'}`}>
                        <span>{asset.label}</span>
                        {referencePreview && (
                          <span className="flex items-center gap-1">
                            <SplitSquareHorizontal className="w-3.5 h-3.5" /> Geser Slider ({sliderPos}%)
                          </span>
                        )}
                      </div>

                      {referencePreview && referencePreview !== asset.storage_url ? (
                        <div className="relative w-full h-96 bg-black select-none overflow-hidden">
                          <img src={asset.storage_url} alt="Sesudah" className="absolute inset-0 w-full h-full object-contain" />
                          <div className="absolute inset-0 overflow-hidden" style={{ width: `${sliderPos}%` }}>
                            <img src={referencePreview} alt="Sebelum" className="w-full h-96 object-contain max-w-none" />
                          </div>
                          <div className="absolute top-0 bottom-0 w-0.5 bg-cyan-400 shadow-[0_0_10px_#22d3ee]" style={{ left: `${sliderPos}%` }}>
                            <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 px-2 py-1 rounded-full bg-cyan-400 text-slate-950 text-[10px] font-extrabold shadow">
                              â†”
                            </div>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={sliderPos}
                            onChange={(e) => setSliderPos(Number(e.target.value))}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
                          />
                        </div>
                      ) : (
                        <img src={asset.storage_url} alt="Hasil Studio" className="w-full max-h-96 object-contain bg-black" />
                      )}

                      <div className={`p-3 flex flex-wrap items-center justify-between gap-2 border-t ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
                        <span className={`text-[11px] font-bold ${isLight ? 'text-blue-700' : 'text-cyan-400'}`}>Rasio {asset.aspect_ratio}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setVideoSourceImageUrl(asset.storage_url);
                              setActiveWorkspace('video');
                            }}
                            className="text-xs px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold flex items-center gap-1"
                          >
                            <Film className="w-3.5 h-3.5" /> Lanjut ke Studio Video â†’
                          </button>
                          <a
                            href={asset.storage_url}
                            download={`trisuma_photo_${Date.now()}.png`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold flex items-center gap-1"
                          >
                            <Download className="w-3.5 h-3.5" /> Unduh
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {scriptOutput && (
              <div className={`rounded-2xl p-5 space-y-4 transition-colors duration-300 ${cardBg}`}>
                <h2 className={`text-sm font-bold uppercase tracking-wider flex items-center gap-2 ${isLight ? 'text-blue-700' : 'text-cyan-300'}`}>
                  <Sparkles className="w-4 h-4" /> Prompt Teknis & Caption Siap Posting
                </h2>

                <div className={`p-3.5 rounded-xl space-y-1.5 ${subBoxBg}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold ${isLight ? 'text-amber-700' : 'text-amber-300'}`}>Master English Prompt</span>
                    <button
                      onClick={() => copyText('vp', scriptOutput.visual_prompt)}
                      className={`px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 ${
                        isLight ? 'bg-slate-200 hover:bg-slate-300 text-slate-800' : 'bg-slate-800 hover:bg-slate-700 text-cyan-300'
                      }`}
                    >
                      {copiedKey === 'vp' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedKey === 'vp' ? 'Tersalin!' : 'Salin Prompt'}
                    </button>
                  </div>
                  <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>{scriptOutput.visual_prompt}</p>
                </div>

                <div className={`p-3.5 rounded-xl space-y-2 ${subBoxBg}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold ${isLight ? 'text-pink-700' : 'text-pink-300'}`}>Caption Siap Bagikan</span>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(scriptOutput.caption)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs flex items-center gap-1"
                    >
                      <Share2 className="w-3.5 h-3.5" /> Kirim ke WA
                    </a>
                  </div>
                  <p className={`text-xs whitespace-pre-line ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>{scriptOutput.caption}</p>
                </div>
              </div>
            )}

            {/* RIWAYAT SESI STUDIO */}
            <div className={`rounded-2xl p-5 space-y-3 transition-colors duration-300 ${cardBg}`}>
              <div className="flex items-center justify-between">
                <h2 className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                  <History className={`w-4 h-4 ${isLight ? 'text-blue-600' : 'text-cyan-400'}`} /> Riwayat Sesi Studio (Klik untuk Muat Ulang)
                </h2>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={fetchHistory}
                    className={`text-[11px] hover:underline ${isLight ? 'text-blue-600' : 'text-cyan-400'}`}
                  >
                    {loadingHistory ? 'Memuat...' : 'Segarkan'}
                  </button>
                  {selectedHistoryIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Hapus permanen ${selectedHistoryIds.length} riwayat yang dipilih?`)) {
                          hideHistoryIds(selectedHistoryIds);
                        }
                      }}
                      className="text-[11px] font-semibold text-amber-400 hover:text-amber-300 hover:underline"
                    >
                      Hapus Terpilih ({selectedHistoryIds.length})
                    </button>
                  )}
                  {historyList.filter((h) => !hiddenHistoryIds.includes(String(h.id))).length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const allIds = historyList.map((h) => String(h.id));
                        if (confirm('Hapus permanen semua riwayat sesi ini agar tidak muncul lagi?')) {
                          hideHistoryIds(allIds);
                        }
                      }}
                      className="text-[11px] font-semibold text-rose-400 hover:text-rose-300 hover:underline"
                    >
                      Hapus Semua
                    </button>
                  )}
                </div>
              </div>

              {historyList.filter((h) => !hiddenHistoryIds.includes(String(h.id))).length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada riwayat sesi tersimpan.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {historyList.filter((item) => !hiddenHistoryIds.includes(String(item.id))).map((item) => (
                    <div
                      key={item.id}
                      className={`p-2.5 rounded-xl border text-left transition flex items-start gap-2.5 ${
                        selectedHistoryIds.includes(String(item.id))
                          ? 'border-amber-400 bg-amber-500/10'
                          : isLight
                          ? 'bg-slate-50 hover:bg-blue-50 border-slate-200 hover:border-blue-400'
                          : 'bg-slate-950 hover:bg-slate-900 border-slate-800 hover:border-cyan-500/40'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedHistoryIds.includes(String(item.id))}
                        onChange={(e) => {
                          const idStr = String(item.id);
                          setSelectedHistoryIds((prev) =>
                            e.target.checked ? [...prev, idStr] : prev.filter((x) => x !== idStr)
                          );
                        }}
                        className="mt-1 accent-amber-400 cursor-pointer shrink-0"
                        title="Pilih untuk dihapus"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setPrompt(item.prompt || '');
                          if (item.reference_media_url) {
                            setReferencePreview(item.reference_media_url);
                            setReferenceFile(null);
                          }
                        }}
                        className="flex-1 min-w-0 text-left"
                      >
                        <div className={`text-xs font-semibold truncate ${isLight ? 'text-slate-900' : 'text-slate-200'}`}>{item.title}</div>
                        <div className={`text-[10px] font-mono truncate mt-0.5 ${isLight ? 'text-blue-700' : 'text-cyan-400'}`}>{item.prompt}</div>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </main>
      )}

      {/* RUANG KERJA 2: STUDIO VIDEO */}
      {activeWorkspace === 'video' && (
        <main className="max-w-5xl mx-auto p-6 space-y-6">
          <div className={`rounded-2xl p-6 space-y-5 transition-colors duration-300 ${cardBg}`}>
            <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-4 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
              <div>
                <h2 className={`text-base font-extrabold uppercase tracking-wider ${isLight ? 'text-purple-700' : 'text-purple-300'}`}>
                  Studio Video HyperFrames (1080Ã—1920 30FPS MP4)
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
            </div>
            <VideoAdGenerator />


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
    </div>
  );
}



