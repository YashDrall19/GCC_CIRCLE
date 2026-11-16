import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'GCC Leadership Events in India',
  description: 'Join invitation-only GCC Circle events, executive mixers, roundtables, and leadership experiences for senior GCC decision-makers in India.',
  path: '/events',
});

export default function EventsLayout({ children }: { children: React.ReactNode }) { return children; }
