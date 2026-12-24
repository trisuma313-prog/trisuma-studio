export type PresetGroup = 'Cepat' | 'Momen 1-Klik' | 'Gaya';

export interface StudioPreset {
  id: string;
  group: PresetGroup;
  label: string;
  prompt: string;
  /** Filter CSS untuk pratinjau langsung di kanvas dan thumbnail */
  filter: string;
  ratio?: string;
}

export const PRESET_GROUPS: PresetGroup[] = ['Cepat', 'Momen 1-Klik', 'Gaya'];

export const STUDIO_PRESETS: StudioPreset[] = [
  // Cepat
  {
    id: 'enhance',
    group: 'Cepat',
    label: 'Enhance',
    prompt:
      '/hdrlook /sharpenimage perbaiki pencahayaan, kontras, dan ketajaman foto secara alami dan jernih',
    filter: 'contrast(1.16) brightness(1.08) saturate(1.15)',
  },
  {
    id: 'dynamic',
    group: 'Cepat',
    label: 'Dynamic',
    prompt:
      '/hdrlook /dramaticlighting buat warna lebih hidup, dinamis, dan detail bayangan lebih keluar',
    filter: 'contrast(1.32) saturate(1.65) brightness(1.05)',
  },
  {
    id: 'ai_enhance',
    group: 'Cepat',
    label: 'AI Enhance',
    prompt:
      '/upscale4k /enhanceface tingkatkan kualitas ke HD profesional, bersihkan noise, pertahankan detail asli wajah dan objek',
    filter: 'contrast(1.28) brightness(1.18) saturate(1.4)',
  },
  {
    id: 'umkm',
    group: 'Cepat',
    label: 'Produk UMKM',
    prompt:
      '/umkm /productedit ubah pencahayaan menjadi studio produk komersial yang bersih, tajam, dan menggugah selera',
    filter: 'brightness(1.24) contrast(1.18) saturate(1.5) hue-rotate(-8deg)',
  },
  {
    id: 'jadul',
    group: 'Cepat',
    label: 'Foto jadul',
    prompt:
      '/restoreoldphoto /warnai restorasi foto lama, hilangkan goresan dan lipatan, pertajam wajah asli secara realistis',
    filter: 'sepia(0.8) contrast(1.28) brightness(0.95) saturate(0.65)',
  },

  // Momen 1-Klik (Maks 2-3 skill serasi agar hasil konsisten & emosional)
  {
    id: 'keluarga_wisuda',
    group: 'Momen 1-Klik',
    label: 'Wisuda & Keluarga',
    ratio: '3:4',
    prompt:
      '/portrait /enhanceface pencahayaan studio hangat yang bersih dan elegan untuk momen wisuda dan foto keluarga, pertahankan keaslian wajah dan ekspresi natural',
    filter: 'brightness(1.1) contrast(1.08) saturate(1.12)',
  },
  {
    id: 'restorasi_lama',
    group: 'Momen 1-Klik',
    label: 'Restorasi Kenangan',
    ratio: '3:4',
    prompt:
      '/restoreoldphoto /warnai pulihkan foto lama dan foto keluarga jadul agar jernih HD, hilangkan goresan tanpa mengubah wajah asli',
    filter: 'sepia(0.45) contrast(1.2) saturate(0.85)',
  },
  {
    id: 'kuliner_umkm',
    group: 'Momen 1-Klik',
    label: 'Kuliner Menggugah',
    ratio: '1:1',
    prompt:
      '/productphoto /macrophoto sajian kuliner hangat di atas meja kayu estetis dengan pencahayaan studio komersial yang menggugah selera',
    filter: 'brightness(1.15) contrast(1.15) saturate(1.45)',
  },
  {
    id: 'senja_sinematik',
    group: 'Momen 1-Klik',
    label: 'Senja Sinematik',
    ratio: '9:16',
    prompt:
      '/goldenhour /bokeh potret hangat penuh emosi dengan cahaya matahari terbenam keemasan dan latar belakang lembut realistis',
    filter: 'sepia(0.3) saturate(1.55) hue-rotate(-12deg) brightness(1.05)',
  },
  {
    id: 'potret_studio',
    group: 'Momen 1-Klik',
    label: 'Potret Editorial',
    ratio: '3:4',
    prompt:
      '/portrait /cinematicphoto foto potret studio modern berkelas editorial dengan pencahayaan lembut profesional dan detail kulit natural',
    filter: 'contrast(1.18) brightness(1.06) saturate(1.08)',
  },
  {
    id: 'alam_travel',
    group: 'Momen 1-Klik',
    label: 'Alam & Travel',
    ratio: '16:9',
    prompt:
      '/hdrlook /cinematicgrade warna langit, hijau alam, dan kedalaman lanskap lebih dramatis seperti film dokumenter travel',
    filter: 'contrast(1.22) saturate(1.38) brightness(1.04)',
  },
  {
    id: 'nostalgia_film',
    group: 'Momen 1-Klik',
    label: 'Nostalgia Film',
    ratio: '3:4',
    prompt:
      '/vintagefilm /filmgrain suasana kenangan hangat ala film analog dengan butiran halus dan warna lembut yang abadi',
    filter: 'sepia(0.28) contrast(1.12) saturate(0.86) hue-rotate(8deg)',
  },
  {
    id: 'studio_bersih',
    group: 'Momen 1-Klik',
    label: 'Studio Bersih',
    ratio: '1:1',
    prompt:
      '/productedit /mattefinish pencahayaan putih bersih minimalis cocok untuk katalog produk, profil profesional, dan feed modern',
    filter: 'brightness(1.2) contrast(0.98) saturate(0.9)',
  },

  // Gaya
  {
    id: 'tropical',
    group: 'Gaya',
    label: 'Tropical sunset',
    prompt:
      '/sunsetedit /goldenhour ubah suasana pencahayaan menjadi tropical sunset golden hour hangat dengan langit keemasan dan bayangan lembut realistis',
    filter: 'sepia(0.35) saturate(1.65) hue-rotate(-14deg) brightness(1.06) contrast(1.08)',
  },
  {
    id: 'subway',
    group: 'Gaya',
    label: 'Gritty subway',
    prompt:
      '/moodytone /cinematicgrade ubah tone warna menjadi sinematik urban kontras tinggi dengan pencahayaan dramatis ala film jalanan modern',
    filter: 'contrast(1.45) brightness(0.84) saturate(0.55) hue-rotate(8deg)',
  },
  {
    id: 'sketch',
    group: 'Gaya',
    label: 'Pen sketch',
    prompt:
      '/sketch ubah foto menjadi ilustrasi sketsa pena tinta hitam putih yang detail di atas kertas bertekstur halus',
    filter: 'grayscale(1) contrast(1.9) brightness(1.12)',
  },
  {
    id: 'chibi',
    group: 'Gaya',
    label: 'Chibi sticker',
    prompt:
      '/makeitcartoon /vectorart ubah subjek menjadi stiker karakter chibi 2D imut dengan garis luar putih bersih, warna cerah, dan ekspresi menggemaskan',
    filter: 'saturate(2.05) brightness(1.12) contrast(1.15) hue-rotate(-10deg)',
  },
  {
    id: 'airy',
    group: 'Gaya',
    label: 'Airy minimalist',
    prompt:
      '/mattefinish /softfocus terapkan filter airy minimalist yang bersih, terang, pastel lembut, dan cocok untuk feed komersial modern',
    filter: 'brightness(1.18) contrast(0.92) saturate(0.78)',
  },
  {
    id: 'nightlights',
    group: 'Gaya',
    label: 'Night lights',
    prompt:
      '/nightmode /bokeheffect tingkatkan nuansa malam dengan bokeh lampu kota tajam, kontras neon seimbang, dan detail wajah tetap natural',
    filter: 'brightness(0.75) contrast(1.38) saturate(1.5) hue-rotate(15deg)',
  },
  {
    id: 'analog',
    group: 'Gaya',
    label: 'Analog film',
    prompt:
      '/vintagefilm /filmgrain beri tampilan film analog nostalgia dengan butiran halus dan warna hangat pudar',
    filter: 'sepia(0.28) contrast(1.15) saturate(0.85) hue-rotate(10deg)',
  },
];