// chartsdwo/lib/api.js
const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000';

export async function fetchApi(path, options = {}) {
  const url = path.startsWith('http') ? path : `${BASE_URL}${path}`;

  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    credentials: 'include', // ✅ ini wajib
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    console.error('fetchApi error:', res.status, res.statusText, url, text);
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }

  // some endpoints might return empty
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) return null;

  return res.json();
}
