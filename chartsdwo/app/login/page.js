'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchApi } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [err, setErr] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setErr(null);

      // pastiin fetchApi include credentials (lihat catatan bawah)
      const res = await fetchApi('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ password }),
        headers: { 'Content-Type': 'application/json' },
      });

      if (res?.ok) router.push('/');
      else setErr('Password salah');
    } catch (e2) {
      setErr('Gagal login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <h1 className="text-lg font-semibold text-slate-900">Login</h1>
        <p className="text-xs text-slate-500 mt-1">Masukin password dulu ya.</p>

        <input
          className="mt-4 w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {err && <p className="mt-2 text-xs text-rose-600">{err}</p>}

        <button
          disabled={loading}
          className="mt-4 w-full rounded-lg bg-slate-900 text-white text-sm py-2 disabled:opacity-60"
        >
          {loading ? 'Logging in...' : 'Login'}
        </button>
      </form>
    </div>
  );
}
