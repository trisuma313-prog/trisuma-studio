import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'TRISUMA STUDIO — AI Photo & Cinema Engine',
    short_name: 'TRISUMA',
    description:
      'Edit foto jadi momen istimewa dalam 1 klik, atur warna offline tanpa batas kuota, dan buat video sinematik langsung dari browser.',
    start_url: '/',
    display: 'standalone',
    background_color: '#09090b',
    theme_color: '#f59e0b',
    orientation: 'portrait',
    icons: [
      {
        src: '/icon.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}