# Skill: API Mega Hub (TRISUMA Ecosystem)
Kurasi endpoint Public REST API gratis (tanpa API key) dari `cporter202/API-mega-list`:

1. **Cuaca Lokal Lumajang (Open-Meteo API):**
   `GET https://api.open-meteo.com/v1/forecast?latitude=-8.1335&longitude=113.2246&current=temperature_2m,wind_speed_10m`
2. **Kurs USD ke IDR Real-Time (Frankfurter API):**
   `GET https://api.frankfurter.app/latest?from=USD&to=IDR`
3. **Ekstrak Metadata & Thumbnail Link (Microlink API):**
   `GET https://api.microlink.io/?url=<ENCODED_URL>`
4. **Generator Gambar Grafik PNG (QuickChart API):**
   `GET https://quickchart.io/chart?width=800&height=420&c=<ENCODED_CHART_JSON>`
5. **Generator Gambar Cepat Tanpa Kuota Utama (Pollinations API):**
   `GET https://image.pollinations.ai/prompt/<ENCODED_PROMPT>?width=1080&height=1920&nologo=true`

## Aturan Eksekusi
- Gunakan `GEMINI_API_KEY` dari Windows User Environment Variable untuk penalaran cerdas.
- Utamakan endpoint gratis di atas agar cepat, hemat kuota, dan tanpa ketergantungan Python.
