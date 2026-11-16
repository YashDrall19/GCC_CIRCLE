'use client';

import { useEffect, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

type PageMotionProps = {
  children: React.ReactNode;
  className?: string;
};

/**
 * A deliberately restrained motion system shared by the public-facing pages.
 * It gives each route an entrance and makes existing cards/sections feel alive
 * without requiring a second copy of the page content or fragile class names.
 */
export default function PageMotion({ children, className = '' }: PageMotionProps) {
  const root = useRef<HTMLElement>(null);
  const [introReady, setIntroReady] = useState(false);

  useEffect(() => {
    const markReady = () => setIntroReady(true);
    if (document.documentElement.dataset.gccIntroComplete === 'true') markReady();
    window.addEventListener('gcc-intro-complete', markReady);
    return () => window.removeEventListener('gcc-intro-complete', markReady);
  }, []);

  useGSAP(
    () => {
      if (!introReady || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const hero = root.current?.querySelector('section');
      if (hero) {
        // Headings own their bespoke effects (notably the homepage generator text).
        const heroCopy = hero.querySelectorAll('p, [data-motion-hero], a, button');
        gsap.from(heroCopy, {
          y: 28,
          opacity: 0,
          duration: 0.85,
          ease: 'power3.out',
          stagger: 0.075,
          delay: 0.08,
          clearProps: 'transform,opacity',
        });
      }

      const sections = gsap.utils.toArray<HTMLElement>('section', root.current).slice(1);
      sections.forEach((section) => {
        const heading = section.querySelectorAll('h2, h3, [data-motion-heading]');
        if (heading.length) {
          gsap.from(heading, {
            scrollTrigger: { trigger: section, start: 'top 82%', once: true },
            y: 22,
            opacity: 0,
            duration: 0.7,
            ease: 'power3.out',
            stagger: 0.08,
          });
        }

        const cards = section.querySelectorAll(
          '[class*="rounded"], article, li:not([class*="inline"])'
        );
        if (cards.length) {
          gsap.from(cards, {
            scrollTrigger: { trigger: section, start: 'top 78%', once: true },
            y: 26,
            opacity: 0,
            scale: 0.985,
            duration: 0.62,
            ease: 'power3.out',
            stagger: { amount: Math.min(cards.length * 0.06, 0.45), from: 'start' },
            clearProps: 'transform,opacity',
          });
        }
      });

      // A gentle depth shift on the decorative glows already present in each hero.
      root.current?.querySelectorAll<HTMLElement>('[class*="blur-"]').forEach((glow) => {
        gsap.to(glow, {
          yPercent: -5,
          xPercent: 2,
          ease: 'none',
          scrollTrigger: {
            trigger: glow.closest('section'),
            start: 'top bottom',
            end: 'bottom top',
            scrub: 1.2,
          },
        });
      });
    },
    { scope: root, dependencies: [introReady] }
  );

  return (
    <main ref={root} className={className} data-page-motion>
      {children}
    </main>
  );
}
