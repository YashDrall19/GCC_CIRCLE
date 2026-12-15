'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { getSession } from '@/lib/auth';

type Assignment = { id: number; giver: string; recipient: string | null; revealed_at: string | null };

export default function SantaAssignments() {
  const [rows, setRows] = useState<Assignment[]>([]);
  const [search, setSearch] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'login' | 'error'>('loading');

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    fetch('/api/admin/secret-santa', {
      headers: { Authorization: 'Bearer ' + getSession().token },
      signal: controller.signal,
      cache: 'no-store',
    }).then(async response => {
      if (controller.signal.aborted) return;
      if (response.status === 401) return setStatus('login');
      if (!response.ok) throw Error();
      const { data } = await response.json();
      if (!controller.signal.aborted) {
        setRows(data);
        setStatus('ready');
      }
    }).catch(() => { if (!controller.signal.aborted) setStatus('error'); });
    return () => controller.abort();
  }, [refresh]);

  const query = search.trim().toLowerCase();
  const filtered = rows.filter(row => [row.giver, row.recipient].some(name => name?.toLowerCase().includes(query)));
  const revealed = rows.filter(row => row.revealed_at).length;

  return <section className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold">Secret Santa</h1>
        <p className="text-sm text-white/60 mt-1">Gift assignments and reveal status</p>
      </div>
      <button disabled={status === 'loading'} onClick={() => setRefresh(value => value + 1)}
        className="flex items-center gap-2 px-4 py-2 rounded-xl border border-white/20 hover:bg-white/10 text-sm">
        <RefreshCw size={16} className={status === 'loading' ? 'animate-spin' : ''}/> Refresh
      </button>
    </div>
    {status === 'login' && <p>Please <Link href="/admin/login" className="underline text-[#D2A679]">sign in again</Link> to see the assignments.</p>}
    {status === 'error' && <p role="alert">Could not load assignments. Try refreshing.</p>}
    {status === 'loading' && <p role="status">Loading assignments…</p>}
    {status === 'ready' && <>
      <div className="flex flex-wrap gap-4 items-center justify-between">
        <p className="text-[#D2A679]">{revealed} of {rows.length} revealed</p>
        <input type="search" className="w-full sm:w-80 px-4 py-3 rounded-xl bg-white/5 border border-white/15 text-sm"
          placeholder="Search giver or recipient" aria-label="Search giver or recipient" value={search} onChange={e=>setSearch(e.target.value)} />
      </div>
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full text-left text-sm">
          <thead className="text-white/70 bg-white/5">
            <tr>{['Giver', 'Recipient', 'Status', 'Revealed at'].map(label=><th key={label} scope="col" className="p-4">{label}</th>)}</tr>
          </thead>
          <tbody>
            {filtered.map(row=><tr key={row.id} className="border-t border-white/10 hover:bg-white/5">
              <th scope="row" className="p-4 font-medium">{row.giver}</th>
              <td className="p-4">{row.recipient ?? 'Awaiting draw'}</td>
              <td className={row.revealed_at ? 'p-4 text-emerald-300' : 'p-4 text-amber-200'}>{row.revealed_at ? 'Revealed' : 'Pending'}</td>
              <td className="p-4 whitespace-nowrap text-white/65">{row.revealed_at ?? '—'}</td>
            </tr>)}
            {!filtered.length && <tr><td className="p-6 text-center" colSpan={4}>{rows.length ? 'No matching names.' : 'No employees on the roster yet.'}</td></tr>}
          </tbody>
        </table>
      </div>
    </>}
  </section>;
}
