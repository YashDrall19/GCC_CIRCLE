'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './page.module.css';

export default function SnowGlobe({ busy, revealed }: { busy: boolean; revealed: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const controls = useRef<ReturnType<typeof import('./winter-scene').createScene> | null>(null);

  useEffect(() => {
    const element = canvas.current!;
    let active = true;
    import('./winter-scene').then(({ createScene }) => {
      if (!active) return;
      controls.current = createScene(element);
      setReady(true);
    }).catch(() => { if (active) setReady(false); });
    return () => {
      active = false;
      controls.current?.dispose();
      controls.current = null;
    };
  }, []);

  useEffect(() => {
    controls.current?.animate(busy, revealed);
  }, [busy, revealed, ready]);

  return <div className={styles.globe} aria-hidden="true" data-busy={busy}>
    {!ready && <div className={styles.fallback}>
      <svg viewBox="0 0 300 300">
        <ellipse cx="150" cy="232" rx="84" ry="14" fill="#f7ffff"/>
        {[0,1,2,3].map(i => <g key={i} transform={`translate(150 ${112-i*20}) scale(${1-i*.18})`}>
          <path d="M0 0L-77 94Q0 118 77 94Z" fill="#157960" stroke="#8ee3c8" strokeWidth="3"/>
          <path d="M-61 78Q0 104 61 78" fill="none" stroke="#ffd381" strokeWidth="8" strokeDasharray="3 11" strokeLinecap="round"/>
        </g>)}
        <path d="M150 30l7 15 16 2-12 12 3 16-14-8-14 8 3-16-12-12 16-2Z" fill="#ffd17b"/>
        <rect x="61" y="244" width="178" height="36" rx="12" fill="#9a2626" stroke="#ffcf76" strokeWidth="4"/>
      </svg>
    </div>}
    <canvas ref={canvas} />
    <div className={styles.glass} />
    <span>✦</span><span>✦</span><span>✧</span>
  </div>;
}
