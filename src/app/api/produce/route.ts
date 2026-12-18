import { enrichPromptWithSkills } from "@/lib/match-photo-skill";
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { resolveStackedSkills } from '@/lib/photo-skills';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

async function updateAgent(
  projectId: string,
  code: string,
  name: string,
  progress: number,
  status: string,
  payload: any = null
) {
  const row: any = {
    project_id: projectId,
    agent_code: code,
    agent_name: name,
    progress,
    status,
    updated_at: new Date().toISOString(),
  };
  if (payload !== null) row.output_payload = payload;

  const { data: existing } = await supabase
    .from('agent_tasks')
    .select('id')
    .eq('project_id', projectId)
    .eq('agent_code', code)
    .maybeSingle();

  if (existing?.id) {
    await supabase.from('agent_tasks').update(row).eq('id', existing.id);
  } else {
    await supabase.from('agent_tasks').insert(row);
  }
}

export async function POST(req: Request) {
  let currentProjectId = '';
  try {
    const body = await req.json();
    const { project_id, prompt, reference_media_url, aspect_ratio } = body;
    currentProjectId = project_id;

    const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!geminiKey || geminiKey.startsWith('ISI_')) {
      throw new Error('GEMINI_API_KEY di .env.local belum diisi.');
    }

    const { matchedSkills, cleanSubjectPrompt, combinedModifier, assignedAgents } = resolveStackedSkills(prompt || '');
    await supabase.from('projects').update({ status: 'processing' }).eq('id', project_id);

    // AGENT 01: PROMPT ARCHITECT & SKILL ROUTER
    await updateAgent(project_id, 'AGENT_01', 'Script & Prompt Architect', 50, 'working');

    const skillSummary = matchedSkills.length > 0
      ? matchedSkills.map((s) => `${s.code} [${s.agent}]`).join(', ')
      : 'Custom Freeform Prompt';

    const systemInstruction = `
      Kamu adalah Master Prompt Architect di TRISUMA PHOTO STUDIO.
      Skill Terdeteksi: ${skillSummary}
      Modifier Visual Gabungan: ${combinedModifier || 'High quality professional photography'}
      Deskripsi Subjek dari User: ${cleanSubjectPrompt || 'Subjek pada foto referensi'}
      Rasio Aspek: ${aspect_ratio}
      Hasilkan JSON murni tanpa backticks:
      {
        "title": "Judul karya visual singkat (maks 5 kata)",
        "technical_summary": "Penjelasan ringkas bagaimana tim agen menerapkan kombinasi skill tersebut (Bahasa Indonesia)",
        "visual_prompt": "Ultra-detailed cohesive English image prompt combining the subject and all requested style/camera/lighting modifiers seamlessly, 8k quality",
        "caption": "Caption siap bagikan ke media sosial + 6 hashtag relevan"
      }
    `;

    const textModels = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-3-flash-preview'];
    let rawText = '';
    let lastError = '';

    for (const modelName of textModels) {
      const aiHttp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: systemInstruction }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );
      const aiJson = await aiHttp.json();
      if (aiHttp.ok && aiJson.candidates?.[0]?.content?.parts?.[0]?.text) {
        rawText = aiJson.candidates[0].content.parts[0].text;
        break;
      }
      lastError = `${modelName} (${aiHttp.status}): ${aiJson.error?.message || 'Sibuk'}`;
    }

    if (!rawText) throw new Error(`Model Gemini sedang sibuk: ${lastError}`);
    const scriptData = JSON.parse(rawText);

    await updateAgent(project_id, 'AGENT_01', 'Script & Prompt Architect', 100, 'completed', {
      skills_activated: matchedSkills.map((s) => s.code),
      routed_to: assignedAgents,
      ...scriptData,
    });

    // EKSEKUSI VISUAL (AGENT_02 / AGENT_03 / AGENT_05_06)
    await updateAgent(project_id, 'AGENT_02', 'Visual & Photo Director', 50, 'working');
    let finalImageUrl: string | null = null;
    let isGenerated = false;
    let engineStatus = 'Prompt gabungan 100-Skill siap disalin & dirender.';

    if (reference_media_url) {
      try {
        const imgFetch = await fetch(reference_media_url);
        if (imgFetch.ok) {
          const buf = Buffer.from(await imgFetch.arrayBuffer());
          const mimeType = imgFetch.headers.get('content-type') || 'image/jpeg';
          const base64Img = buf.toString('base64');

          for (const imgModel of ['gemini-2.5-flash-image', 'gemini-3-pro-image-preview']) {
            const editRes = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${imgModel}:generateContent?key=${encodeURIComponent(geminiKey)}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  contents: [
                    {
                      parts: [
                        { inlineData: { mimeType, data: base64Img } },
                        { text: `Edit and transform this reference photo according to the user request. Completely replace the background, lighting, and environment when requested, while strictly preserving the subject's facial identity, hair, and body proportions: ${scriptData.visual_prompt}` },
                      ],
                    },
                  ],
                  generationConfig: { responseModalities: ['IMAGE', 'TEXT'] },
                }),
              }
            );
            const editJson = await editRes.json();
            if (editRes.ok) {
              const outPart = (editJson.candidates?.[0]?.content?.parts || []).find((p: any) => p.inlineData?.data);
              if (outPart) {
                const outMime = outPart.inlineData.mimeType || 'image/png';
                const outBuf = Buffer.from(outPart.inlineData.data, 'base64');
                const fileName = `studio_${Date.now()}.png`;
                const { error: upErr } = await supabase.storage
                  .from('trisuma-media')
                  .upload(fileName, outBuf, { contentType: outMime });

                if (!upErr) {
                  const { data: pub } = supabase.storage.from('trisuma-media').getPublicUrl(fileName);
                  finalImageUrl = pub.publicUrl;
                } else {
                  finalImageUrl = `data:${outMime};base64,${outPart.inlineData.data}`;
                }
                isGenerated = true;
                engineStatus = `Dirender langsung oleh ${imgModel}`;
                break;
              }
            } else {
              engineStatus = `Kuota Gambar API (${editRes.status}) — Gunakan Prompt Gabungan di kanan untuk Google AI Studio / Whisk.`;
            }
          }
        }
      } catch (e: any) {
        engineStatus = `Catatan Engine: ${e.message}`;
      }
    } else {
      // Buat gambar baru dari nol via Pollinations Gratis
      const w = aspect_ratio === '16:9' ? 1280 : aspect_ratio === '1:1' ? 1024 : 768;
      const h = aspect_ratio === '16:9' ? 720 : aspect_ratio === '1:1' ? 1024 : 1344;
      finalImageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(scriptData.visual_prompt)}?width=${w}&height=${h}&seed=${Math.floor(Math.random() * 999999)}&nologo=true`;
      isGenerated = true;
      engineStatus = `Berhasil dibuat oleh ${assignedAgents.join(' + ')} via AI Visual Engine!`;
    }

    const assets = finalImageUrl
      ? [
          {
            asset_type: 'image',
            storage_url: finalImageUrl,
            aspect_ratio: aspect_ratio || '3:4',
            label: isGenerated ? `HASIL ${matchedSkills.map((s) => s.code).join(' ') || 'STUDIO PRO'}` : 'FOTO REFERENSI',
          },
        ]
      : [];

    await updateAgent(project_id, 'AGENT_02', 'Visual & Photo Director', 100, 'completed', {
      status: engineStatus,
      visual_prompt: scriptData.visual_prompt,
    });
    await updateAgent(project_id, 'AGENT_03', 'Worldbuilding & 3D Synthesizer', 100, 'completed', {
      skills: matchedSkills.filter((s) => s.agent === 'AGENT_03').map((s) => s.code),
    });
    await updateAgent(project_id, 'AGENT_05', 'Commercial & Social Publisher', 100, 'completed', {
      caption: scriptData.caption,
    });

    await supabase.from('projects').update({ status: 'completed' }).eq('id', project_id);

    return NextResponse.json({
      status: 'completed',
      matchedSkills,
      assignedAgents,
      assets,
      script: scriptData,
      visualNote: engineStatus,
    });
  } catch (err: any) {
    if (currentProjectId) {
      await supabase.from('projects').update({ status: 'failed' }).eq('id', currentProjectId);
    }
    return NextResponse.json({ status: 'error', message: err.message || 'Gagal memproses' }, { status: 500 });
  }
}
