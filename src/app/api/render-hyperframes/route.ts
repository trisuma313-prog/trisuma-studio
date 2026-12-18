import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';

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

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      imageUrl,
      importedVideoUrl,
      title,
      hook,
      prompt = '',
      motionPrompt = '',
      duration = 8,
    } = body;

    if (!imageUrl && !importedVideoUrl) {
      return NextResponse.json({ message: 'Gambar atau video wajib tersedia untuk dirender.' }, { status: 400 });
    }

    // Jika tidak ada video impor (Opsi A), arahkan langsung ke True Image-to-Video (menggerakkan orang asli di foto, tanpa ganti slide)
    if (!importedVideoUrl && imageUrl) {
      const origin = new URL(req.url).origin;
      const animRes = await fetch(`${origin}/api/animate-character`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'render',
          imageUrl,
          topic: title || 'TRISUMA STUDIO PRO',
          characterAction: motionPrompt || prompt || 'People in the photo slowly turn their heads towards each other, smile warmly, gentle natural breathing and subtle body movement',
          voiceScript: hook || '',
          useVoice: Boolean(hook && hook.trim()),
        }),
      });
      const animData = await animRes.json();
      return NextResponse.json(animData, { status: animRes.status });
    }

    // JALUR OPSI B: FINISHING VIDEO GERAKAN NYATA (DARI HAILUO / KLING / CAPCUT)
    const projectRoot = path.resolve(process.cwd(), '..');
    const cliPath = path.join(projectRoot, '.skills', 'hyperframes', 'scripts', 'plugin-cli.mjs');
    const workDir = path.join(projectRoot, 'renders', `hf_${Date.now()}`);
    const assetsDir = path.join(workDir, 'assets');
    const publicOutDir = path.join(process.cwd(), 'public', 'videos');

    await fs.mkdir(assetsDir, { recursive: true });
    await fs.mkdir(publicOutDir, { recursive: true });

    const outFileName = `trisuma_video_${Date.now()}.mp4`;
    const outFilePath = path.join(publicOutDir, outFileName);
    const safeTitle = (title || 'TRISUMA STUDIO').replace(/[<>&"]/g, '');
    const safeHook = (hook || '').replace(/[<>&"]/g, '');

    const vidBuf = await urlToBuffer(importedVideoUrl);
    await fs.writeFile(path.join(assetsDir, 'source.mp4'), vidBuf);

    const htmlContent = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { width: 1080px; height: 1920px; overflow: hidden; background: #070B14; font-family: system-ui, sans-serif; position: relative; }
    .clip { position: absolute; inset: 0; }
    video { width: 100%; height: 100%; object-fit: cover; }
    .vignette { position: absolute; inset: 0; background: linear-gradient(to top, rgba(7,11,20,0.9) 0%, rgba(7,11,20,0.05) 45%, rgba(7,11,20,0.35) 100%); }
    .caption-box { position: absolute; bottom: 200px; left: 108px; right: 108px; text-align: center; color: #F8FAFC; }
    .badge { display: inline-block; padding: 10px 24px; border-radius: 999px; background: rgba(16, 185, 129, 0.25); border: 2px solid #34D399; color: #6EE7B7; font-size: 24px; font-weight: 700; letter-spacing: 2px; margin-bottom: 20px; text-transform: uppercase; }
    h1 { font-size: 54px; line-height: 1.2; font-weight: 800; text-shadow: 0 6px 24px rgba(0,0,0,0.85); margin-bottom: 16px; }
    p { font-size: 34px; line-height: 1.4; color: #E2E8F0; text-shadow: 0 4px 16px rgba(0,0,0,0.85); }
  </style>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>
</head>
<body data-composition-id="main" data-duration="${duration}" data-width="1080" data-height="1920" data-fps="30">
  <div id="scene-vid" class="clip" data-start="0" data-duration="${duration}" data-track-index="0">
    <video src="assets/source.mp4" muted></video>
    <div class="vignette"></div>
  </div>
  <div id="scene-text" class="clip" data-start="0.3" data-duration="${duration - 0.3}" data-track-index="1">
    <div class="caption-box" id="text-group">
      <div class="badge">TRISUMA STUDIO PRO</div>
      <h1>${safeTitle}</h1>
      <p>${safeHook}</p>
    </div>
  </div>
  <script>
    window.__timelines = window.__timelines || {};
    const tl = gsap.timeline({ paused: true });
    tl.fromTo('#text-group', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'power3.out' }, 0.3);
    tl.to('#text-group', { autoAlpha: 0, duration: 0.5 }, ${Math.max(1, duration - 0.6)});
    window.__timelines['main'] = tl;
  </script>
</body>
</html>`;

    await fs.writeFile(path.join(workDir, 'index.html'), htmlContent, 'utf8');

    await execFileAsync('node', [cliPath, 'render', '--quality', 'delivery', '-o', outFilePath], {
      cwd: workDir,
      env: { ...process.env, HYPERFRAMES_NO_TELEMETRY: '1' },
      timeout: 180000,
    });

    return NextResponse.json({
      status: 'completed',
      engine: 'Opsi B: Hybrid Video Finishing (HyperFrames Overlay + Kinetic Title)',
      videoUrl: `/videos/${outFileName}`,
    });
  } catch (err: any) {
    return NextResponse.json({ status: 'error', message: err.message || 'Gagal render video.' }, { status: 500 });
  }
}