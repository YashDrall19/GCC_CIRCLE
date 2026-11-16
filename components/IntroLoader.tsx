'use client';

import Image from 'next/image';
import { useRef } from 'react';
import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';

interface Props {
  onFinish: () => void;
}

/** A short brand film, not a loading state. */
export default function IntroLoader({ onFinish }: Props) {
  const intro = useRef<HTMLDivElement>(null);
  const finishIntro = () => {
    document.documentElement.dataset.gccIntroComplete = 'true';
    window.dispatchEvent(new Event('gcc-intro-complete'));
    onFinish();
  };

  useGSAP(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timeline = gsap.timeline({ onComplete: finishIntro });

    if (reducedMotion) {
      timeline.to(intro.current, { opacity: 0, duration: 0.2, delay: 0.35 });
      return;
    }

    timeline
      .set('[data-intro-line]', { transformOrigin: 'left center' })
      .from('[data-intro-word]', { xPercent: -14, opacity: 0, duration: 0.78, ease: 'power4.out', stagger: 0.13 }, 0.28)
      .from('[data-intro-line]', { scaleX: 0, duration: 0.7, ease: 'power3.out', stagger: 0.1 }, 0.5)
      .to('[data-intro-word]', { xPercent: 8, opacity: 0.18, duration: 0.85, ease: 'power2.inOut', stagger: 0.04 }, 1.35)
      .from('[data-intro-logo-wrap]', { clipPath: 'inset(0 100% 0 0)', duration: 1.05, ease: 'power4.inOut' }, 1.45)
      .from('[data-intro-logo]', { scale: 0.9, opacity: 0, duration: 0.9, ease: 'expo.out' }, 1.45)
      .from('[data-intro-copy]', { y: 18, opacity: 0, duration: 0.65, ease: 'power3.out', stagger: 0.1 }, 1.85)
      .to('[data-intro-beam]', { xPercent: 125, duration: 1.5, ease: 'power1.inOut', stagger: 0.18 }, 1.65)
      .to('[data-intro-logo]', { scale: 1.045, duration: 0.65, ease: 'power2.inOut' }, 2.55)
      .to('[data-intro-copy], [data-intro-word], [data-intro-line]', { opacity: 0, y: -14, duration: 0.42, ease: 'power2.in' }, 2.82)
      .to('[data-intro-logo-wrap]', { scale: 1.45, opacity: 0, filter: 'blur(7px)', duration: 0.7, ease: 'power3.in' }, 2.9)
      .to(intro.current, { opacity: 0, duration: 0.28, ease: 'power2.out' }, 3.4);
  }, { scope: intro, dependencies: [onFinish] });

  return (
    <div ref={intro} className="fixed inset-0 z-[9999] overflow-hidden bg-[#07101c] text-white">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_20%,rgba(26,108,255,.18),transparent_38%),radial-gradient(ellipse_at_20%_82%,rgba(210,166,121,.12),transparent_34%)]" />
      <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(90deg,rgba(255,255,255,.04)_1px,transparent_1px),linear-gradient(rgba(255,255,255,.035)_1px,transparent_1px)] [background-size:clamp(36px,6vw,72px)_clamp(36px,6vw,72px)] [mask-image:linear-gradient(to_bottom,transparent,black_20%,black_80%,transparent)]" />

      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        <div data-intro-beam className="absolute -left-[45%] top-[13%] h-px w-[52%] -rotate-[18deg] bg-gradient-to-r from-transparent via-[#52a9ff] to-transparent" />
        <div data-intro-beam className="absolute -left-[40%] top-[46%] h-px w-[48%] rotate-[9deg] bg-gradient-to-r from-transparent via-white/60 to-transparent" />
        <div data-intro-beam className="absolute -left-[50%] top-[78%] h-px w-[55%] -rotate-[12deg] bg-gradient-to-r from-transparent via-[#D2A679] to-transparent" />
      </div>

      <div className="absolute inset-x-0 top-[12%] select-none overflow-hidden text-[clamp(3.6rem,11vw,10rem)] font-black leading-[.82] tracking-[-.075em] text-white/[0.055] sm:top-[16%]" aria-hidden="true">
        <p data-intro-word className="whitespace-nowrap">LEAD WITH CLARITY</p>
        <p data-intro-word className="ml-[9vw] mt-[.2em] whitespace-nowrap">BUILD WHAT&apos;S NEXT</p>
        <p data-intro-word className="ml-[-4vw] mt-[.2em] whitespace-nowrap">MOVE TOGETHER</p>
      </div>

      <div className="absolute left-[8%] right-[8%] top-1/2 h-px bg-white/10" aria-hidden="true">
        <span data-intro-line className="absolute left-0 top-0 h-px w-[18%] bg-[#D2A679]" />
        <span data-intro-line className="absolute right-0 top-0 h-px w-[22%] bg-[#59aeff]" />
      </div>

      <div className="relative z-10 flex h-full flex-col items-center justify-center px-7 text-center">
        <div data-intro-logo-wrap className="w-[min(78vw,580px)]">
          <Image data-intro-logo src="/logo/whitelogo.png" alt="GCC Circle" width={1500} height={1500} priority className="h-auto w-full drop-shadow-[0_16px_45px_rgba(0,0,0,.55)]" />
        </div>
        <div className="-mt-[11%] flex flex-col items-center sm:-mt-[9%]">
          <p data-intro-copy className="text-[10px] font-semibold uppercase tracking-[.38em] text-[#D2A679] sm:text-xs">India&apos;s executive ecosystem</p>
          <p data-intro-copy className="mt-3 max-w-xs text-xs leading-relaxed text-white/55 sm:max-w-md sm:text-sm">A room for the leaders building the next era of global capability.</p>
        </div>
      </div>

      <div className="absolute bottom-7 left-7 right-7 flex items-end justify-between text-left font-mono text-[8px] uppercase tracking-[.2em] text-white/35 sm:bottom-10 sm:left-10 sm:right-10 sm:text-[10px]" data-intro-copy>
        <span>GCC Circle / 2026</span><span className="text-right">Connect · Network · Influence</span>
      </div>

      <div className="absolute inset-x-0 bottom-0 z-30 h-[3px] bg-gradient-to-r from-[#D2A679] via-white to-[#1a6cff]" />
    </div>
  );
}
