import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: 'TRISUMA STUDIO - AI Photo & Cinema Engine',
  description:
    'Edit foto jadi momen istimewa dalam 1 klik, atur warna offline tanpa batas kuota, dan buat video sinematik langsung dari browser. Cepat, privat, dan gratis.',
  keywords: [
    'TRISUMA STUDIO',
    'edit foto AI',
    'restorasi foto lama',
    'foto produk UMKM',
    'studio foto online',
    'edit video sinematik',
  ],
  authors: [{ name: 'Tri Sudarmawan' }],
  openGraph: {
    title: 'TRISUMA STUDIO - AI Photo & Cinema Engine',
    description:
      'Ubah foto biasa jadi momen istimewa dalam 1 klik. Dilengkapi 8 preset Momen 1-Klik, slider warna offline, dan Prompt Director Studio.',
    type: 'website',
    locale: 'id_ID',
    siteName: 'TRISUMA STUDIO',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TRISUMA STUDIO - AI Photo & Cinema Engine',
    description:
      'Edit foto & video sinematik 1-klik langsung dari browser. Cepat, privat, tanpa batas mode offline.',
  },
};

// Menerapkan tema tersimpan sebelum halaman tampil, supaya tidak berkedip.
const themeScript = `try{var t=localStorage.getItem('trisuma_studio_theme');document.documentElement.dataset.theme=(t==='light'||t==='dark')?t:'dark';}catch(e){document.documentElement.dataset.theme='dark';}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      data-theme="dark"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body suppressHydrationWarning className="min-h-full flex flex-col">
        {children}
      </body>
    </html>
  );
}
