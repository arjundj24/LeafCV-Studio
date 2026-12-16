import type { Metadata } from 'next';
const base = (process.env.NEXT_PUBLIC_SITE_URL || 'https://leaf-cv-studio.vercel.app').replace(/\/+$/, '');
export const metadata: Metadata = {
  title: 'Browse CV and Resume Formats | LeafCV',
  description: 'Browse CV and resume format ideas for students, professionals, career changers and more. Preview supported designs and continue editing in LeafCV.',
  alternates: { canonical: `${base}/browse` },
  openGraph: { title: 'Browse CV and Resume Formats | LeafCV', description: 'Explore resume format ideas and preview supported LeafCV designs.', url: `${base}/browse`, type: 'website' },
};
export default function BrowseLayout({children}: {children: React.ReactNode}) { return children; }
