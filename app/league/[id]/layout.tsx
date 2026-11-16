import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  return pageMetadata({
    title: 'GCC Leader Profile',
    description: 'Discover leadership journeys and perspectives from the executives shaping India\'s Global Capability Centre ecosystem.',
    path: `/league/${encodeURIComponent(params.id)}`,
  });
}

export default function LeaderLayout({ children }: { children: React.ReactNode }) { return children; }
