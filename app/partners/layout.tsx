import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Partner with GCC Circle',
  description: 'Partner with GCC Circle to build trusted relationships with senior GCC leaders and support India\'s leadership ecosystem.',
  path: '/partners',
});

export default function PartnersLayout({ children }: { children: React.ReactNode }) { return children; }
