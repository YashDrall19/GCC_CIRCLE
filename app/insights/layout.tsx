import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'GCC Insights, Research and News',
  description: 'Explore GCC leadership insights, industry news, research, reports, and case studies shaping Global Capability Centres in India.',
  path: '/insights',
});

export default function InsightsLayout({ children }: { children: React.ReactNode }) { return children; }
