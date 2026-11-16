import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'GCC Reports and Case Studies',
  description: 'Access GCC research, talent intelligence, benchmarking reports, compensation studies, and real-world case studies from India.',
  path: '/insights/reports-and-case-studies',
});

export default function ReportsLayout({ children }: { children: React.ReactNode }) { return children; }
