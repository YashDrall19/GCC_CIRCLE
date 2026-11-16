import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'League of GCC Leaders',
  description: 'Meet the technology, talent, and business leaders shaping the future of India\'s Global Capability Centres.',
  path: '/league',
});

export default function LeagueLayout({ children }: { children: React.ReactNode }) { return children; }
