import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, DM_Sans } from 'next/font/google';
import './globals.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  variable: '--font-dm-sans',
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'MAILLE D’OR · Maison de crochet, sacs faits main',
    template: '%s · MAILLE D’OR',
  },
  description:
    'Sacs en crochet façonnés à la main, en petites séries. Pochettes du soir, sacs d’épaule et pièces signatures MAILLE D’OR.',
  openGraph: {
    type: 'website',
    locale: 'fr_TN',
    siteName: 'MAILLE D’OR',
    images: [{ url: '/images/hero-ivoire.webp', width: 1600, height: 1000 }],
  },
};

export const viewport: Viewport = {
  themeColor: '#F8F5EF',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${cormorant.variable} ${dmSans.variable}`}>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
