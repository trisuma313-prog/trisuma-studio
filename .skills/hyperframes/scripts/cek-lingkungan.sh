#!/usr/bin/env bash
# Cek kebutuhan HyperFrames: Node.js 22.19+, npx, FFmpeg, FFprobe
ok=0
if command -v node >/dev/null && node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=19)?0:1)'; then
  echo "OK    node $(node -v)"; else echo "KURANG Node.js 22.19+ (https://nodejs.org)"; ok=1; fi
for c in npx ffmpeg ffprobe; do
  if command -v $c >/dev/null; then echo "OK    $c"; else echo "KURANG $c"; ok=1; fi
done
exit $ok
