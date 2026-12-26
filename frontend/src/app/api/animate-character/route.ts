import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import Replicate from 'replicate';

const execFileAsync = promisify(execFile);

async function urlToBuffer(mediaUrl: string): Promise<Buffer> {
  if (mediaUrl.startsWith('data:')) {
    const base64Data = mediaUrl.split(',')[1];
    return Buffer.from(base64Data, 'base64');
  }
  const res = await fetch(mediaUrl);
  if (!res.ok) throw new Error(`Gagal mengunduh media (${res.status})`);
  return Buffer.from(await res.arrayBuffer());
}

async function ensurePublicImageUrl(imageUrl: string): Promise<string> {
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }
  if (imageUrl.startsWith('data:')) {
    try {
      const buf = await urlToBuffer(imageUrl);
      const form = new FormData();
      form.append('reqtype', 'fileupload');
      form.append('time', '1h');
      form.append('fileToUpload', new Blob([new Uint8Array(buf)], { type: 'image/png' }), 'frame.png');

      const upRes = await fetch('https://litterbox.catbox.moe/resources/internals/api.php', {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(20000),
      });
      if (upRes.ok) {
        const publicUrl = (await upRes.text()).trim();
        if (publicUrl.startsWith('https://')) return publicUrl;
      }
    } catch {}
  }
  return imageUrl;
}

// JALUR 1: Hugging Face ZeroGPU Dynamic Schema Runner (Otomatis baca parameter endpoint Space!)
async function generateWithHFZeroGPU(
  imageBuffer: Buffer,
  motionPrompt: string,
  logs: string[],
  customToken?: string
): Promise<Buffer | null> {
  const hfToken = (customToken || process.env.HF_TOKEN || '').trim();
  if (!hfToken) {
    logs.push('HF_TOKEN kosong (env maupun header x-hf-token).');
    return null;
  }

  const spaces = [
    'https://multimodalart-wan2-1-fast.hf.space',
    'https://lightricks-ltx-video.hf.space',
    'https://stabilityai-stable-video-diffusion.hf.space',
  ];

  for (const spaceBase of spaces) {
    try {
      // 1. Cek skema API asli milik Space agar parameter 100% cocok
      const infoRes = await fetch(`${spaceBase}/gradio_api/info`, {
        headers: { Authorization: `Bearer ${hfToken}` },
        signal: AbortSignal.timeout(12000),
      });
      if (!infoRes.ok) {
        logs.push(`${spaceBase} offline (${infoRes.status})`);
        continue;
      }
      const infoJson = await infoRes.json();
      const namedEndpoints = infoJson?.named_endpoints || {};

      // Cari endpoint yang menerima parameter gambar (Image/FileData)
      let targetEndpoint = '';
      let paramDefs: any[] = [];
      for (const [epName, epSpec] of Object.entries<any>(namedEndpoints)) {
        const params = epSpec?.parameters || [];
        const hasImageParam = params.some((p: any) =>
          JSON.stringify(p).toLowerCase().includes('image') || JSON.stringify(p).toLowerCase().includes('filedata')
        );
        if (hasImageParam) {
          targetEndpoint = epName.replace(/^\//, '');
          paramDefs = params;
          break;
        }
      }

      if (!targetEndpoint) {
        logs.push(`${spaceBase} tidak punya endpoint Image-to-Video.`);
        continue;
      }

      // 2. Upload gambar ke Space
      const uploadForm = new FormData();
      uploadForm.append('files', new Blob([new Uint8Array(imageBuffer)], { type: 'image/png' }), 'input.png');

      const upRes = await fetch(`${spaceBase}/gradio_api/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${hfToken}` },
        body: uploadForm,
        signal: AbortSignal.timeout(20000),
      });
      if (!upRes.ok) {
        logs.push(`${spaceBase} upload gagal (${upRes.status})`);
        continue;
      }
      const uploadedPaths: string[] = await upRes.json();
      const remoteFilePath = uploadedPaths?.[0];
      if (!remoteFilePath) continue;

      // 3. Susun array data sesuai urutan parameter asli Space (mengisi nilai default untuk parameter tambahan)
      let imageInjected = false;
      let promptInjected = false;
      const payloadData = paramDefs.map((p: any) => {
        const sig = JSON.stringify(p).toLowerCase();
        if (!imageInjected && (sig.includes('image') || sig.includes('filedata'))) {
          imageInjected = true;
          return { path: remoteFilePath, meta: { _type: 'gradio.FileData' } };
        }
        if (!promptInjected && (p.parameter_name?.toLowerCase().includes('prompt') || p.type?.type === 'string')) {
          promptInjected = true;
          return motionPrompt;
        }
        if (p.parameter_has_default) {
          return p.parameter_default;
        }
        if (p.type?.type === 'number' || p.type?.type === 'integer') return 42;
        if (p.type?.type === 'boolean') return true;
        return '';
      });

      // 4. Jalankan prediksi
      const callRes = await fetch(`${spaceBase}/gradio_api/call/${targetEndpoint}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${hfToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ data: payloadData }),
        signal: AbortSignal.timeout(20000),
      });

      if (!callRes.ok) {
        const errTxt = await callRes.text();
        logs.push(`${spaceBase}/${targetEndpoint} ditolak (${callRes.status}: ${errTxt.slice(0, 80)})`);
        continue;
      }

      const { event_id } = await callRes.json();
      if (!event_id) continue;

      const resultRes = await fetch(`${spaceBase}/gradio_api/call/${targetEndpoint}/${event_id}`, {
        headers: { Authorization: `Bearer ${hfToken}` },
        signal: AbortSignal.timeout(130000),
      });

      const sseText = await resultRes.text();
      const match = sseText.match(/"url"\s*:\s*"(https:\/\/[^"]+\.mp4[^"]*)"/);
      if (match && match[1]) {
        const vidRes = await fetch(match[1], {
          headers: { Authorization: `Bearer ${hfToken}` },
        });
        if (vidRes.ok) {
          return Buffer.from(await vidRes.arrayBuffer());
        }
      } else {
        const errMatch = sseText.match(/event:\s*error[\s\S]*?data:\s*(.+)/);
        logs.push(`${spaceBase} gagal render: ${errMatch ? errMatch[1].slice(0, 90) : 'kuota ZeroGPU harian penuh / antrean habis'}`);
      }
    } catch (e: any) {
      logs.push(`${spaceBase} error: ${e.message}`);
    }
  }
  return null;
}

// JALUR 2: Replicate (hanya jalan jika token berawalan r8_ dan bukan placeholder)
async function generateWithReplicate(publicImageUrl: string, motionPrompt: string, logs: string[], customToken?: string): Promise<Buffer | null> {
  const token = (customToken || process.env.REPLICATE_API_TOKEN || '').trim();
  if (!token || !token.startsWith('r8_') || token.includes('placeholder') || token.includes('your_')) return null;
  if (!publicImageUrl.startsWith('http')) return null;
  try {
    const replicate = new Replicate({ auth: token });
    const output: any = await replicate.run('wavespeedai/wan-2.1-i2v-480p', {
      input: {
        image: publicImageUrl,
        prompt: motionPrompt,
        max_area: '832x480',
        num_frames: 81,
        frames_per_second: 16,
      },
    });
    const vidUrl = typeof output === 'string' ? output : (output?.url ? output.url() : Array.isArray(output) ? output[0] : null);
    if (vidUrl) return await urlToBuffer(String(vidUrl));
  } catch (e: any) {
    logs.push(`Replicate error: ${e.message}`);
  }
  return null;
}

// JALUR 3: Fal.ai Kling v1.6 Image-to-Video
async function generateWithFalKling(publicImageUrl: string, motionPrompt: string, logs: string[], customKey?: string): Promise<Buffer | null> {
  const falKey = (customKey || process.env.FAL_KEY || '').trim();
  if (!falKey || falKey.includes('your_')) return null;
  if (!publicImageUrl.startsWith('http')) return null;
  try {
    const submitRes = await fetch('https://queue.fal.run/fal-ai/kling-video/v1.6/standard/image-to-video', {
      method: 'POST',
      headers: {
        Authorization: `Key ${falKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: motionPrompt,
        image_url: publicImageUrl,
        duration: '5',
        aspect_ratio: '9:16',
      }),
    });
    if (!submitRes.ok) {
      logs.push(`Fal.ai gagal (${submitRes.status})`);
      return null;
    }
    const queued = await submitRes.json();
    if (!queued.status_url || !queued.response_url) return null;

    for (let i = 0; i < 45; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      const stRes = await fetch(queued.status_url, { headers: { Authorization: `Key ${falKey}` } });
      const st = await stRes.json();
      if (st.status === 'COMPLETED') {
        const outRes = await fetch(queued.response_url, { headers: { Authorization: `Key ${falKey}` } });
        const outJson = await outRes.json();
        const vidUrl = outJson?.video?.url;
        if (vidUrl) return await urlToBuffer(vidUrl);
        break;
      }
      if (st.status === 'FAILED') break;
    }
  } catch (e: any) {
    logs.push(`Fal.ai error: ${e.message}`);
  }
  return null;
}

async function renderLocalPreservedMotion(
  imageBuffer: Buffer,
  title: string,
  subtitle: string,
  workDir: string,
  cliPath: string
): Promise<string> {
  const assetsDir = path.join(workDir, 'assets');
  await fs.mkdir(assetsDir, { recursive: true });
  await fs.writeFile(path.join(assetsDir, 'original.png'), imageBuffer);

  const safeTitle = (title || 'TRISUMA STUDIO PRO').replace(/[<>&"]/g, '').slice(0, 45);
  const safeSub = (subtitle || '').replace(/[<>&"]/g, '');
  const duration = 6;

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { width: 1080px; height: 1920px; overflow: hidden; background: #060913; font-family: system-ui, sans-serif; position: relative; }
    .clip { position: absolute; inset: 0; }
    .photo { width: 100%; height: 100%; object-fit: cover; transform-origin: 50% 40%; }
    .vignette { position: absolute; inset: 0; background: linear-gradient(to top, rgba(6,9,19,0.88) 0%, rgba(6,9,19,0.04) 45%, rgba(6,9,19,0.28) 100%); }
    .caption { position: absolute; bottom: 190px; left: 90px; right: 90px; text-align: center; color: #F8FAFC; }
    .badge { display: inline-block; padding: 9px 22px; border-radius: 999px; background: rgba(16,185,129,0.25); border: 2px solid #34D399; color: #6EE7B7; font-size: 22px; font-weight: 800; letter-spacing: 2px; margin-bottom: 16px; text-transform: uppercase; }
    p { font-size: 32px; line-height: 1.35; color: #E2E8F0; text-shadow: 0 3px 14px rgba(0,0,0,0.9); }
  </style>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>
</head>
<body data-composition-id="main" data-duration="${duration}" data-width="1080" data-height="1920" data-fps="30">
  <div id="s1" class="clip" data-start="0" data-duration="${duration}" data-track-index="0">
    <img id="p1" class="photo" src="assets/original.png" alt="Original" />
    <div class="vignette"></div>
  </div>
  <div id="s2" class="clip" data-start="0.3" data-duration="${duration - 0.3}" data-track-index="1">
    <div class="caption" id="cap">
      <div class="badge">${safeTitle}</div>
      ${safeSub ? `<p>${safeSub}</p>` : ''}
    </div>
  </div>
  <script>
    window.__timelines = window.__timelines || {};
    const tl = gsap.timeline({ paused: true });
    tl.fromTo('#p1', { scale: 1.0, y: 0 }, { scale: 1.09, y: -14, duration: ${duration}, ease: 'sine.inOut' }, 0);
    tl.fromTo('#cap', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out' }, 0.3);
    tl.to('#cap', { autoAlpha: 0, duration: 0.45 }, ${duration - 0.5});
    window.__timelines['main'] = tl;
  </script>
</body>
</html>`;

  await fs.writeFile(path.join(workDir, 'index.html'), html, 'utf8');
  const rawOut = path.join(workDir, 'local_raw.mp4');
  await execFileAsync('node', [cliPath, 'render', '--quality', 'delivery', '-o', rawOut], {
    cwd: workDir,
    env: { ...process.env, HYPERFRAMES_NO_TELEMETRY: '1' },
    timeout: 180000,
  });
  return rawOut;
}

async function generateVoiceoverWav(text: string, outWavPath: string): Promise<boolean> {
  if (!text || !text.trim()) return false;
  try {
    const cleanText = text.replace(/["'`\r\n]/g, ' ').trim();
    const psScript = `
      Add-Type -AssemblyName System.Speech
      $s = New-Object System.Speech.Synthesis.SpeechSynthesizer
      $s.Rate = 0
      $s.SetOutputToWaveFile('${outWavPath.replace(/'/g, "''")}')
      $s.Speak('${cleanText.replace(/'/g, "''")}')
      $s.Dispose()
    `;
    await execFileAsync('powershell.exe', ['-NoProfile', '-Command', psScript], { timeout: 20000 });
    const stat = await fs.stat(outWavPath);
    return stat.size > 1000;
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const pickKey = (headerVal: string | null, ...bodyVals: unknown[]): string | undefined => {
      if (headerVal && headerVal.trim()) return headerVal.trim();
      for (const v of bodyVals) {
        if (typeof v === 'string' && v.trim()) return v.trim();
      }
      return undefined;
    };
    const customGeminiKey = pickKey(req.headers.get('x-gemini-api-key'), body?.geminiApiKey, body?.apiKey);
    const customHfToken = pickKey(req.headers.get('x-hf-token'), body?.hfToken);
    const customReplicateToken = pickKey(req.headers.get('x-replicate-token'), body?.replicateToken);
    const customFalKey = pickKey(req.headers.get('x-fal-key'), body?.falKey);
    const {
      mode = 'render',
      imageUrl,
      topic = 'TRISUMA STUDIO PRO',
      characterAction = 'People in the photo slowly turn their heads towards each other, smile warmly, gentle natural breathing and subtle body movement, realistic human motion',
      voiceScript = '',
      useVoice = false,
    } = body;

    if (!imageUrl) {
      return NextResponse.json({ message: 'Silakan unggah atau pilih foto tokoh terlebih dahulu.' }, { status: 400 });
    }

    const imgBuf = await urlToBuffer(imageUrl);

    if (mode === 'script_only') {
      const apiKey = (customGeminiKey || process.env.GEMINI_API_KEY || '').trim();
      let script = `Momen penuh kehangatan dalam ${topic || 'bingkai abadi ini'}.`;
      const scriptDiagnostics: string[] = [];
      let modelUsed = 'fallback-template';
      if (apiKey) {
        const models = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-3-flash-preview'];
        for (const model of models) {
          try {
            const res = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
              {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                signal: AbortSignal.timeout(15000),
                body: JSON.stringify({
                  contents: [{
                    role: 'user',
                    parts: [
                      { text: 'Buat 1 kalimat narasi singkat bahasa Indonesia yang hangat dan menyentuh untuk video dari foto ini. Kembalikan teksnya saja tanpa tanda kutip.' },
                      { inlineData: { mimeType: 'image/png', data: imgBuf.toString('base64') } },
                    ],
                  }],
                }),
              }
            );
            if (!res.ok) {
              scriptDiagnostics.push(`${model}: HTTP ${res.status}`);
              continue;
            }
            const d: { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> } = await res.json();
            const txt = d?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (txt && txt.trim()) {
              script = txt.trim();
              modelUsed = model;
              break;
            }
            scriptDiagnostics.push(`${model}: respons kosong`);
          } catch (e: unknown) {
            scriptDiagnostics.push(`${model}: ${e instanceof Error ? e.message : 'network error'}`);
          }
        }
      } else {
        scriptDiagnostics.push('GEMINI_API_KEY kosong (env maupun header x-gemini-api-key).');
      }
      return NextResponse.json({
        status: 'ok',
        script,
        modelUsed,
        byokUsed: Boolean(customGeminiKey),
        diagnostics: scriptDiagnostics,
      });
    }

    const projectRoot = path.resolve(process.cwd(), '..');
    const cliPath = path.join(projectRoot, '.skills', 'hyperframes', 'scripts', 'plugin-cli.mjs');
    const workDir = path.join(projectRoot, 'renders', `i2v_${Date.now()}`);
    const publicOutDir = path.join(process.cwd(), 'public', 'videos');
    await fs.mkdir(workDir, { recursive: true });
    await fs.mkdir(publicOutDir, { recursive: true });

    const publicImgUrl = await ensurePublicImageUrl(imageUrl);
    const i2vPrompt = `${characterAction}, preserve exact original faces, clothing, and background from the input image, smooth realistic human motion, natural hair and fabric movement in breeze, 24fps film quality`;

    const diagnosticLogs: string[] = [];
    let generatedVideoBuf: Buffer | null = null;
    let usedEngine = '';

    // 1. Fal.ai Kling v1.6
    generatedVideoBuf = await generateWithFalKling(publicImgUrl, i2vPrompt, diagnosticLogs, customFalKey);
    if (generatedVideoBuf) usedEngine = 'Kling v1.6 True Image-to-Video';

    // 2. Replicate Wan 2.1 I2V
    if (!generatedVideoBuf) {
      generatedVideoBuf = await generateWithReplicate(publicImgUrl, i2vPrompt, diagnosticLogs, customReplicateToken);
      if (generatedVideoBuf) usedEngine = 'Replicate Wan 2.1 True Image-to-Video';
    }

    // 3. Hugging Face ZeroGPU Dynamic Schema Runner
    if (!generatedVideoBuf) {
      generatedVideoBuf = await generateWithHFZeroGPU(imgBuf, i2vPrompt, diagnosticLogs, customHfToken);
      if (generatedVideoBuf) usedEngine = 'HuggingFace ZeroGPU True Image-to-Video';
    }

    let rawVidPath = path.join(workDir, 'raw_i2v.mp4');
    if (generatedVideoBuf) {
      await fs.writeFile(rawVidPath, generatedVideoBuf);
    } else {
      rawVidPath = await renderLocalPreservedMotion(imgBuf, topic, voiceScript, workDir, cliPath);
      const reason = diagnosticLogs.length > 0 ? ` [Info: ${diagnosticLogs.join(' | ')}]` : '';
      usedEngine = `HyperFrames Fallback${reason}`;
    }

    const outFileName = `trisuma_i2v_${Date.now()}.mp4`;
    const finalOutPath = path.join(publicOutDir, outFileName);
    const wavPath = path.join(workDir, 'voice.wav');

    const hasAudio = (useVoice && voiceScript.trim())
      ? await generateVoiceoverWav(voiceScript.trim(), wavPath)
      : false;

    if (hasAudio) {
      await execFileAsync('ffmpeg', [
        '-y',
        '-i', rawVidPath,
        '-i', wavPath,
        '-c:v', 'copy',
        '-c:a', 'aac',
        '-b:a', '128k',
        '-shortest',
        finalOutPath,
      ], { timeout: 60000 });
    } else {
      await fs.copyFile(rawVidPath, finalOutPath);
    }

    return NextResponse.json({
      status: 'completed',
      engine: usedEngine + (hasAudio ? ' + Voiceover Audio' : ''),
      videoUrl: `/videos/${outFileName}`,
      diagnostics: diagnosticLogs,
      byokUsed: {
        fal: Boolean(customFalKey),
        replicate: Boolean(customReplicateToken),
        hf: Boolean(customHfToken),
      },
    });
  } catch (err: unknown) {
    return NextResponse.json({ status: 'error', message: err instanceof Error ? err.message : 'Gagal memproses video.' }, { status: 500 });
  }
}
