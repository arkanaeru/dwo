// lib/api.js
const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export async function fetchApi(path, options = {}) {
  // pastikan path selalu diawali dengan /api/...
  const url = `${BASE_URL}${path}`;

  const res = await fetch(url, {
    cache: 'no-store', // biar SSR selalu terbaru
    ...options,
  });

  if (!res.ok) {
    console.error('fetchApi error:', res.status, res.statusText, url);
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }

  return res.json();
}
