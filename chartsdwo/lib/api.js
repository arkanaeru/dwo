// lib/api.js
const API_BASE = process.env.NEXT_PUBLIC_API_BASE;

export async function fetchApi(path) {
  const res = await fetch(`${API_BASE}${path}`, {
    // biar selalu ambil data terbaru
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`Fetch error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}
