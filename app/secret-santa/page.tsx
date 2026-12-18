import { notFound } from 'next/navigation';
// import Exchange from './exchange';

export const metadata = {
  title: 'Secret Santa | Talentiser',
  robots: {index:false, follow:false},
  referrer: 'no-referrer' as const,
};

export default function SantaPage() {
  // return <Exchange />;
  notFound();
}
