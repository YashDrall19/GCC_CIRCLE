import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({ title: 'Member Login', description: 'GCC Circle member login.', path: '/login', noIndex: true });
export default function LoginLayout({ children }: { children: React.ReactNode }) { return children; }
