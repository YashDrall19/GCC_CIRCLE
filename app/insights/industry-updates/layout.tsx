import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'GCC Industry Updates',
  description: 'Stay informed on GCC launches, leadership appointments, investments, policy updates, and ecosystem developments across India.',
  path: '/insights/industry-updates',
});

export default function IndustryUpdatesLayout({ children }: { children: React.ReactNode }) { return children; }
