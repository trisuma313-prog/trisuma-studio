// dump-project.mjs
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = process.cwd();
const CHUNK = 60000;
const MAX_FILE = 20000;
const IGNORE_DIRS = new Set([
  "node_modules", ".next", ".git", ".vercel", "dist", "build",
  "coverage", ".turbo", "out", ".vscode", "public",
]);
const SKIP_FILES = new Set([
  "package-lock.json", "yarn.lock", "pnpm-lock.yaml",
  "next-env.d.ts", "dump-project.mjs", "project-dump.txt", ".clip-tmp.txt",
]);
const SKIP_SUFFIX = [".bak", ".bak2", ".tsbuildinfo"];
const CODE_EXT = new Set([
  ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".mts",
  ".json", ".css", ".sql", ".md",
]);

const SECRET_PATTERNS = [
  /AIza[0-9A-Za-z_\-]{30,}/g,
  /r8_[A-Za-z0-9]{20,}/g,
  /hf_[A-Za-z0-9]{20,}/g,
  /sk-[A-Za-z0-9_\-]{20,}/g,
  /eyJ[A-Za-z0-9_\-]{10,}\.[A-Za-z0-9_\-]{10,}\.[A-Za-z0-9_\-]{10,}/g,
  /(sb_secret|sb_publishable)_[A-Za-z0-9_\-]{10,}/g,
];
const redact = (s) => {
  let out = s;
  for (const re of SECRET_PATTERNS) out = out.replace(re, "[DISENSOR]");
  return out.replace(
    /((?:key|secret|token|password)\w*\s*[:=]\s*["'`])([^"'`\n]{16,})(["'`])/gi,
    "$1[DISENSOR]$3"
  );
};

const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (!IGNORE_DIRS.has(e.name)) walk(full);
    } else {
      files.push(path.relative(ROOT, full).split(path.sep).join("/"));
    }
  }
})(ROOT);
files.sort();

let out = "";
out += `# LAPORAN PROYEK\nTanggal: ${new Date().toISOString()}\nNode: ${process.version}\n\n`;
out += "## STRUKTUR FILE\n" + files.map((f) => "- " + f).join("\n") + "\n\n";

const envFiles = files.filter((f) => /(^|\/)\.env/.test(f));
out += "## VARIABEL ENV (nama saja, nilai disembunyikan)\n";
for (const f of envFiles) {
  const keys = fs.readFileSync(path.join(ROOT, f), "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => l.split("=")[0]);
  out += `${f}: ${keys.join(", ") || "(kosong)"}\n`;
}
out += "\n## ISI FILE\n";
for (const f of files) {
  if (/(^|\/)\.env/.test(f)) continue;
  if (SKIP_SUFFIX.some((s) => f.endsWith(s))) continue;
  const base = path.basename(f);
  if (SKIP_FILES.has(base) || !CODE_EXT.has(path.extname(f))) continue;
  let txt = fs.readFileSync(path.join(ROOT, f), "utf8").replace(/^\uFEFF/, "");
  if (txt.length > MAX_FILE) txt = txt.slice(0, MAX_FILE) + "\n/* ...DIPOTONG... */";
  out += `\n===== FILE: ${f} =====\n${redact(txt)}\n`;
}

fs.writeFileSync(path.join(ROOT, "project-dump.txt"), out, "utf8");

const parts = [];
for (let i = 0; i < out.length; i += CHUNK) parts.push(out.slice(i, i + CHUNK));
const arg = process.argv.find((a) => a.startsWith("--part="));
const n = arg ? parseInt(arg.split("=")[1], 10) : 1;

if (!parts[n - 1]) {
  console.log(`Bagian ${n} tidak ada. Total bagian: ${parts.length}`);
  process.exit(1);
}
const payload = `[BAGIAN ${n}/${parts.length}]\n` + parts[n - 1];

function copy(text) {
  if (process.platform === "win32") {
    const tmp = path.join(ROOT, ".clip-tmp.txt");
    fs.writeFileSync(tmp, "\uFEFF" + text, "utf8");
    const r = spawnSync(
      "powershell",
      ["-NoProfile", "-Command",
        `Get-Content -Raw -Encoding UTF8 -LiteralPath '${tmp}' | Set-Clipboard`],
      { encoding: "utf8" }
    );
    fs.unlinkSync(tmp);
    return !r.error && r.status === 0;
  }
  const tries = process.platform === "darwin"
    ? [["pbcopy", []]]
    : [["wl-copy", []], ["xclip", ["-selection", "clipboard"]], ["xsel", ["--clipboard", "--input"]]];
  for (const [cmd, args] of tries) {
    const r = spawnSync(cmd, args, { input: text, encoding: "utf8" });
    if (!r.error && r.status === 0) return true;
  }
  return false;
}

const ok = copy(payload);
console.log(`Total file dibaca : ${files.length}`);
console.log(`Total bagian      : ${parts.length}`);
console.log(ok
  ? `Bagian ${n} sudah disalin ke clipboard. Tinggal tempel (Ctrl+V) di chat.`
  : "Clipboard gagal. Buka file project-dump.txt lalu salin manual.");
if (n < parts.length) console.log(`Selanjutnya: node dump-project.mjs --part=${n + 1}`);