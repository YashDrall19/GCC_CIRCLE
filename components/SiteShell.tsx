'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Navbar from '@/components/navbar';
import Footer from '@/components/footer';
import ParticlesBackground from '@/components/particles-background';
import IntroLoader from '@/components/IntroLoader';
import { AuthProvider } from '@/contexts/AuthContext';

export default function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith('/admin');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAdminRoute) document.body.style.overflow = loading ? 'hidden' : 'auto';
    return () => { document.body.style.overflow = 'auto'; };
  }, [loading, isAdminRoute]);

  useEffect(() => {
    if (isAdminRoute) return;
    const timer = window.setTimeout(() => setLoading(false), 5000);
    return () => window.clearTimeout(timer);
  }, [isAdminRoute]);

  if (isAdminRoute) return <AuthProvider>{children}</AuthProvider>;

  return (
    <AuthProvider>
      <ParticlesBackground />
      <Navbar />
      <main className="min-h-screen">{children}</main>
      <Footer />
      <div className="fixed inset-0 pointer-events-none z-[60] overflow-hidden opacity-[0.03]">
        <div className="absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-[#D2A679] to-transparent animate-scan-line" />
      </div>
      {loading && <IntroLoader onFinish={() => setLoading(false)} />}
    </AuthProvider>
  );
}
