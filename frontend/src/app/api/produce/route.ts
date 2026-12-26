import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { resolveStackedSkills } from '@/lib/skill-registry';

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error('Supabase env (NEXT_PUBLIC_SUPABASE_URL / key) belum dikonfigurasi.');
  }
  return createClient(url, key);
}

async function updateAgent(
  projectId: string,
  code: string,
  name: string,
  progress: number,
  status: string,
  payload: Record<string, unknown> | null = null
) {
  const row: Record<string, unknown> = {
    project_id: projectId,
    agent_code: code,
    agent_name: name,
    progress,
    status,
    updated_at: new Date().toISOString(),
  };
  if (payload !== null) row.output_payload = payload;

  const { data: existing } = await getSupabase()
    .from('agent_tasks')
    .select('id')
    .eq('project_id', projectId)
    .eq('agent_code', code)
    .maybeSingle();

  if (existing?.id) {
    await getSupabase().from('agent_tasks').update(row).eq('id', existing.id);
  } else {
    await getSupabase().from('agent_tasks').insert(row);
  }
}

function safeParseJson(raw: string): Record<string, unknown> {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
    }
    throw new Error('Format JSON dari Gemini tidak valid.');
  }
}

export async function POST(req: Request) {
  let currentProjectId = '';
  try {
    const body = await req.json();
    const { project_id, prompt, reference_media_url, aspect_ratio, custom_gemini_key } = body;
    currentProjectId = project_id;

    const geminiKey = ((typeof custom_gemini_key === 'string' ? custom_gemini_key.trim() : '') || process.env.GEMINI_API_KEY || '').trim();
    if (!geminiKey || geminiKey.startsWith('ISI_')) {
      throw new Error('GEMINI_API_KEY di .env.local belum diisi atau tidak valid.');
    }

    const { matchedSkills, cleanSubjectPrompt, combinedModifier, assignedAgents } =
      resolveStackedSkills(prompt || '');
    await getSupabase().from('projects').update({ status: 'processing' }).eq('id', project_id);

    // Unduh foto referensi sekali saja agar dipakai oleh AGENT_01 (Vision) & AGENT_02 (Image Edit)
    let refBase64: string | null = null;
    let refMimeType = 'image/jpeg';
    if (reference_media_url) {
      try {
        const imgFetch = await fetch(reference_media_url, { signal: AbortSignal.timeout(15000) });
        if (imgFetch.ok) {
          const buf = Buffer.from(await imgFetch.arrayBuffer());
          refMimeType = imgFetch.headers.get('content-type') || 'image/jpeg';
          refBase64 = buf.toString('base64');
        }
      } catch {
        // Lanjut tanpa foto jika gagal fetch
      }
    }

    // AGENT 01: MASTER DIRECTOR, VISION ANALYST & PROMPT ARCHITECT
    await updateAgent(project_id, 'AGENT_01', 'Script & Prompt Architect', 40, 'working');

    const skillSummary =
      matchedSkills.length > 0
        ? matchedSkills.map((s) => `${s.code} [${s.agent}]`).join(', ')
        : 'Custom Freeform Prompt';

    const systemInstruction = `
Kamu adalah Master Creative Director, Colorist, dan Prompt Architect di TRISUMA STUDIO.
${refBase64 ? 'PENTING: Amati foto referensi yang dilampirkan secara teliti (subjek, pakaian, pose, ekspresi, objek utama, dan pencahayaan asli).' : ''}
Skill Terdeteksi: ${skillSummary}
Modifier Visual Gabungan: ${combinedModifier || 'High quality professional photography & cinematography'}
Deskripsi Subjek dari User: ${cleanSubjectPrompt || 'Subjek pada foto referensi'}
Rasio Aspek: ${aspect_ratio || '3:4'}

Hasilkan JSON murni tanpa backticks dengan struktur lengkap ini:
{
  "title": "Judul karya visual singkat (maks 6 kata)",
  "technical_summary": "Penjelasan ringkas bagaimana tim agen menerapkan kombinasi skill, pencahayaan, dan arahan sinematik tersebut (Bahasa Indonesia)",
  "visual_prompt": "Ultra-detailed cohesive English image prompt describing the exact subject from the photo (if provided) and seamlessly applying all requested style/camera/lighting/background modifiers, sharp focus, 8k editorial quality",
  "caption": "Caption siap bagikan ke media sosial yang natural (bukan bahasa robot) + 5 hashtag relevan",
  "narration_vo": "Naskah narasi Voice-Over utuh dalam Bahasa Indonesia yang enak didengar, natural, dan pas untuk durasi 15-20 detik",
  "video_scenes": [
    {
      "scene": 1,
      "duration": "0-4 dtk",
      "camera_motion": "Gerakan kamera spesifik (misal: slow push-in, handheld tracking shot, macro rack focus)",
      "visual_prompt": "English image-to-video motion prompt describing realistic subject movement, hair/fabric/environment physics, and lighting (NOT static slide/zoom)",
      "voiceover": "Potongan narasi VO khusus scene ini",
      "screen_text": "Teks singkat di layar (maks 6 kata)"
    }
  ],
  "photo_grading": {
    "brightness": 0,
    "contrast": 10,
    "saturation": 5,
    "warmth": 4,
    "sharpness": 15,
    "vignette": 10,
    "style_note": "Alasan singkat pemilihan color grading ini"
  }
}

Aturan penting:
- Buat 3 sampai 4 scene di dalam "video_scenes".
- Setiap scene harus menggambarkan gerakan subjek atau atmosfer yang hidup, bukan sekadar slide atau zoom foto diam.
- Nilai angka di "photo_grading" berada di rentang -30 sampai +30.
    `.trim();

    const directorParts: Array<Record<string, unknown>> = [];
    if (refBase64) {
      directorParts.push({ inlineData: { mimeType: refMimeType, data: refBase64 } });
    }
    directorParts.push({ text: systemInstruction });

    const textModels = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-3-flash-preview'];
    let rawText = '';
    let lastError = '';

    for (const modelName of textModels) {
      try {
        const aiHttp = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(
            geminiKey
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(25000),
            body: JSON.stringify({
              contents: [{ parts: directorParts }],
              generationConfig: {
                temperature: 0.7,
                responseMimeType: 'application/json',
              },
            }),
          }
        );
        const aiJson = await aiHttp.json();
        if (aiHttp.ok && aiJson.candidates?.[0]?.content?.parts?.[0]?.text) {
          rawText = aiJson.candidates[0].content.parts[0].text;
          break;
        }
        lastError = `${modelName} (${aiHttp.status}): ${aiJson.error?.message || 'Sibuk'}`;
      } catch (e: unknown) {
        lastError = `${modelName}: ${e instanceof Error ? e.message : 'Timeout'}`;
      }
    }

    if (!rawText) throw new Error(`Model Gemini sedang sibuk: ${lastError}`);
    const scriptData = safeParseJson(rawText);
    const visualPrompt = String(scriptData.visual_prompt || cleanSubjectPrompt || prompt || '');

    await updateAgent(project_id, 'AGENT_01', 'Script & Prompt Architect', 100, 'completed', {
      skills_activated: matchedSkills.map((s) => s.code),
      routed_to: assignedAgents,
      vision_enabled: Boolean(refBase64),
      ...scriptData,
    });

    // EKSEKUSI VISUAL (AGENT_02 / AGENT_03 / AGENT_05)
    await updateAgent(project_id, 'AGENT_02', 'Visual & Photo Director', 50, 'working');
    let finalImageUrl: string | null = null;
    let isGenerated = false;
    let engineStatus = 'Prompt gabungan 100-Skill & Storyboard Director siap dirender.';

    if (refBase64) {
      try {
        for (const imgModel of ['gemini-2.5-flash-image', 'gemini-3-pro-image-preview']) {
          const editRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${imgModel}:generateContent?key=${encodeURIComponent(
              geminiKey
            )}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              signal: AbortSignal.timeout(30000),
              body: JSON.stringify({
                contents: [
                  {
                    parts: [
                      { inlineData: { mimeType: refMimeType, data: refBase64 } },
                      {
                        text: `Edit and transform this reference photo according to the user request. Completely replace the background, lighting, and environment when requested, while strictly preserving the subject's facial identity, hair, and body proportions: ${visualPrompt}`,
                      },
                    ],
                  },
                ],
                generationConfig: { responseModalities: ['IMAGE', 'TEXT'] },
              }),
            }
          );
          const editJson = await editRes.json();
          if (editRes.ok) {
            const outPart = (editJson.candidates?.[0]?.content?.parts || []).find(
              (p: { inlineData?: { data?: string; mimeType?: string } }) => p.inlineData?.data
            );
            if (outPart?.inlineData?.data) {
              const outMime = outPart.inlineData.mimeType || 'image/png';
              const outBuf = Buffer.from(outPart.inlineData.data, 'base64');
              const fileName = `studio_${Date.now()}.png`;
              const { error: upErr } = await getSupabase().storage
                .from('trisuma-media')
                .upload(fileName, outBuf, { contentType: outMime });

              if (!upErr) {
                const { data: pub } = getSupabase().storage.from('trisuma-media').getPublicUrl(fileName);
                finalImageUrl = pub.publicUrl;
              } else {
                finalImageUrl = `data:${outMime};base64,${outPart.inlineData.data}`;
              }
              isGenerated = true;
              engineStatus = `Dirender langsung oleh ${imgModel} (Vision aktif)`;
              break;
            }
          } else {
            engineStatus = `Kuota Gambar API Gemini (${editRes.status}) — Menggunakan fallback prompt cerdas hasil analisa Vision.`;
          }
        }
      } catch (e: unknown) {
        engineStatus = `Catatan Engine: ${e instanceof Error ? e.message : 'Gagal memproses gambar'}`;
      }
    }

    // Fallback visual otomatis jika tidak ada foto referensi ATAU API gambar Gemini kena kuota
    if (!finalImageUrl && visualPrompt) {
      const w = aspect_ratio === '16:9' ? 1280 : aspect_ratio === '1:1' ? 1024 : 768;
      const h = aspect_ratio === '16:9' ? 720 : aspect_ratio === '1:1' ? 1024 : 1344;
      finalImageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(
        visualPrompt
      )}?width=${w}&height=${h}&seed=${Math.floor(Math.random() * 999999)}&nologo=true`;
      isGenerated = true;
      if (!refBase64) {
        engineStatus = `Berhasil dibuat oleh ${assignedAgents.join(' + ')} via AI Visual Engine!`;
      }
    }

    const assets = finalImageUrl
      ? [
          {
            asset_type: 'image',
            storage_url: finalImageUrl,
            aspect_ratio: aspect_ratio || '3:4',
            label: isGenerated
              ? `HASIL ${matchedSkills.map((s) => s.code).join(' ') || 'STUDIO PRO'}`
              : 'FOTO REFERENSI',
          },
        ]
      : [];

    await updateAgent(project_id, 'AGENT_02', 'Visual & Photo Director', 100, 'completed', {
      status: engineStatus,
      visual_prompt: visualPrompt,
      photo_grading: scriptData.photo_grading ?? null,
    });
    await updateAgent(project_id, 'AGENT_03', 'Worldbuilding & 3D Synthesizer', 100, 'completed', {
      skills: matchedSkills.filter((s) => s.agent === 'AGENT_03').map((s) => s.code),
      video_scenes: scriptData.video_scenes ?? [],
    });
    await updateAgent(project_id, 'AGENT_05', 'Commercial & Social Publisher', 100, 'completed', {
      caption: scriptData.caption,
      narration_vo: scriptData.narration_vo ?? '',
    });

    await getSupabase().from('projects').update({ status: 'completed' }).eq('id', project_id);

    return NextResponse.json({
      status: 'completed',
      matchedSkills,
      assignedAgents,
      assets,
      script: scriptData,
      visualNote: engineStatus,
    });
  } catch (err: unknown) {
    if (currentProjectId) {
      await getSupabase().from('projects').update({ status: 'failed' }).eq('id', currentProjectId);
    }
    const message = err instanceof Error ? err.message : 'Gagal memproses';
    return NextResponse.json({ status: 'error', message }, { status: 500 });
  }
}