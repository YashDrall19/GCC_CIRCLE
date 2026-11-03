import type { Metadata } from 'next';
import DiwaliPrizeWheel from './diwali-prize-wheel';

export const metadata: Metadata = {
  title: 'Diwali Wheel of Fortune | Talentiser',
  description: 'Spin the Diwali wheel to reveal your lucky number and gift.',
};

export default function DiwaliPrizePage() {
  return (
    <main className="min-h-screen px-4 py-10 sm:py-16">
      <DiwaliPrizeWheel />
    </main>
  );
}
