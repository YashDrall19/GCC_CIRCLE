import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import SiteShell from '@/components/SiteShell';
import { defaultDescription, siteName, siteUrl } from '@/lib/seo';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'GCC Circle | India\'s GCC Leadership Community', template: '%s | GCC Circle' },
  description: defaultDescription,
  applicationName: siteName,
  keywords: ['GCC leaders India', 'Global Capability Centres', 'GCC community', 'GCC events', 'technology leadership', 'talent leadership'],
  authors: [{ name: 'GCC Circle' }],
  creator: 'GCC Circle',
  publisher: 'GCC Circle',
  formatDetection: { email: false, address: false, telephone: false },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: siteUrl,
    siteName,
    title: "GCC Circle | India's GCC Leadership Community",
    description: defaultDescription,
    images: [{ url: '/banners/gcchomepage.png', width: 1200, height: 630, alt: 'GCC Circle leadership community' }],
  },
  twitter: { card: 'summary_large_image', images: ['/banners/gcchomepage.png'] },
  verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION },
};

const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: siteName,
  url: siteUrl,
  logo: `${siteUrl}/logo/whitelogo.png`,
  description: defaultDescription,
  sameAs: ['https://www.linkedin.com/company/gcc-circle'],
  parentOrganization: { '@type': 'Organization', name: 'Talentiser', url: 'https://talentiser.com' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-[#070b14] antialiased overflow-x-hidden`}>
        <SiteShell>{children}</SiteShell>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }} />
      </body>
    </html>
  );
}
