export type SkillCategory =
  | 'Restorasi'
  | 'Fotografi'
  | 'Cahaya'
  | 'Film & Era'
  | 'Futuristik'
  | 'Alam'
  | 'Branding'
  | 'Seni'
  | '3D & Anime';

export interface PhotoSkillDefinition {
  code: string;
  name: string;
  category: SkillCategory;
  agent: 'AGENT_01' | 'AGENT_02' | 'AGENT_03' | 'AGENT_05_06';
  description: string;
  modifier: string;
}

const RAW_SKILLS: [string, string, SkillCategory, PhotoSkillDefinition['agent'], string, string][] = [
  // Skill Restorasi Bawaan Studio
  ['restorasi', 'Restorasi Foto Rusak', 'Restorasi', 'AGENT_02', 'Perbaiki goresan, buram, & lipatan foto jadul menjadi tajam HD.', 'restored vintage photograph, remove scratches dust creases and blur, crisp HD facial details, natural skin texture'],
  ['warnai', 'Pewarnaan Foto Jadul', 'Restorasi', 'AGENT_02', 'Ubah foto hitam-putih/pudar menjadi foto berwarna alami.', 'colorized photograph with rich lifelike natural colors, realistic skin tones and daylight'],
  ['senja', 'Suasana Senja Hangat', 'Restorasi', 'AGENT_02', 'Ubah pencahayaan foto menjadi golden hour senja sinematik.', 'warm cinematic golden hour sunset atmosphere, soft amber sunlight glow'],
  ['studio', 'Studio Foto Pro 8K', 'Restorasi', 'AGENT_02', 'Ubah latar & cahaya menjadi pemotretan studio profesional.', 'professional studio portrait photography, clean backdrop, three-point softbox lighting'],
  ['alam', 'Suasana Alam Terbuka', 'Restorasi', 'AGENT_03', 'Pindahkan suasana foto ke latar alam pegunungan atau pantai.', 'scenic natural mountain or coastal landscape background, soft morning mist'],
  ['umkm', 'Foto Produk UMKM', 'Restorasi', 'AGENT_05_06', 'Percantik foto produk makanan/kemasan UMKM siap jual.', 'commercial food and product advertising photography, appetizing lighting, sharp label'],

  // 1-20: Fotografi & Gaya Realistis (AGENT_02)
  ['photorealistic', 'Photorealistic', 'Fotografi', 'AGENT_02', 'Membuat gambar tampak seperti foto nyata.', 'photorealistic raw DSLR photograph, true-to-life textures, natural optics'],
  ['hyperrealistic', 'Hyperrealistic', 'Fotografi', 'AGENT_02', 'Visual sangat realistis dengan detail ekstrem.', 'hyperrealistic extreme micro-detail, 8k resolution, ultra-sharp pores and textures'],
  ['cinematicphoto', 'Cinematic Photo', 'Fotografi', 'AGENT_02', 'Tampilan foto seperti adegan film layar lebar.', 'cinematic movie still, anamorphic lens, filmic color grading, dramatic composition'],
  ['portrait', 'Portrait', 'Fotografi', 'AGENT_02', 'Fokus pada foto potret seseorang.', 'expressive human portrait photography, flattering facial lighting, sharp eye focus'],
  ['headshot', 'Headshot', 'Fotografi', 'AGENT_02', 'Fokus wajah & kepala untuk foto profil profesional.', 'corporate executive headshot portrait, 85mm lens, clean neutral background, sharp eyes'],
  ['editorial', 'Editorial', 'Fotografi', 'AGENT_02', 'Gaya foto seperti majalah atau media profesional.', 'high-fashion editorial magazine photography, Vogue aesthetic, curated styling'],
  ['fashion', 'Fashion', 'Fotografi', 'AGENT_02', 'Menampilkan gaya fotografi fashion/model.', 'runway and studio fashion photography, stylish wardrobe, dynamic model pose'],
  ['lifestyle', 'Lifestyle', 'Fotografi', 'AGENT_02', 'Aktivitas & kehidupan sehari-hari secara natural.', 'authentic candid lifestyle photography, warm natural everyday moment'],
  ['streetphoto', 'Street Photo', 'Fotografi', 'AGENT_02', 'Fotografi jalanan spontan dan realistis.', 'candid urban street photography, 35mm documentary style, authentic city life'],
  ['travelphoto', 'Travel Photo', 'Fotografi', 'AGENT_02', 'Cocok untuk foto perjalanan, destinasi, & wisata.', 'National Geographic style travel destination photography, vibrant cultural scenery'],
  ['wildlife', 'Wildlife', 'Fotografi', 'AGENT_02', 'Fotografi hewan dan kehidupan alam liar.', 'telephoto wildlife nature photography, sharp animal fur and feather detail in natural habitat'],
  ['macrophoto', 'Macro Photo', 'Fotografi', 'AGENT_02', 'Memperlihatkan objek kecil dari jarak sangat dekat.', 'extreme macro close-up photography, 100mm macro lens, intricate surface detail'],
  ['droneview', 'Drone View', 'Fotografi', 'AGENT_02', 'Perspektif udara seperti hasil kamera drone.', 'aerial DJI drone photography, sweeping elevated landscape perspective'],
  ['360drone', '360 Drone', 'Fotografi', 'AGENT_02', 'Tampilan panorama 360° dari perspektif drone.', '360-degree tiny planet spherical aerial drone panorama'],
  ['topdown', 'Top Down', 'Fotografi', 'AGENT_02', 'Sudut pengambilan gambar tepat dari atas.', '90-degree top-down flat lay overhead camera angle'],
  ['lowangle', 'Low Angle', 'Fotografi', 'AGENT_02', 'Kamera lebih rendah dan mengarah ke atas.', 'heroic low-angle shot looking upward, monumental perspective'],
  ['highangle', 'High Angle', 'Fotografi', 'AGENT_02', 'Kamera lebih tinggi dan mengarah ke bawah.', 'elevated high-angle shot looking downward onto the subject'],
  ['wideangle', 'Wide Angle', 'Fotografi', 'AGENT_02', 'Memperluas bidang pandang dalam gambar.', 'ultra-wide angle 16mm lens photography, expansive field of view'],
  ['telephoto', 'Telephoto', 'Fotografi', 'AGENT_02', 'Kesan kamera menggunakan lensa telefoto.', '200mm telephoto lens compression, tightly framed subject with soft background'],
  ['fisheye', 'Fisheye', 'Fotografi', 'AGENT_02', 'Distorsi khas lensa fisheye.', '8mm circular fisheye lens distortion, dramatic curved perspective'],

  // 21-34: Fokus, Cahaya & Waktu (AGENT_02)
  ['depthoffield', 'Depth of Field', 'Cahaya', 'AGENT_02', 'Kedalaman fokus antara objek depan & belakang.', 'shallow depth of field, f/1.4 aperture, razor-sharp subject separation'],
  ['bokeh', 'Bokeh', 'Cahaya', 'AGENT_02', 'Latar belakang buram dengan efek bola cahaya bokeh.', 'creamy dreamy background bokeh circles, f/1.2 prime lens'],
  ['goldenhour', 'Golden Hour', 'Cahaya', 'AGENT_02', 'Cahaya hangat lembut saat matahari terbit/terbenam.', 'warm golden hour sunlight, long soft shadows, glowing amber atmosphere'],
  ['bluehour', 'Blue Hour', 'Cahaya', 'AGENT_02', 'Nuansa biru lembut setelah terbenam / sebelum terbit.', 'serene twilight blue hour lighting, cool deep cobalt sky tones'],
  ['sunset', 'Sunset', 'Cahaya', 'AGENT_02', 'Menonjolkan suasana matahari terbenam.', 'vibrant orange and magenta sunset sky, warm dusk horizon light'],
  ['sunrise', 'Sunrise', 'Cahaya', 'AGENT_02', 'Menonjolkan suasana matahari terbit.', 'fresh dawn sunrise light, soft morning mist and early golden sunbeams'],
  ['nightmode', 'Night Mode', 'Cahaya', 'AGENT_02', 'Tampilan foto malam lebih terang dan detail.', 'crisp low-light night mode photography, clean shadow detail, balanced night exposure'],
  ['neon', 'Neon', 'Cahaya', 'AGENT_02', 'Pencahayaan neon yang kuat dan berwarna.', 'vibrant cyan and magenta neon tube lighting, colorful night reflections'],
  ['moody', 'Moody', 'Cahaya', 'AGENT_02', 'Suasana gelap, emosional, dan atmosferik.', 'dark moody atmospheric photography, deep shadows, desaturated emotional tones'],
  ['dramaticlighting', 'Dramatic Lighting', 'Cahaya', 'AGENT_02', 'Pencahayaan kontras dan dramatis.', 'chiaroscuro high-contrast dramatic studio lighting, bold light and shadow'],
  ['volumetriclight', 'Volumetric Light', 'Cahaya', 'AGENT_02', 'Cahaya terlihat memiliki volume / berkas sinar.', 'volumetric god rays, visible sunbeams piercing through atmospheric haze'],
  ['rimlight', 'Rim Light', 'Cahaya', 'AGENT_02', 'Cahaya pada bagian tepi/siluet objek.', 'crisp glowing edge rim lighting outlining the subject silhouette'],
  ['silhouette', 'Silhouette', 'Cahaya', 'AGENT_02', 'Subjek tampak sebagai bayangan gelap.', 'striking dark silhouette against a bright glowing background'],
  ['backlit', 'Backlit', 'Cahaya', 'AGENT_02', 'Sumber cahaya berada di belakang subjek.', 'strong luminous backlighting with gentle lens flare halo around subject'],

  // 35-43: Warna, Film & Era (AGENT_02)
  ['blackandwhite', 'Black & White', 'Film & Era', 'AGENT_02', 'Mengubah tampilan menjadi hitam-putih.', 'classic monochrome black and white fine art photography, rich silver tonal contrast'],
  ['filmgrain', 'Film Grain', 'Film & Era', 'AGENT_02', 'Tekstur grain seperti foto film analog.', 'authentic 35mm analog film grain texture, organic celluloid look'],
  ['kodak', 'Kodak Film', 'Film & Era', 'AGENT_02', 'Karakter warna khas film fotografi Kodak.', 'shot on Kodak Portra 400 film, warm skin tones, subtle nostalgic pastel highlights'],
  ['fujifilm', 'Fujifilm', 'Film & Era', 'AGENT_02', 'Karakter warna terinspirasi film Fujifilm.', 'Fujifilm Velvia film simulation, rich emerald greens and crisp blues'],
  ['polaroid', 'Polaroid', 'Film & Era', 'AGENT_02', 'Tampilan foto instan ala Polaroid.', 'vintage Polaroid instant camera photo aesthetic, soft flash, retro color shift'],
  ['vintage', 'Vintage', 'Film & Era', 'AGENT_02', 'Nuansa klasik dan tua.', 'authentic vintage archival photograph aesthetic, warm aged patina'],
  ['retro', 'Retro', 'Film & Era', 'AGENT_02', 'Menghadirkan estetika masa lalu.', 'nostalgic retro color palette and classic mid-century styling'],
  ['80s', 'Era 1980-an', 'Film & Era', 'AGENT_02', 'Gaya visual terinspirasi era 1980-an.', '1980s retro aesthetic, analog VHS glow, bold 80s fashion and color palette'],
  ['90s', 'Era 1990-an', 'Film & Era', 'AGENT_02', 'Gaya visual terinspirasi era 1990-an.', '1990s disposable camera candid aesthetic, nostalgic 90s film tones'],

  // 44-54: Dunia Imajinatif & Futuristik (AGENT_03)
  ['cyberpunk', 'Cyberpunk', 'Futuristik', 'AGENT_03', 'Dunia futuristik neon, teknologi, & urban gelap.', 'futuristic cyberpunk metropolis, rain-slicked neon streets, holographic signs, high-tech low-life'],
  ['steampunk', 'Steampunk', 'Futuristik', 'AGENT_03', 'Estetika mesin mekanis bergaya era Victoria.', 'Victorian steampunk aesthetic, intricate brass gears, copper steam machinery, vintage goggles'],
  ['dieselpunk', 'Dieselpunk', 'Futuristik', 'AGENT_03', 'Gaya retro-futuristik era industri/perang.', '1940s dieselpunk retro-futurism, heavy steel machinery, industrial art deco grit'],
  ['solarpunk', 'Solarpunk', 'Futuristik', 'AGENT_03', 'Futuristik dengan teknologi hijau berkelanjutan.', 'optimistic solarpunk eco-futuristic city, lush vertical gardens, glass architecture, clean solar energy'],
  ['postapocalyptic', 'Post-Apocalyptic', 'Futuristik', 'AGENT_03', 'Dunia setelah kehancuran atau bencana besar.', 'post-apocalyptic overgrown ruins, weathered survival gear, dramatic dusty atmosphere'],
  ['fantasy', 'Fantasy', 'Futuristik', 'AGENT_03', 'Dunia fantasi dengan elemen magis & imajinatif.', 'epic high-fantasy realm, glowing magical aura, enchanted ancient architecture'],
  ['scifi', 'Sci-Fi', 'Futuristik', 'AGENT_03', 'Tema fiksi ilmiah dan teknologi futuristik.', 'sleek hard science-fiction concept, advanced spacecraft technology, futuristic clean design'],
  ['space', 'Space', 'Futuristik', 'AGENT_03', 'Menampilkan luar angkasa.', 'deep outer space vista, zero-gravity starfield, photorealistic astronomical detail'],
  ['planet', 'Planet', 'Futuristik', 'AGENT_03', 'Fokus pada planet atau dunia asing.', 'alien exoplanet horizon, dramatic rings and moons in the sky, atmospheric terrain'],
  ['galaxy', 'Galaxy', 'Futuristik', 'AGENT_03', 'Menampilkan galaksi dan ruang kosmik.', 'spiral galaxy core filled with billions of stars, cosmic space photography'],
  ['nebula', 'Nebula', 'Futuristik', 'AGENT_03', 'Menonjolkan awan gas dan debu kosmik.', 'colorful deep-space emission nebula, glowing cosmic gas pillars and stardust'],

  // 55-64: Alam & Lingkungan (AGENT_03)
  ['underwater', 'Underwater', 'Alam', 'AGENT_03', 'Membuat adegan berada di bawah air.', 'crystal-clear underwater photography, refracted sunbeams, marine coral depth'],
  ['ocean', 'Ocean', 'Alam', 'AGENT_03', 'Fokus pada laut atau samudra.', 'expansive deep blue ocean waves, coastal horizon, fresh sea spray'],
  ['mountains', 'Mountains', 'Alam', 'AGENT_03', 'Menampilkan pegunungan dan lanskap berbukit.', 'majestic towering mountain peaks, alpine ridges, dramatic atmospheric clouds'],
  ['forest', 'Forest', 'Alam', 'AGENT_03', 'Menampilkan suasana hutan.', 'lush ancient woodland forest, moss-covered trees, dappled sunlight through canopy'],
  ['desert', 'Desert', 'Alam', 'AGENT_03', 'Menampilkan lingkungan gurun.', 'sweeping golden sand dunes, wind-rippled desert landscape under clear sky'],
  ['cityscape', 'Cityscape', 'Alam', 'AGENT_03', 'Fokus pada pemandangan kota.', 'panoramic metropolitan skyline cityscape, architectural skyscrapers and city lights'],
  ['architecturephoto', 'Architecture Photo', 'Alam', 'AGENT_03', 'Fotografi bangunan dan arsitektur.', 'professional architectural photography, tilt-shift vertical lines, geometric structure'],
  ['interior', 'Interior', 'Alam', 'AGENT_03', 'Menampilkan desain atau ruangan interior.', 'Architectural Digest interior design photography, curated furniture, balanced natural window light'],
  ['minimalinterior', 'Minimal Interior', 'Alam', 'AGENT_03', 'Interior dengan gaya minimalis dan bersih.', 'Scandinavian minimalist interior design, clean neutral palette, uncluttered modern space'],
  ['luxury', 'Luxury', 'Alam', 'AGENT_03', 'Memberikan kesan mewah, elegan, dan premium.', 'ultra-luxury opulent aesthetic, marble and gold accents, refined high-end elegance'],

  // 65-73: Produk, Iklan & Branding (AGENT_05_06)
  ['productphoto', 'Product Photo', 'Branding', 'AGENT_05_06', 'Membuat foto produk profesional.', 'commercial studio product photography, crisp specular highlights, clean hero composition'],
  ['packaging', 'Packaging', 'Branding', 'AGENT_05_06', 'Fokus pada desain kemasan produk.', 'sleek commercial product packaging showcase, sharp typography and tactile box material'],
  ['advertising', 'Advertising', 'Branding', 'AGENT_05_06', 'Gaya visual untuk kebutuhan iklan.', 'high-impact commercial advertising campaign visual, polished retouching, persuasive composition'],
  ['billboard', 'Billboard', 'Branding', 'AGENT_05_06', 'Konsep visual seperti iklan billboard.', 'outdoor urban highway billboard mockup displaying bold clean campaign visuals'],
  ['posterdesign', 'Poster Design', 'Branding', 'AGENT_05_06', 'Membuat desain poster.', 'modern graphic poster design layout, strong visual hierarchy, bold focal composition'],
  ['brandingmockup', 'Branding Mockup', 'Branding', 'AGENT_05_06', 'Menampilkan identitas merek dalam bentuk mockup.', 'clean corporate brand identity stationery and merchandise mockup presentation'],
  ['logo', 'Logo Concept', 'Branding', 'AGENT_05_06', 'Membantu membuat konsep visual logo.', 'minimalist scalable vector logo emblem design on clean solid background'],
  ['iconset', 'Icon Set', 'Branding', 'AGENT_05_06', 'Membuat kumpulan ikon dengan gaya konsisten.', 'cohesive UI vector icon set grid, uniform stroke weight and modern color palette'],
  ['mascot', 'Mascot', 'Branding', 'AGENT_05_06', 'Membuat karakter maskot untuk sebuah merek.', 'expressive friendly brand mascot character design, clean silhouette, memorable personality'],

  // 74-86: Seni & Ilustrasi (AGENT_03)
  ['characterdesign', 'Character Design', 'Seni', 'AGENT_03', 'Membuat desain karakter.', 'professional concept character design sheet, expressive silhouette, detailed costume'],
  ['conceptart', 'Concept Art', 'Seni', 'AGENT_03', 'Ilustrasi konsep untuk karakter, dunia, atau proyek.', 'AAA film and game production concept art, painterly brushwork, atmospheric storytelling'],
  ['environmentart', 'Environment Art', 'Seni', 'AGENT_03', 'Desain lingkungan atau latar dunia.', 'expansive fantasy/sci-fi environment art, rich worldbuilding scale and depth'],
  ['mattepainting', 'Matte Painting', 'Seni', 'AGENT_03', 'Latar sinematik atau lingkungan fantastis.', 'Hollywood VFX digital matte painting, photorealistic epic background vista'],
  ['digitalpainting', 'Digital Painting', 'Seni', 'AGENT_03', 'Gaya lukisan digital.', 'refined digital painting illustration, rich color blending and expressive brushstrokes'],
  ['oilpainting', 'Oil Painting', 'Seni', 'AGENT_03', 'Meniru tampilan lukisan cat minyak.', 'classical canvas oil painting, rich impasto brushstrokes, museum fine art texture'],
  ['watercolor', 'Watercolor', 'Seni', 'AGENT_03', 'Meniru teknik cat air.', 'delicate translucent watercolor painting on cold-press textured cotton paper'],
  ['acrylic', 'Acrylic Painting', 'Seni', 'AGENT_03', 'Meniru lukisan menggunakan cat akrilik.', 'vibrant contemporary acrylic painting on canvas, bold opaque pigments'],
  ['charcoal', 'Charcoal Drawing', 'Seni', 'AGENT_03', 'Gaya gambar menggunakan arang.', 'expressive fine art charcoal sketch on textured paper, dramatic smudged shading'],
  ['pencilsketch', 'Pencil Sketch', 'Seni', 'AGENT_03', 'Gaya sketsa pensil.', 'detailed graphite pencil hand-drawn sketch, clean contour lines and soft shading'],
  ['inkdrawing', 'Ink Drawing', 'Seni', 'AGENT_03', 'Gaya gambar menggunakan tinta.', 'crisp black India ink illustration, bold expressive nib linework'],
  ['crosshatching', 'Crosshatching', 'Seni', 'AGENT_03', 'Garis silang untuk bayangan dan tekstur.', 'intricate pen and ink crosshatching engraving illustration, fine tonal line density'],
  ['comicbook', 'Comic Book', 'Seni', 'AGENT_03', 'Gaya ilustrasi buku komik.', 'dynamic Western comic book illustration, bold ink outlines, halftone shading'],

  // 87-100: Animasi, 3D & Gaya Digital (AGENT_03 & AGENT_01)
  ['manga', 'Manga', '3D & Anime', 'AGENT_03', 'Gaya komik Jepang.', 'authentic Japanese black-and-white manga panel art, screentone shading, dynamic speed lines'],
  ['anime', 'Anime', '3D & Anime', 'AGENT_03', 'Gaya ilustrasi animasi Jepang.', 'modern high-budget Japanese anime key visual, cel-shaded lighting, vibrant sky'],
  ['ghibli', 'Studio Ghibli', '3D & Anime', 'AGENT_03', 'Terinspirasi estetika animasi Studio Ghibli.', 'hand-painted Studio Ghibli inspired anime aesthetic, lush nostalgic clouds and warm pastoral charm'],
  ['pixar', 'Pixar 3D', '3D & Anime', 'AGENT_03', 'Animasi 3D terinspirasi estetika film Pixar.', 'stylized 3D animated feature film look, subsurface skin scattering, expressive Pixar-inspired lighting'],
  ['lowpoly', 'Low Poly 3D', '3D & Anime', 'AGENT_03', 'Model 3D geometris dengan polygon rendah.', 'stylized low-poly 3D geometric art, clean faceted surfaces, soft global illumination'],
  ['voxel', 'Voxel Art', '3D & Anime', 'AGENT_03', 'Visual berbasis kubus/pixel 3D.', 'isometric 3D voxel cube diorama art, crisp miniature block lighting'],
  ['pixelart', 'Pixel Art', '3D & Anime', 'AGENT_03', 'Seni digital dengan bentuk pixel jelas.', '16-bit retro pixel art illustration, crisp pixel grid, curated color palette'],
  ['clayrender', 'Clay Render', '3D & Anime', 'AGENT_03', 'Objek 3D seperti dibuat dari tanah liat.', 'tactile stop-motion claymation and matte clay 3D render, soft studio ambient occlusion'],
  ['3drender', '3D Render', '3D & Anime', 'AGENT_03', 'Visual dengan tampilan hasil rendering 3D.', 'high-precision physically based 3D render, ray-traced reflections and soft studio shadows'],
  ['octanerender', 'Octane Render', '3D & Anime', 'AGENT_03', 'Estetika render diasosiasikan dengan OctaneRender.', 'photorealistic GPU path-traced 3D render aesthetic, volumetric dispersion and crisp caustics'],
  ['unrealengine', 'Unreal Engine', '3D & Anime', 'AGENT_03', 'Grafis game/real-time 3D ala Unreal Engine.', 'next-gen real-time 3D engine graphics, Lumen global illumination, Nanite micro-detail'],
  ['blender', 'Blender 3D', '3D & Anime', 'AGENT_03', 'Estetika/workflow 3D diasosiasikan dengan Blender.', 'clean Cycles path-traced 3D scene aesthetic, balanced procedural shaders and studio HDRI'],
  ['midjourneystyle', 'Midjourney Aesthetic', '3D & Anime', 'AGENT_03', 'Estetika artistik kaya detail ala Midjourney.', 'lush painterly photorealistic digital art aesthetic, intricate lighting and rich atmospheric depth'],
  ['imageprompt', 'Image Prompt Architect', '3D & Anime', 'AGENT_01', 'Mengubah ide singkat menjadi prompt gambar terstruktur & detail.', 'structured master photography and visual art prompt with subject, lens, lighting, mood, and composition details'],
];

export const PHOTO_STUDIO_SKILLS: PhotoSkillDefinition[] = RAW_SKILLS.map(
  ([code, name, category, agent, description, modifier]) => ({
    code,
    name,
    category,
    agent,
    description,
    modifier,
  })
);

export function resolveStackedSkills(userInput: string): {
  matchedSkills: PhotoSkillDefinition[];
  cleanSubjectPrompt: string;
  combinedModifier: string;
  assignedAgents: string[];
} {
  let workingText = userInput.trim();
  const matchedSkills: PhotoSkillDefinition[] = [];

  const sortedSkills = [...PHOTO_STUDIO_SKILLS].sort((a, b) => b.code.length - a.code.length);

  for (const skill of sortedSkills) {
    const cleanCode = skill.code.replace(/^\/+/, '');
    const escaped = cleanCode.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(?:^|\\s|,)\\/?${escaped}(?=\\s|,|$)`, 'gi');
    if (regex.test(workingText)) {
      if (!matchedSkills.some((m) => m.code === skill.code)) {
        matchedSkills.push(skill);
      }
      workingText = workingText.replace(regex, ' ');
    }
  }

  const cleanSubjectPrompt = workingText.replace(/\s+/g, ' ').replace(/^[,\s]+|[,\s]+$/g, '').trim();
  const combinedModifier = matchedSkills.map((s) => s.modifier).join(', ');
  const assignedAgents = Array.from(new Set(['AGENT_01', ...matchedSkills.map((s) => s.agent)]));

  return {
    matchedSkills,
    cleanSubjectPrompt,
    combinedModifier,
    assignedAgents,
  };
}

// ============================================================================
// SUPERPOWERS ENGINE (ai-image-generation, ai-video-generation, ai-avatar-video)
// ============================================================================

export function buildSuperpowerImagePrompt(
  subject: string,
  combinedModifier: string,
  aspectRatio: string = '1:1'
): string {
  const cleanSubj = subject.trim() || 'commercial product showcase';
  const styleLayer = combinedModifier
    ? `${combinedModifier}`
    : 'editorial commercial studio photography, crisp natural textures, authentic Indonesian aesthetic';

  return [
    `[MEDIUM & FRAMING] High-precision commercial visual (${aspectRatio} aspect ratio composition),`,
    `[SUBJECT & TEXTURE] ${cleanSubj},`,
    `[STYLE & OPTICAL PROFILE] ${styleLayer},`,
    `[LIGHTING CHOREOGRAPHY] directional soft key light with balanced fill shadows and subtle specular highlights,`,
    `[GUARDRAILS] ultra-sharp focal plane, natural color science, balanced exposure, no distorted anatomy, no watermarks, no garbled text`
  ].join(' ');
}

export function buildSuperpowerMotionPrompt(
  subject: string,
  cameraStyle: 'push-in' | 'orbit' | 'pan-up' | 'handheld' = 'push-in'
): string {
  const cameraMap: Record<string, string> = {
    'push-in': 'Slow controlled dolly push-in toward the focal subject on a 35mm cinema lens',
    'orbit': 'Smooth 180-degree orbital arc around the product with locked center framing',
    'pan-up': 'Gentle vertical tilt-up reveal from foreground surface to full subject',
    'handheld': 'Subtle organic handheld documentary micro-movement, authentic human presence',
  };

  return `${cameraMap[cameraStyle]}. Subject remains physically grounded: ${subject || 'featured product in warm natural daylight'}, subtle atmospheric depth, natural shadows, 24fps filmic motion blur, consistent textures throughout the clip.`;
}

export function buildAvatarPresenterScript(topic: string, durationSec: number = 15): string {
  const cleanTopic = topic.trim() || 'produk unggulan hari ini';
  if (durationSec <= 15) {
    return `Halo teman-teman! Lagi cari ${cleanTopic} yang praktis dan terpercaya? Langsung cek detailnya sekarang, kualitasnya sudah teruji dan siap bantu aktivitas harianmu!`;
  }
  return `Assalamualaikum dan halo semuanya! Hari ini kita bahas ${cleanTopic}. Banyak yang tanya kenapa ini wajib dicoba. Pertama, kualitas dan detailnya sangat rapi. Kedua, praktis banget dipakai sehari-hari. Yuk, langsung amankan sekarang sebelum kehabisan!`;
}
