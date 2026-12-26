export type EditCategoryId =
  | 'koreksi-restorasi'
  | 'potret-wajah'
  | 'cahaya-warna'
  | 'film-era'
  | 'manipulasi-komposisi'
  | 'kolase-bingkai'
  | 'kamera-fotografi'
  | 'seni-3d-anime'
  | 'alam-futuristik'
  | 'produk-umkm';

export interface EditCategoryMeta {
  id: EditCategoryId;
  label: string;
  shortLabel: string;
  description: string;
  recommendedRoom: 'remix-foto' | 'momen' | 'gaya-art' | 'kolase' | 'editor-pro';
  accentClass: string;
}

export const EDIT_CATEGORIES: EditCategoryMeta[] = [
  {
    id: 'koreksi-restorasi',
    label: 'Koreksi & Restorasi',
    shortLabel: 'Koreksi',
    description: 'Pertajam detail, hapus blur, upscale 4K, HDR, dan pulihkan foto lama.',
    recommendedRoom: 'remix-foto',
    accentClass: 'text-emerald-500 border-emerald-500/30 bg-emerald-500/10',
  },
  {
    id: 'potret-wajah',
    label: 'Potret & Retouch Wajah',
    shortLabel: 'Potret',
    description: 'Haluskan kulit, perjelas wajah, makeup, rambut, pakaian, dan momen keluarga.',
    recommendedRoom: 'momen',
    accentClass: 'text-rose-500 border-rose-500/30 bg-rose-500/10',
  },
  {
    id: 'cahaya-warna',
    label: 'Cahaya, Warna & Atmosfer',
    shortLabel: 'Cahaya & Warna',
    description: 'Golden hour, senja, mode malam, neon, bokeh, duotone, dan color grading.',
    recommendedRoom: 'momen',
    accentClass: 'text-amber-500 border-amber-500/30 bg-amber-500/10',
  },
  {
    id: 'film-era',
    label: 'Film Analog & Era',
    shortLabel: 'Film & Era',
    description: 'Kodak, Fujifilm, Polaroid, VHS, film grain, vintage, dan era 80an/90an.',
    recommendedRoom: 'momen',
    accentClass: 'text-orange-500 border-orange-500/30 bg-orange-500/10',
  },
  {
    id: 'manipulasi-komposisi',
    label: 'Manipulasi & Komposisi',
    shortLabel: 'Komposisi',
    description: 'Hapus background/objek/orang, teks, dan watermark.',
    recommendedRoom: 'remix-foto',
    accentClass: 'text-violet-500 border-violet-500/30 bg-violet-500/10',
  },
  {
    id: 'kolase-bingkai',
    label: 'Kolase & Bingkai',
    shortLabel: 'Kolase',
    description: 'Buat kolase, split screen, before & after, dan bingkai foto.',
    recommendedRoom: 'kolase',
    accentClass: 'text-amber-500 border-amber-500/30 bg-amber-500/10',
  },
  {
    id: 'kamera-fotografi',
    label: 'Kamera & Sinematografi',
    shortLabel: 'Kamera',
    description: 'Sudut pandang drone, macro, fisheye, wide angle, street, dan gaya editorial.',
    recommendedRoom: 'remix-foto',
    accentClass: 'text-sky-500 border-sky-500/30 bg-sky-500/10',
  },
  {
    id: 'seni-3d-anime',
    label: 'Seni, Sketsa & 3D/Anime',
    shortLabel: 'Seni & 3D',
    description: 'Cat air, sketsa pensil, cat minyak, anime, Ghibli, Pixar, dan render 3D.',
    recommendedRoom: 'gaya-art',
    accentClass: 'text-pink-500 border-pink-500/30 bg-pink-500/10',
  },
  {
    id: 'alam-futuristik',
    label: 'Dunia, Alam & Futuristik',
    shortLabel: 'Alam & Sci-Fi',
    description: 'Pegunungan, bawah air, arsitektur, cyberpunk, steampunk, dan luar angkasa.',
    recommendedRoom: 'remix-foto',
    accentClass: 'text-cyan-500 border-cyan-500/30 bg-cyan-500/10',
  },
  {
    id: 'produk-umkm',
    label: 'Produk, UMKM & Konten',
    shortLabel: 'UMKM & Konten',
    description: 'Foto produk komersial, kuliner, kemasan, iklan, branding, dan media sosial.',
    recommendedRoom: 'kolase',
    accentClass: 'text-indigo-500 border-indigo-500/30 bg-indigo-500/10',
  },
];

const EDIT_TYPE_GROUPS: [EditCategoryId, string[]][] = [
  ['koreksi-restorasi', ['restorasi', 'warnai', 'restoreoldphoto', 'removeblur', 'sharpenimage', 'upscale4k', 'hdrlook', 'removewatermark', 'resizeimage', 'cropimage']],
  ['potret-wajah', ['portrait', 'headshot', 'enhanceface', 'smoothskin', 'removeblemishes', 'whiteteeth', 'brighteneyes', 'makeupedit', 'naturalglow', 'portraitlight', 'studioeffect', 'studio', 'ageprogress', 'ageback', 'swapface', 'changehairstyle', 'haircolor', 'changeclothes', 'familyportrait', 'coupleportrait', 'petportrait', 'babyphotoshoot', 'maternityedit', 'linkedinprofile', 'passportphoto', 'idphoto', 'weddingedit', 'anniversaryedit', 'birthdayedit', 'festivaledit']],
  ['cahaya-warna', ['goldenhour', 'bluehour', 'sunset', 'sunsetedit', 'sunrise', 'sunriseedit', 'senja', 'nightmode', 'neon', 'moody', 'moodytone', 'dramaticlighting', 'volumetriclight', 'rimlight', 'silhouette', 'backlit', 'blackandwhite', 'colorpop', 'duotone', 'cinematicgrade', 'tealorange', 'mattefinish', 'softfocus', 'bokeheffect', 'bokeh', 'depthoffield', 'lensflare', 'lightleak', 'coloredlights', 'doubleexposure', 'skyreplacement', 'longexposure', 'motionblur', 'addreflection', 'mirrorimage']],
  ['film-era', ['filmgrain', 'kodak', 'fujifilm', 'polaroid', 'polaroidstyle', 'vintage', 'vintagefilm', 'retro', 'retrostyle', '80s', '90s', 'vhslook', 'oldphoto', 'newspapereffect']],
  ['manipulasi-komposisi', ['removebackground', 'removeobject', 'addpeople', 'removepeople', 'addtext', 'changetext', 'addname', 'addwatermark', 'minimaledit', 'luxurylook', 'creativeedit']],
  ['kolase-bingkai', ['createcollage', 'splitimage', 'beforeafter', 'addframe']],
  ['kamera-fotografi', ['photorealistic', 'hyperrealistic', 'cinematicphoto', 'editorial', 'fashion', 'lifestyle', 'streetphoto', 'travelphoto', 'wildlife', 'macrophoto', 'droneview', '360drone', 'topdown', 'lowangle', 'highangle', 'wideangle', 'telephoto', 'fisheye']],
  ['seni-3d-anime', ['characterdesign', 'conceptart', 'environmentart', 'mattepainting', 'digitalpainting', 'oilpainting', 'watercolor', 'acrylic', 'charcoal', 'pencilsketch', 'pencilrawing', 'inkdrawing', 'crosshatching', 'comicbook', 'sketch', 'vectorart', 'manga', 'anime', 'makeitanime', 'makeitcartoon', 'ghibli', 'ghibliart', 'pixar', 'pixarstyle', 'lowpoly', 'voxel', 'pixelart', 'clayrender', '3drender', 'makeit3d', 'octanerender', 'unrealengine', 'blender', 'midjourneystyle', 'imageprompt', 'toyportrait', 'actionfigure']],
  ['alam-futuristik', ['alam', 'underwater', 'ocean', 'mountains', 'forest', 'desert', 'cityscape', 'architecturephoto', 'interior', 'minimalinterior', 'luxury', 'cyberpunk', 'steampunk', 'dieselpunk', 'solarpunk', 'postapocalyptic', 'fantasy', 'scifi', 'space', 'planet', 'galaxy', 'nebula']],
  ['produk-umkm', ['umkm', 'productphoto', 'productedit', 'ecommerceedit', 'foodedit', 'packaging', 'advertising', 'billboard', 'posterdesign', 'brandingmockup', 'logo', 'iconset', 'mascot', 'instagramedit', 'youtubethumbnail']],
];

const EDIT_TYPE_BY_CODE: Record<string, EditCategoryId> = {};
for (const [catId, codes] of EDIT_TYPE_GROUPS) {
  for (const code of codes) EDIT_TYPE_BY_CODE[code.toLowerCase()] = catId;
}

export const CATEGORY_LABEL_BY_ID = Object.fromEntries(
  EDIT_CATEGORIES.map((c) => [c.id, c.label])
) as Record<EditCategoryId, string>;

export function resolveEditType(code: string, fallbackGroup: string): EditCategoryId {
  const mapped = EDIT_TYPE_BY_CODE[code.toLowerCase()];
  if (mapped) return mapped;
  const g = fallbackGroup.toLowerCase();
  if (g.includes('restorasi')) return 'koreksi-restorasi';
  if (g.includes('potret')) return 'potret-wajah';
  if (g.includes('cahaya') || g.includes('warna')) return 'cahaya-warna';
  if (g.includes('film')) return 'film-era';
  if (g.includes('kolase') || g.includes('bingkai')) return 'kolase-bingkai';
  if (g.includes('fotografi')) return 'kamera-fotografi';
  if (g.includes('seni') || g.includes('anime') || g.includes('3d')) return 'seni-3d-anime';
  if (g.includes('alam') || g.includes('futuristik')) return 'alam-futuristik';
  if (g.includes('branding') || g.includes('komersial')) return 'produk-umkm';
  return 'manipulasi-komposisi';
}

export type VideoSkillCategoryId =
  | 'timeline-transisi'
  | 'vfx-atmosfer'
  | 'color-grading-video'
  | 'audio-caption'
  | 'ai-video-motion';

export interface VideoSkillItem {
  id: string;
  name: string;
  detail: string;
  mode: 'offline' | 'ai';
}

export interface VideoSkillGroup {
  id: VideoSkillCategoryId;
  label: string;
  subtitle: string;
  targetTab: 'timeline' | 'opsiA' | 'opsiB' | 'tokoh' | 'generator';
  items: VideoSkillItem[];
}

export const VIDEO_SKILL_GROUPS: VideoSkillGroup[] = [
  {
    id: 'timeline-transisi',
    label: 'Timeline, Speed & Transisi',
    subtitle: 'Potong klip, atur kecepatan, bingkai blur, dan 10 transisi KineMaster Pro.',
    targetTab: 'timeline',
    items: [
      { id: 'fade', name: 'Fade & Cross Dissolve', detail: 'Transisi halus antar klip foto/video', mode: 'offline' },
      { id: 'slide', name: 'Slide 4 Arah & Zoom', detail: 'Slide kiri/kanan/atas/bawah, Ken Burns & Zoom Out', mode: 'offline' },
      { id: 'flash-blur', name: 'Flash Putih & Blur', detail: 'Transisi klip energik untuk Reels/TikTok', mode: 'offline' },
      { id: 'speed-trim', name: 'Trim & Speed 0.5x–2x', detail: 'Slow-motion hingga fast-cut & blur background', mode: 'offline' },
    ],
  },
  {
    id: 'vfx-atmosfer',
    label: 'VFX & Atmosfer Sinematik',
    subtitle: 'Partikel dinamis & mood layer ala VivaVideo Pro langsung di browser.',
    targetTab: 'timeline',
    items: [
      { id: 'vfx-weather', name: 'Hujan, Salju & Kabut', detail: 'Partikel cuaca sinematik real-time', mode: 'offline' },
      { id: 'vfx-action', name: 'Bara Api, Petir & Shake', detail: 'Efek dramatis penuh energi + camera shake', mode: 'offline' },
      { id: 'vfx-retro', name: 'Glitch VHS, Sparkle & Confetti', detail: 'Efek retro camcorder, kilau emas, dan pesta', mode: 'offline' },
      { id: 'mood-layers', name: 'Letterbox, Light Leak & Bokeh', detail: 'Bingkai bioskop, film grain, vignette, polaroid', mode: 'offline' },
    ],
  },
  {
    id: 'color-grading-video',
    label: 'Color Grading & Filter LUT',
    subtitle: '16 LUT sinematik + slider Kecerahan, Kontras, Saturasi, dan Hangat.',
    targetTab: 'timeline',
    items: [
      { id: 'lut-cinema', name: 'Cinematic, Kodak & Noir', detail: '16 preset warna siap pakai per klip', mode: 'offline' },
      { id: 'lut-live', name: 'Manual Color Grading', detail: 'Slider brightness, contrast, saturasi & warmth', mode: 'offline' },
      { id: 'hd-export', name: 'Ekspor HD 720p / Full HD 1080p', detail: 'Render langsung MP4/WebM tanpa batas kuota', mode: 'offline' },
    ],
  },
  {
    id: 'audio-caption',
    label: 'Audio Mixer, VO & Auto-Caption',
    subtitle: 'Musik latar, rekam mic voiceover, dikte subtitle Indonesia, dan teks animasi.',
    targetTab: 'timeline',
    items: [
      { id: 'music-vo', name: 'Mixer Musik + Mic Voiceover', detail: '2 jalur audio independen dengan kontrol volume', mode: 'offline' },
      { id: 'auto-caption', name: 'Dikte Auto-Caption (ID)', detail: 'Speech-to-text Bahasa Indonesia langsung jadi subtitle', mode: 'offline' },
      { id: 'kinetic-text', name: 'Teks Berjalan, Bounce & Glow', detail: '7 animasi teks + pil latar warna & 5 gaya font', mode: 'offline' },
      { id: 'kinetic-mp4', name: 'Finishing MP4 Kinetic Title', detail: 'Tambahkan judul & hook GSAP ke video Hailuo/Kling', mode: 'ai' },
    ],
  },
  {
    id: 'ai-video-motion',
    label: 'AI Video & Animator Tokoh',
    subtitle: 'Hidupkan foto diam, gerakkan figur wajah, atau susun storyboard 10 detik.',
    targetTab: 'tokoh',
    items: [
      { id: 'i2v-photo', name: 'Foto ke Video (Image-to-Video)', detail: 'Gerakkan foto studio menjadi klip video hidup', mode: 'ai' },
      { id: 'actor-anim', name: 'AI Character Animator + TTS', detail: 'Gerakkan ekspresi tokoh + naskah VO otomatis', mode: 'ai' },
      { id: 'motion-prompt', name: 'Motion Prompt & Avatar Script', detail: 'Dolly push-in, orbit 180°, tilt-up, naskah 15-30 dtk', mode: 'offline' },
      { id: 'prompt-director', name: 'Prompt Director 4-Panel 10s', detail: 'Generator prompt Google Flow / Veo / Kling gratis', mode: 'offline' },
    ],
  },
];