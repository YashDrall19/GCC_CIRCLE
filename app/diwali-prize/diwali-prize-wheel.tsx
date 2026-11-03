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
    const colors = ['#1a6cff', '#173b82', '#38bdf8', '#214f9b', '#316ed1', '#12305f'];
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
      context.strokeStyle = '#070b14';
      context.lineWidth = 3;
      context.stroke();

      const middle = (start + end) / 2;
      const decorationX = center + Math.cos(middle) * radius * 0.72;
      const decorationY = center + Math.sin(middle) * radius * 0.72;

      context.beginPath();
      context.arc(decorationX, decorationY, 13, 0, Math.PI * 2);
      context.fillStyle = 'rgba(210, 166, 121, 0.9)';
      context.fill();

      context.beginPath();
      context.arc(decorationX, decorationY - 3, 5, 0, Math.PI * 2);
      context.fillStyle = '#38bdf8';
      context.fill();
    }

    context.beginPath();
    context.arc(center, center, radius, 0, Math.PI * 2);
    context.lineWidth = 14;
    context.strokeStyle = '#d2a679';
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
      context.fillStyle = index % 2 ? '#d2a679' : '#38bdf8';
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
      <div className={styles.brand}>Talentiser</div>
      <h1 id="diwali-wheel-title" className={styles.title}>
        Diwali Wheel of Fortune
      </h1>
      <p className={styles.subtitle}>Spin to reveal your lucky number and your gift</p>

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
        <strong>How it works</strong>
        <ol>
          <li>Enter your name or employee ID.</li>
          <li>Tap SPIN and watch the wheel.</li>
          <li>Your number and gift will be revealed. Take a screenshot of the result.</li>
          <li>Show your result to the organising team to collect your gift.</li>
        </ol>
        <p>Each person can spin once. Re-entering your name will show the same result.</p>
      </div>
    </section>
  );
}
