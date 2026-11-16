import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'GCC Leadership Blog',
  description: 'Read GCC Circle perspectives on leadership, talent, AI, innovation, workplace transformation, and the future of Global Capability Centres.',
  path: '/insights/blogs',
});

export default function BlogsLayout({ children }: { children: React.ReactNode }) { return children; }
