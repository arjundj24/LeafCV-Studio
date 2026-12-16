import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';

const geistSans = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-geist-sans',
  weight: '100 900',
});
const geistMono = localFont({
  src: './fonts/GeistMonoVF.woff',
  variable: '--font-geist-mono',
  weight: '100 900',
});

const IS_VERCEL_PREVIEW = process.env.VERCEL_ENV === 'preview';
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://leaf-cv-studio.vercel.app').replace(/\/+$/, '');

export const viewport: Viewport = {
  themeColor: '#059669',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'LeafCV Studio — Free Overleaf LaTeX Resume Builder & ATS Checker for Students',
  description:
    "Build 100% ATS-friendly Overleaf LaTeX resumes in 3 minutes without writing LaTeX code. Clone any senior's CV format, auto-import GitHub/LeetCode/LinkedIn, run an 8-pillar ATS score audit, and open directly in Overleaf.",
  applicationName: 'LeafCV Studio',
  authors: [{ name: 'Arjun Dev J', url: 'https://github.com/arjundj24' }],
  creator: 'Arjun Dev J',
  keywords: [
    'LeafCV',
    'LeafCV Studio',
    'Overleaf resume builder',
    'LaTeX resume builder',
    'free ATS resume checker',
    'Jake resume generator',
    'RenderCV builder',
    'engineering student resume builder',
    'campus placement resume format',
    'IIT NIT resume template Overleaf',
    'GitHub to resume generator',
    'clone CV format to LaTeX',
  ],
  alternates: {
    canonical: SITE_URL,
  },
  robots: {
    index: !IS_VERCEL_PREVIEW,
    follow: !IS_VERCEL_PREVIEW,
    googleBot: {
      index: !IS_VERCEL_PREVIEW,
      follow: !IS_VERCEL_PREVIEW,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    url: SITE_URL,
    siteName: 'LeafCV Studio',
    title: 'LeafCV Studio — Free Overleaf LaTeX Resume Builder & ATS Checker',
    description:
      'Turn your GitHub repos & old PDFs into a crisp 1-page Overleaf LaTeX CV. Clone any CV format, audit ATS flaws, and open directly in Overleaf in 1 click.',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'LeafCV Studio — Free Overleaf LaTeX Resume Builder & ATS Checker',
    description:
      'Build 100% ATS-friendly Overleaf LaTeX resumes without writing LaTeX code. Auto-import GitHub projects, clone any CV format, and export to Overleaf.',
  },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? {
        verification: {
          google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
        },
      }
    : {}),
};

const jsonLdSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'LeafCV Studio',
  alternateName: 'LeafCV — Overleaf LaTeX Resume Builder',
  url: SITE_URL,
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'Web',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
  author: {
    '@type': 'Person',
    name: 'Arjun Dev J',
    url: 'https://github.com/arjundj24',
  },
  description:
    'Free Overleaf LaTeX resume builder, custom CV format cloner, multi-CV merger, GitHub importer, and 8-pillar ATS resume checker built for engineering students and software developers.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdSchema) }}
        />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>{children}</body>
    </html>
  );
}
