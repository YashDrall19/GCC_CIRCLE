import type { Metadata } from 'next';
import DiwaliPrizeWheel from './diwali-prize-wheel';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'Diwali Wheel of Fortune | Talentiser',
  description: 'Spin the Diwali wheel to reveal your lucky number and gift.',
};

export default function DiwaliPrizePage() {
  return (
    <main className={styles.page}>
      <DiwaliPrizeWheel />
    </main>
  );
}
