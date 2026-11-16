import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [
    ['/', 'weekly', 1],
    ['/events', 'weekly', 0.9],
    ['/partners', 'monthly', 0.8],
    ['/insights', 'weekly', 0.9],
    ['/insights/industry-updates', 'daily', 0.8],
    ['/insights/reports-and-case-studies', 'weekly', 0.8],
    ['/insights/blogs', 'weekly', 0.8],
    ['/league', 'weekly', 0.8],
    ['/contact', 'monthly', 0.6],
    ['/join', 'monthly', 0.8],
  ] as const;

  return pages.map(([path, changeFrequency, priority]) => ({
    url: new URL(path, siteUrl).toString(),
    lastModified: new Date(),
    changeFrequency,
    priority,
  }));
}
