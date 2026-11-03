'use client';

import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';

interface DiwaliPrizeClaim {
  name: string;
  number: number;
  prize: string;
}

export default function AdminDiwaliPrizesPage() {
  const [claims, setClaims] = useState<DiwaliPrizeClaim[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadClaims = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/admin/diwali-prizes');
      const result = await response.json();

      if (!response.ok || !result.success || !Array.isArray(result.data)) {
        throw new Error(result.error || 'Could not load Diwali prize claims.');
      }

      setClaims(result.data);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Could not load Diwali prize claims.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadClaims();
  }, [loadClaims]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="mb-1 text-2xl font-bold">Diwali Prize Claims</h1>
          <p className="text-sm text-white/50">
            Read-only list of participants, assigned numbers, and prizes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadClaims()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-2.5 text-sm text-white/80 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0a0e1a]/60 backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs uppercase tracking-wide text-white/50">
                <th scope="col" className="px-4 py-3 font-medium">
                  Name
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Number
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Prize
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={3} className="px-4 py-12 text-center text-white/40">
                    Loading prize claims…
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={3} className="px-4 py-12 text-center text-red-400">
                    {error}
                  </td>
                </tr>
              ) : claims.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-12 text-center text-white/40">
                    No prize claims yet.
                  </td>
                </tr>
              ) : (
                claims.map((claim) => (
                  <tr
                    key={`${claim.name}-${claim.number}`}
                    className="border-b border-white/5 last:border-0"
                  >
                    <td className="px-4 py-3 font-medium text-white/90">{claim.name}</td>
                    <td className="px-4 py-3 font-mono text-[#D2A679]">{claim.number}</td>
                    <td className="px-4 py-3 text-white/75">{claim.prize}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {!loading && !error && (
        <p className="text-right text-xs text-white/40">
          {claims.length} {claims.length === 1 ? 'claim' : 'claims'}
        </p>
      )}
    </div>
  );
}
