'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ChevronDown, Gift, MapPin, Phone, Snowflake } from 'lucide-react';
import SnowGlobe from './snow-globe';
import styles from './page.module.css';

type Person = { id: number; name: string };
type Match = { name: string; address: string; phones: string[] };

async function request(id?: number) {
  const response = await fetch('/api/secret-santa', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(id === undefined ? { action: 'list' } : { action: 'draw', id }),
  });
  const data = await response.json();
  if (!response.ok) throw Error(data.error);
  return data;
}

function WinterSky() {
  return <div className={styles.sky} aria-hidden="true">
    {Array.from({ length: 64 }, (_, i) =>
      <i key={i} style={{
        left: (i * 37 % 100) + '%', animationDelay: -(i * 13 % 19) + 's',
        animationDuration: (9 + i % 10) + 's', width: 2 + i % 4, height: 2 + i % 4,
      }} />
    )}
    <svg viewBox="0 0 1440 420" preserveAspectRatio="none">
      <defs>
        <path id="pine" d="M0 0 L-20 56 -10 51 -33 95 -21 90 -45 136 -28 129 -56 179 -5 168 -5 195 5 195 5 168 56 179 28 129 45 136 21 90 33 95 10 51 20 56Z"/>
      </defs>
      {[0,1,2].map(layer => <g key={layer} fill={['#135453','#093e40','#032c31'][layer]}>
        {Array.from({length:44}, (_,i) => {
          const x = i * 35;
          const h = 95 + Math.abs(x - 720) * 0.26 + (i * 73 + layer * 41) % 110 - layer * 43;
          return <use key={i} href="#pine" transform={`translate(${x} ${420-h}) scale(${h/176})`}/>;
        })}
      </g>)}
    </svg>
  </div>;
}

export default function Exchange() {
  const [retry, setRetry] = useState(0);
  const [listError, setListError] = useState('');
  const [people, setPeople] = useState<Person[]>([]);
  const [id, setId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [match, setMatch] = useState<Match>();
  const recipient = useRef<HTMLHeadingElement>(null);
  const select = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    let active = true;
    setListError('');
    request().then(data => {
      if (!active) return;
      if (data.people?.length) setPeople(data.people);
      else setListError('The employee list is empty. Please contact your organiser.');
    }).catch(() => {
      if (active) setListError('Could not load the employee list. Please try again.');
    });
    return () => { active = false; };
  }, [retry]);

  useEffect(() => {
    if (!match) return;
    const heading = recipient.current;
    heading?.focus({ preventScroll: true });
    const result = heading?.parentElement;
    if (result && result.getBoundingClientRect().bottom > window.innerHeight) {
      result.scrollIntoView({block: 'nearest'});
    }
  }, [match]);

  async function draw(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!id || busy) return;
    setBusy(true);
    setError('');
    try {
      const [result] = await Promise.all([
        request(Number(id)),
        new Promise(resolve => setTimeout(resolve, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1750)),
      ]);
      setMatch(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setId('');
    setMatch(undefined);
    requestAnimationFrame(() => select.current?.focus());
  }

  return <main className={styles.scene}>
    <WinterSky />
    <div className={styles.layout}>
      <SnowGlobe busy={busy} revealed={!!match} />
      <section className={styles.card}>
        <div className={styles.brand}><Snowflake size={16}/> Talentiser <Snowflake size={16}/></div>
        <h1>Secret <em>Santa</em></h1>
        <div className={styles.trim} aria-hidden="true">✦</div>
        {match ? <div className={styles.result}>
          <p>You’re giving a gift to</p>
          <h2 ref={recipient} tabIndex={-1}>{match.name}</h2>
          {match.phones.map((phone,i) => <a key={i} href={'tel:'+phone}><Phone size={17}/>{phone}</a>)}
          <div><MapPin size={18}/>{match.address || 'Please contact your recipient for their delivery address.'}</div>
          <button onClick={reset}>Hide details</button>
        </div> : listError ? <div>
          <p role="alert">{listError}</p>
          <button onClick={() => setRetry(value => value + 1)}>Retry</button>
        </div> : <form onSubmit={draw}>
          <label htmlFor="employee">Choose your name</label>
          <div className={styles.select}>
            <select id="employee" ref={select} required value={id} disabled={busy || !people.length}
              onChange={event => { setId(event.target.value); setError(''); }}>
              <option value="" disabled>{people.length ? 'Select your name' : 'Loading names…'}</option>
              {people.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
            </select>
            <ChevronDown size={20}/>
          </div>
          <button type="submit" disabled={busy || !id}>
            <Gift size={20} aria-hidden="true"/>{busy ? 'Unwrapping…' : 'Submit'}
          </button>
          {error ? <p role="alert">{error}</p> : <p role="status">
            {busy ? 'Revealing your match…' : 'Your match is a secret. Keep it under wraps!'}
          </p>}
        </form>}
      </section>
    </div>
  </main>;
}
