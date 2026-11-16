import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  return pageMetadata({
    title: 'GCC Leadership Insight',
    description: 'Read GCC Circle perspectives on the leaders, talent, technology, and strategies shaping Global Capability Centres in India.',
    path: `/insights/blogs/${encodeURIComponent(params.slug)}`,
  });
}

export default function BlogArticleLayout({ children }: { children: React.ReactNode }) { return children; }
