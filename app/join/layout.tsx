import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Join GCC Circle',
  description: 'Apply to join GCC Circle, India\'s curated executive community for GCC Heads, CXOs, technology, talent, and transformation leaders.',
  path: '/join',
});

export default function JoinLayout({ children }: { children: React.ReactNode }) { return children; }
