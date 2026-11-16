import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({ title: 'Member Dashboard', description: 'GCC Circle member dashboard.', path: '/dashboard', noIndex: true });
export default function DashboardLayout({ children }: { children: React.ReactNode }) { return children; }
