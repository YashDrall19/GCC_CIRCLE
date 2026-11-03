'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import styles from './diwali-prize-wheel.module.css';

type SpinResult = {
  number: number;
  gift: string;
  repeat: boolean;
};

const isSpinResult = (value: unknown): value is SpinResult => {
  if (!value || typeof value !== 'object') return false;

  const result = value as Record<string, unknown>;
  return (
    typeof result.number === 'number' &&
    result.number >= 1 &&
    result.number <= 62 &&
    typeof result.gift === 'string' &&
    typeof result.repeat === 'boolean'
  );
};

export default function DiwaliPrizeWheel() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prizeRef = useRef<HTMLDivElement>(null);
  const rotationRef = useRef(0);
  const [identity, setIdentity] = useState('');
  const [number, setNumber] = useState<number | null>(null);
  const [gift, setGift] = useState('');
  const [repeat, setRepeat] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    const center = canvas.width / 2;
    const radius = center - 18;
    const colors = ['#174a83', '#763e72', '#187b83', '#a94f3b', '#254a9a', '#a76b2d'];
    const segmentCount = 12;

    for (let index = 0; index < segmentCount; index += 1) {
      const start = (index * 2 * Math.PI) / segmentCount - Math.PI / 2;
      const end = ((index + 1) * 2 * Math.PI) / segmentCount - Math.PI / 2;

      context.beginPath();
      context.moveTo(center, center);
      context.arc(center, center, radius, start, end);
      context.closePath();
      context.fillStyle = colors[index % colors.length];
      context.fill();
      context.strokeStyle = 'rgba(242, 207, 135, 0.72)';
      context.lineWidth = 3;
      context.stroke();

      const middle = (start + end) / 2;
      const decorationX = center + Math.cos(middle) * radius * 0.7;
      const decorationY = center + Math.sin(middle) * radius * 0.7;
      const sparkleSize = 12;

      context.beginPath();
      context.moveTo(decorationX, decorationY - sparkleSize);
      context.quadraticCurveTo(decorationX + 2, decorationY - 2, decorationX + sparkleSize, decorationY);
      context.quadraticCurveTo(decorationX + 2, decorationY + 2, decorationX, decorationY + sparkleSize);
      context.quadraticCurveTo(decorationX - 2, decorationY + 2, decorationX - sparkleSize, decorationY);
      context.quadraticCurveTo(decorationX - 2, decorationY - 2, decorationX, decorationY - sparkleSize);
      context.closePath();
      context.fillStyle = 'rgba(255, 231, 173, 0.9)';
      context.fill();
    }

    context.beginPath();
    context.arc(center, center, radius, 0, Math.PI * 2);
    context.lineWidth = 14;
    context.strokeStyle = '#e8c77d';
    context.stroke();

    for (let index = 0; index < 36; index += 1) {
      const angle = (index * Math.PI) / 18;
      context.beginPath();
      context.arc(
        center + Math.cos(angle) * radius,
        center + Math.sin(angle) * radius,
        5,
        0,
        Math.PI * 2
      );
      context.fillStyle = index % 2 ? '#f2c879' : '#e8a96a';
      context.fill();
    }
  }, []);

  const handleSpin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;

    setError('');
    setNumber(null);
    setRepeat(false);

    const id = identity.trim();
    if (!id) {
      setError('Please enter your name or employee ID.');
      return;
    }
    if (id.length > 60) {
      setError('Please enter a name or ID with no more than 60 characters.');
      return;
    }

    setBusy(true);
    try {
      const response = await fetch('/api/diwali-prize/spin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const data: unknown = await response.json();

      if (!response.ok) {
        const message =
          data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
            ? data.error
            : 'Something went wrong. Please try again.';
        throw new Error(message);
      }

      if (!isSpinResult(data)) {
        throw new Error('The server returned an invalid result. Please try again.');
      }

      setGift(data.gift);
      setRepeat(data.repeat);
      if (data.repeat) {
        setNumber(data.number);
        return;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        rotationRef.current += 360 * 6 + Math.floor(Math.random() * 360);
        canvas.style.transform = `rotate(${rotationRef.current}deg)`;
      }

      const interval = window.setInterval(() => {
        setNumber(1 + Math.floor(Math.random() * 62));
      }, 70);

      await new Promise((resolve) => window.setTimeout(resolve, 5200));
      window.clearInterval(interval);
      setNumber(data.number);
    } catch (spinError) {
      setError(
        spinError instanceof Error
          ? spinError.message
          : 'Network error. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  const hasResult = number !== null && !busy;

  useEffect(() => {
    if (hasResult) {
      prizeRef.current?.focus({ preventScroll: true });
    }
  }, [hasResult]);

  return (
    <section className={styles.wheel} aria-labelledby="diwali-wheel-title">
      <div className={styles.fireworks} aria-hidden="true">
        <svg className={`${styles.firework} ${styles.fireworkOne}`} viewBox="0 0 100 100">
          <g className={styles.goldBurst}>
            <path d="M50 8v22M50 70v22M8 50h22M70 50h22M20 20l16 16M64 64l16 16M80 20 64 36M36 64 20 80" />
            <circle cx="50" cy="50" r="4" />
          </g>
          <g className={styles.blueBurst}>
            <path d="m50 0 2 13m0 74 2 13M0 50l13 2m74 0 13 2M14 14l10 10m52 52 10 10M86 14 76 24M24 76 14 86" />
          </g>
        </svg>
        <svg className={`${styles.firework} ${styles.fireworkTwo}`} viewBox="0 0 100 100">
          <g className={styles.blueBurst}>
            <path d="M50 5v24M50 71v24M5 50h24M71 50h24M18 18l17 17M65 65l17 17M82 18 65 35M35 65 18 82" />
            <circle cx="50" cy="50" r="3" />
          </g>
          <g className={styles.goldBurst}>
            <path d="m50 0 2 13m0 74 2 13M0 50l13 2m74 0 13 2M14 14l10 10m52 52 10 10M86 14 76 24M24 76 14 86" />
          </g>
        </svg>
        <svg className={`${styles.firework} ${styles.fireworkThree}`} viewBox="0 0 100 100">
          <g className={styles.goldBurst}>
            <path d="M50 10v20M50 70v20M10 50h20M70 50h20M22 22l14 14M64 64l14 14M78 22 64 36M36 64 22 78" />
          </g>
        </svg>
      </div>
      <div className={styles.brand}>Talentiser</div>
      <div className={styles.festivalTag}>🎇 &nbsp; DIWALI SPECIAL &nbsp; 🎆</div>
      <h1 id="diwali-wheel-title" className={styles.title}>
        Diwali Wheel of Fortune
      </h1>
      <p className={styles.subtitle}>Spin to reveal your lucky number and your gift ✨</p>

      <div className={styles.stage}>
        <div className={styles.pointer} aria-hidden="true" />
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          width={660}
          height={660}
          role="img"
          aria-label="Colorful Diwali prize wheel"
        />
        <div className={styles.hub} aria-live="polite">
          {number ?? '?'}
        </div>
      </div>

      <form className={styles.form} onSubmit={handleSpin}>
        <label className={styles.visuallyHidden} htmlFor="diwali-identity">
          Name or employee ID
        </label>
        <input
          id="diwali-identity"
          className={styles.input}
          type="text"
          maxLength={60}
          autoComplete="off"
          placeholder="Enter your name or employee ID"
          value={identity}
          onChange={(event) => setIdentity(event.target.value)}
          disabled={busy}
          aria-describedby="diwali-error"
        />
        <button className={styles.button} type="submit" disabled={busy}>
          {busy ? 'SPINNING…' : 'SPIN'}
        </button>
      </form>

      <p id="diwali-error" className={styles.error} role="alert">
        {error}
      </p>

      <div
        className={`${styles.result} ${hasResult ? styles.resultVisible : ''}`}
        aria-live="polite"
      >
        {hasResult && (
          <>
            <div className={styles.resultLabel}>{gift ? 'Your prize' : 'Your result'}</div>
            <div ref={prizeRef} className={styles.gift} tabIndex={-1}>
              {gift || 'Better luck next time! Your Diwali luck is still loading.'}
            </div>
            <div className={styles.resultNumberLabel}>Your lucky number</div>
            <div className={styles.resultNumber}>{number}</div>
            <p className={styles.note}>
              {repeat
                ? 'You have already spun. This is your result.'
                : 'Happy Diwali from Talentiser!'}
            </p>
          </>
        )}
      </div>

      <div className={styles.instructions}>
        <strong>How to Play: Spin. Reveal. Celebrate!</strong>
        <ol>
          <li>
            <strong>Enter your name</strong> – Make sure it&apos;s your name, not your
            colleague&apos;s!
          </li>
          <li>
            <strong>Hit SPIN and let the magic happen!</strong> – Watch the wheel whirl,
            build the suspense and see where your luck lands.
          </li>
          <li>
            <strong>Unwrap your surprise!</strong> – Your Diwali gift will be revealed as
            soon as the wheel stops.
          </li>
          <li>
            <strong>Screenshot your big reveal</strong> – Capture the moment. Lucky or not,
            we want to see it!
          </li>
          <li>
            <strong>Show it off!</strong> – Share your result on the Talentiser Engage Hub
            WhatsApp group.
          </li>
        </ol>
        <strong className={styles.groundRulesHeading}>A couple of ground rules!</strong>
        <ul className={styles.groundRules}>
          <li>
            One person. One spin. One result. You get just one shot at the Dhamaka!
          </li>
          <li>
            Already spun? No need to try again. Simply re-enter your name and your original
            result will appear.
          </li>
        </ul>
        <p className={styles.callToAction}>
          Ready to test your Diwali luck? Let the Dhamaka begin! 🪔🎆
        </p>
      </div>
    </section>
  );
}
