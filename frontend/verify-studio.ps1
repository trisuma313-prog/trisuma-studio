# TRISUMA STUDIO - Automated Visual QA menggunakan agent-browser
$url = "http://localhost:3000"
$outDir = "C:\Users\TRI SUMA\trisuma-studio\frontend\qa-screenshots"
if (-not (Test-Path $outDir)) { New-Item -ItemType Directory -Path $outDir -Force | Out-Null }

Write-Host "[1/5] Membuka $url ..." -ForegroundColor Cyan
agent-browser open $url
agent-browser wait --load networkidle

Write-Host "[2/5] Mengambil snapshot interaktif awal ..." -ForegroundColor Cyan
agent-browser snapshot -i

Write-Host "[3/5] Menyimpan screenshot halaman utama (Studio Foto) ..." -ForegroundColor Cyan
agent-browser screenshot "$outDir\01-studio-foto.png"

Write-Host "[4/5] Mengecek tab Studio Video & Editor Pro ..." -ForegroundColor Cyan
# Pastikan jalankan ulang snapshot -i setiap kali DOM berubah
agent-browser snapshot -i
agent-browser wait 1000
agent-browser screenshot "$outDir\02-full-page.png" --full

Write-Host "[5/5] Menutup sesi agent-browser dengan bersih ..." -ForegroundColor Cyan
agent-browser close

Write-Host "[OK] Verifikasi selesai! Screenshot tersimpan di $outDir" -ForegroundColor Green