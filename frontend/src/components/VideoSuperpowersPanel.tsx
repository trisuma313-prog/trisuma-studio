'use client';

import React, { useState } from 'react';
import { Copy, Check, Clapperboard, Loader2, Sparkles, Code2, Mic, UserCheck, Wand2, Download } from 'lucide-react';
import { buildSuperpowerMotionPrompt, buildAvatarPresenterScript } from '@/lib/photo-skills';
import { getAllByokKeys } from '@/lib/studio-quota';

interface VideoSuperpowersPanelProps {
  isLight: boolean;
  subBoxBg: string;
  baseTopic: string;
  sourceImageUrl: string | null;
  isRenderingVideo: boolean;
  onRenderRecipeVideo: (recipeId: string, recipeJson: Record<string, unknown>) => Promise<void>;
}

export default function VideoSuperpowersPanel({
  isLight,
  subBoxBg,
  baseTopic,
  sourceImageUrl,
  isRenderingVideo,
  onRenderRecipeVideo,
}: VideoSuperpowersPanelProps) {
  // State untuk AI Character Animator & Auto-Video
  const [actorAction, setActorAction] = useState<string>('Tersenyum ramah, menoleh lembut ke kamera, dan berbicara dengan ekspresif');
  const [voiceScript, setVoiceScript] = useState<string>('');
  const [useVoice, setUseVoice] = useState<boolean>(true);
  const [isGeneratingScript, setIsGeneratingScript] = useState<boolean>(false);
  const [isAnimatingActor, setIsAnimatingActor] = useState<boolean>(false);
  const [actorVideoUrl, setActorVideoUrl] = useState<string | null>(null);
  const [actorStatus, setActorStatus] = useState<string>('');

  // State bawaan Studio Video
  const [cameraStyle, setCameraStyle] = useState<'push-in' | 'orbit' | 'pan-up' | 'handheld'>('push-in');
  const [avatarDuration, setAvatarDuration] = useState<number>(15);
  const [recipeId, setRecipeId] = useState<string>('113');
  const [recipePreview, setRecipePreview] = useState<string>('');
  const [loadedRecipeObj, setLoadedRecipeObj] = useState<Record<string, unknown> | null>(null);
  const [isLoadingRecipe, setIsLoadingRecipe] = useState<boolean>(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const motionPrompt = buildSuperpowerMotionPrompt(baseTopic, cameraStyle);
  const avatarScript = buildAvatarPresenterScript(baseTopic, avatarDuration);

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleAutoScript = async () => {
    if (!sourceImageUrl) {
      setActorStatus('Unggah atau buat foto di Studio Foto terlebih dahulu.');
      return;
    }
    setIsGeneratingScript(true);
    setActorStatus('Gemini Vision sedang menganalisis tokoh di foto & menyusun naskah...');
    try {
      const byok = getAllByokKeys();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (byok.gemini) headers['x-gemini-api-key'] = byok.gemini;
      if (byok.hf) headers['x-hf-token'] = byok.hf;
      if (byok.replicate) headers['x-replicate-token'] = byok.replicate;
      if (byok.fal) headers['x-fal-key'] = byok.fal;
      const res = await fetch('/api/animate-character', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          mode: 'script_only',
          imageUrl: sourceImageUrl,
          topic: baseTopic,
          characterAction: actorAction,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActorStatus(`HTTP ${res.status}: ${data.message || 'Gagal menyusun naskah.'}`);
      } else if (data.script) {
        setVoiceScript(data.script);
        const modeLabel = data.byokUsed
          ? `BYOK · ${data.modelUsed || 'Gemini'}`
          : data.modelUsed === 'fallback-template'
          ? 'Template Fallback'
          : data.modelUsed || 'Server Gemini';
        const diagNote =
          data.modelUsed === 'fallback-template' &&
          Array.isArray(data.diagnostics) &&
          data.diagnostics.length > 0
            ? ` [${data.diagnostics.slice(0, 2).join(' | ')}]`
            : '';
        setActorStatus(`Naskah otomatis siap (${modeLabel})${diagNote}`);
      } else {
        setActorStatus(data.message || 'Gagal menyusun naskah.');
      }
    } catch {
      setActorStatus('Terjadi gangguan koneksi ke server.');
    } finally {
      setIsGeneratingScript(false);
    }
  };

  const handleAnimateCharacter = async () => {
    if (!sourceImageUrl) {
      setActorStatus('Pilih atau hasilkan foto di Studio Foto dulu agar figur bisa digerakkan.');
      return;
    }
    setIsAnimatingActor(true);
    setActorVideoUrl(null);
    setActorStatus('Merender gerakan figur multi-pose + sulih suara + subtitel (sekitar 20-40 detik)...');
    try {
      const byok = getAllByokKeys();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (byok.gemini) headers['x-gemini-api-key'] = byok.gemini;
      if (byok.hf) headers['x-hf-token'] = byok.hf;
      if (byok.replicate) headers['x-replicate-token'] = byok.replicate;
      if (byok.fal) headers['x-fal-key'] = byok.fal;
      const res = await fetch('/api/animate-character', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          mode: 'render',
          imageUrl: sourceImageUrl,
          topic: baseTopic,
          characterAction: actorAction,
          voiceScript,
          useVoice,
          duration: 9,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActorStatus(`HTTP ${res.status}: ${data.message || 'Gagal merender animasi tokoh.'}`);
      } else if (data.videoUrl) {
        setActorVideoUrl(data.videoUrl);
        if (!voiceScript && data.usedScript) setVoiceScript(data.usedScript);
        setActorStatus(`Berhasil! Mesin: ${data.engine}`);
      } else {
        setActorStatus(data.message || 'Gagal merender animasi tokoh.');
      }
    } catch {
      setActorStatus('Error jaringan saat merender video tokoh.');
    } finally {
      setIsAnimatingActor(false);
    }
  };

  const handleLoadRecipe = async () => {
    setIsLoadingRecipe(true);
    try {
      const res = await fetch(`/api/code-recipes?id=${encodeURIComponent(recipeId.trim() || '113')}`);
      const data = await res.json();
      if (data.recipe) {
        setLoadedRecipeObj(data.recipe);
        setRecipePreview(JSON.stringify(data.recipe, null, 2).slice(0, 420) + '\n...');
      } else {
        setLoadedRecipeObj(null);
        setRecipePreview(data.error || 'Resep tidak ditemukan.');
      }
    } catch {
      setRecipePreview('Gagal memuat resep JSON lokal.');
    } finally {
      setIsLoadingRecipe(false);
    }
  };

  return (
    <div className="space-y-6 pt-2">
      {/* FITUR UTAMA BARU: AI CHARACTER ANIMATOR & AUTO-VIDEO (GERAKKAN FIGUR DI FOTO + SUARA) */}
      <div className={`p-5 rounded-2xl space-y-4 border-2 border-emerald-500/40 ${subBoxBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className={`text-sm font-extrabold uppercase flex items-center gap-2 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`}>
              <UserCheck className="w-4 h-4" /> AI Character Animator & Auto-Video (Gerakkan Figur Foto)
            </div>
            <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
              Menghidupkan tokoh/profil di foto dengan rangkaian gerakan pose alami, sulih suara narator otomatis, dan subtitel dinamis siap unggah.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
            Active Engine
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className={`text-xs font-bold block ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
              1. Pilih Gerakan & Ekspresi Tokoh di Foto
            </label>
            <select
              value={actorAction}
              onChange={(e) => setActorAction(e.target.value)}
              className={`w-full text-xs rounded-xl px-3 py-2.5 border ${isLight ? 'bg-white border-slate-300 text-slate-800' : 'bg-slate-900 border-slate-700 text-slate-100'}`}
            >
              <option value="Tersenyum ramah, menoleh lembut ke kamera, dan berbicara dengan ekspresif">
                Tersenyum Ramah & Berbicara ke Kamera
              </option>
              <option value="Menoleh perlahan, mengangguk hangat, dan melambaikan tangan menyapa penonton">
                Menoleh Hangat & Melambaikan Tangan
              </option>
              <option value="Menjelaskan dengan gestur tangan meyakinkan seperti presenter profesional">
                Gestur Presenter / Promosi Produk
              </option>
              <option value="Ekspresi haru penuh kehangatan dengan gerakan kepala lembut sinematik">
                Ekspresi Emosional & Sinematik Lembut
              </option>
            </select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className={`text-xs font-bold ${isLight ? 'text-slate-700' : 'text-slate-200'}`}>
                2. Naskah Narasi Suara & Subtitel
              </label>
              <button
                type="button"
                onClick={handleAutoScript}
                disabled={isGeneratingScript}
                className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40 flex items-center gap-1"
              >
                {isGeneratingScript ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
                Auto-Naskah AI
              </button>
            </div>
            <input
              type="text"
              value={voiceScript}
              onChange={(e) => setVoiceScript(e.target.value)}
              placeholder="Kosongkan agar AI membuatkan naskah otomatis dari foto..."
              className={`w-full text-xs rounded-xl px-3 py-2.5 border ${isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-slate-900 border-slate-700 text-white'}`}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
            <input
              type="checkbox"
              checked={useVoice}
              onChange={(e) => setUseVoice(e.target.checked)}
              className="rounded accent-emerald-500"
            />
            <span className={isLight ? 'text-slate-700' : 'text-slate-200'}>
              Sertakan Sulih Suara Narator Otomatis (Voiceover + FFmpeg)
            </span>
          </label>

          <button
            type="button"
            disabled={isAnimatingActor || !sourceImageUrl}
            onClick={handleAnimateCharacter}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-extrabold text-xs flex items-center gap-2 shadow-lg disabled:opacity-40"
          >
            {isAnimatingActor ? <Loader2 className="w-4 h-4 animate-spin" /> : <Clapperboard className="w-4 h-4" />}
            {isAnimatingActor ? 'Sedang Menghidupkan Figur...' : 'Gerakkan Figur Foto + Render MP4'}
          </button>
        </div>

        {actorStatus && (
          <div className={`text-xs px-3 py-2 rounded-lg ${isLight ? 'bg-slate-100 text-slate-700' : 'bg-slate-950/80 text-emerald-300'}`}>
            {actorStatus}
          </div>
        )}

        {actorVideoUrl && (
          <div className="pt-2 space-y-3">
            <video
              src={actorVideoUrl}
              controls
              autoPlay
              loop
              className="w-full max-h-[420px] rounded-xl border border-emerald-500/40 bg-black object-contain"
            />
            <a
              href={actorVideoUrl}
              download="trisuma_character_video.mp4"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
            >
              <Download className="w-3.5 h-3.5" /> Unduh Video Gerakan Tokoh (.MP4)
            </a>
          </div>
        )}
      </div>

      {/* BARIS 1: AI VIDEO MOTION PROMPT & AI AVATAR SCRIPT */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className={`p-4 rounded-xl space-y-3 ${subBoxBg}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase flex items-center gap-1.5 ${isLight ? 'text-indigo-700' : 'text-indigo-300'}`}>
              <Sparkles className="w-3.5 h-3.5" /> Motion Prompt (Hailuo / Kling)
            </span>
            <select
              value={cameraStyle}
              onChange={(e) => setCameraStyle(e.target.value as 'push-in' | 'orbit' | 'pan-up' | 'handheld')}
              className={`text-xs rounded-lg px-2 py-1 border ${isLight ? 'bg-white border-slate-300 text-slate-800' : 'bg-slate-900 border-slate-700 text-slate-200'}`}
            >
              <option value="push-in">Dolly Push-In</option>
              <option value="orbit">180° Product Orbit</option>
              <option value="pan-up">Vertical Tilt-Up</option>
              <option value="handheld">Organic Handheld</option>
            </select>
          </div>
          <p className={`text-xs p-2.5 rounded-lg leading-relaxed ${isLight ? 'bg-white/80 text-slate-700' : 'bg-slate-950/70 text-slate-300'}`}>
            {motionPrompt}
          </p>
          <button
            type="button"
            onClick={() => handleCopy('motion', motionPrompt)}
            className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center gap-1.5"
          >
            {copiedKey === 'motion' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedKey === 'motion' ? 'Motion Prompt Tersalin!' : 'Salin Motion Prompt'}
          </button>
        </div>

        <div className={`p-4 rounded-xl space-y-3 ${subBoxBg}`}>
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold uppercase flex items-center gap-1.5 ${isLight ? 'text-amber-700' : 'text-amber-300'}`}>
              <Mic className="w-3.5 h-3.5" /> Naskah Presenter Avatar (Lip-Sync)
            </span>
            <select
              value={avatarDuration}
              onChange={(e) => setAvatarDuration(Number(e.target.value))}
              className={`text-xs rounded-lg px-2 py-1 border ${isLight ? 'bg-white border-slate-300 text-slate-800' : 'bg-slate-900 border-slate-700 text-slate-200'}`}
            >
              <option value={15}>15 Detik (Shorts/Reels)</option>
              <option value={30}>30 Detik (Promosi Lengkap)</option>
            </select>
          </div>
          <p className={`text-xs p-2.5 rounded-lg leading-relaxed ${isLight ? 'bg-white/80 text-slate-700' : 'bg-slate-950/70 text-slate-300'}`}>
            {avatarScript}
          </p>
          <button
            type="button"
            onClick={() => handleCopy('avatar', avatarScript)}
            className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5"
          >
            {copiedKey === 'avatar' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedKey === 'avatar' ? 'Naskah Presenter Tersalin!' : 'Salin Naskah Voiceover'}
          </button>
        </div>
      </div>

      {/* BARIS 2: OPSI C - CODE-TO-VIDEO MOTION GRAPHICS (4.500+ RESEP JSON LOKAL) */}
      <div className={`p-4 rounded-xl space-y-3 border border-cyan-500/30 ${subBoxBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className={`text-xs font-bold uppercase flex items-center gap-1.5 ${isLight ? 'text-cyan-700' : 'text-cyan-300'}`}>
              <Code2 className="w-4 h-4" /> Opsi C: Code-to-Video Motion Graphics (4.500+ Resep Lokal)
            </div>
            <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
              Muat pola animasi JSON dari library lokal (contoh: 1, 113, 249, 503) lalu render ke MP4 lewat HyperFrames tanpa Python.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={recipeId}
              onChange={(e) => setRecipeId(e.target.value)}
              placeholder="ID Resep (mis. 113)"
              className={`w-28 px-2.5 py-1.5 rounded-lg text-xs border font-mono ${isLight ? 'bg-white border-slate-300 text-slate-900' : 'bg-slate-950 border-slate-700 text-cyan-300'}`}
            />
            <button
              type="button"
              onClick={handleLoadRecipe}
              disabled={isLoadingRecipe}
              className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center gap-1"
            >
              {isLoadingRecipe ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Muat Resep'}
            </button>
          </div>
        </div>

        {recipePreview && (
          <pre className={`text-[11px] p-3 rounded-lg overflow-x-auto font-mono ${isLight ? 'bg-slate-900 text-emerald-300' : 'bg-black/80 text-emerald-300'}`}>
            {recipePreview}
          </pre>
        )}

        <button
          type="button"
          disabled={isRenderingVideo || !loadedRecipeObj}
          onClick={() => loadedRecipeObj && onRenderRecipeVideo(recipeId, loadedRecipeObj)}
          className="w-full py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 disabled:opacity-40"
        >
          {isRenderingVideo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Clapperboard className="w-4 h-4" />}
          Render Motion Graphics MP4 (Opsi C)
        </button>
      </div>
    </div>
  );
}