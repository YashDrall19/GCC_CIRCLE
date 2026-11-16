import type { Metadata } from 'next';

export const siteUrl = 'https://www.gcccircle.com';
export const siteName = 'GCC Circle';
export const defaultDescription =
  "India's invite-only leadership community for GCC Heads, CXOs, technology, talent, and transformation leaders.";

export function pageMetadata({
  title,
  description,
  path = '/',
  noIndex = false,
}: {
  title: string;
  description: string;
  path?: string;
  noIndex?: boolean;
}): Metadata {
  const url = new URL(path, siteUrl).toString();

  return {
    title,
    description,
    alternates: { canonical: path },
    robots: noIndex ? { index: false, follow: false } : undefined,
    openGraph: {
      type: 'website',
      url,
      title,
      description,
      siteName,
      images: [{ url: '/banners/gcchomepage.png', width: 1200, height: 630, alt: 'GCC Circle leadership community' }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/banners/gcchomepage.png'],
    },
  };
}
