import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  return pageMetadata({
    title: 'GCC Circle Event',
    description: 'Explore a GCC Circle leadership experience for senior GCC decision-makers, technology leaders, and talent leaders in India.',
    path: `/events/${encodeURIComponent(params.id)}`,
  });
}

export default function EventLayout({ children }: { children: React.ReactNode }) { return children; }
