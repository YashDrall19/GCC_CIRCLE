import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Contact GCC Circle',
  description: 'Connect with GCC Circle for membership, partnerships, leadership experiences, and collaboration opportunities.',
  path: '/contact',
});

export default function ContactLayout({ children }: { children: React.ReactNode }) { return children; }
