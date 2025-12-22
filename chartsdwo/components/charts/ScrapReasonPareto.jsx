'use client';

import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';

function toNumber(x) {
  const n = Number(x);
  return Number.isFinite(n) ? n : 0;
}

function shortLabel(s, max = 14) {
  const str = String(s ?? '');
  return str.length > max ? str.slice(0, max) + '…' : str;
}

export default function ScrapReasonPareto({ data = [] }) {
  const base = (Array.isArray(data) ? data : [])
    .map((d) => ({
      reasonName: d?.reasonName ?? 'Unknown',
      qty: toNumber(d?.totalScrapQty),
    }))
    .filter((d) => d.qty > 0)
    .sort((a, b) => b.qty - a.qty);

  const total = base.reduce((s, d) => s + toNumber(d.qty), 0);
  let run = 0;

  const chartData = base.map((d) => {
    const qty = toNumber(d.qty);
    // eslint-disable-next-line react-hooks/immutability
    run += qty;
    const cumPct = total > 0 ? (run / total) * 100 : 0;
    return { ...d, qty, cumPct: Math.round(cumPct * 10) / 10 };
  });

  if (!chartData.length || total <= 0) {
    return <p className="text-xs text-slate-500">Tidak ada data pareto.</p>;
  }

  return (
    <div className="w-full" style={{ height: 320, minHeight: 320 }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={chartData}
          margin={{ top: 10, right: 20, left: 0, bottom: 40 }}
        >
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="reasonName"
            interval={0}
            angle={-25}
            textAnchor="end"
            height={90}
            tick={{ fontSize: 11 }}
            tickFormatter={(v) => shortLabel(v, 14)}
          />
          <YAxis
            yAxisId="left"
            tick={{ fontSize: 11 }}
            tickFormatter={(v) => Number(v).toLocaleString('id-ID')}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            domain={[0, 100]}
            tick={{ fontSize: 11 }}
            tickFormatter={(v) => `${v}%`}
          />

          <Tooltip
            formatter={(val, _name, item) => {
              const key = item?.dataKey; // 'qty' / 'cumPct'
              if (key === 'cumPct') return [`${val}%`, 'Cumulative %'];
              return [Number(val).toLocaleString('id-ID'), 'Scrap Qty'];
            }}
            labelFormatter={(label) => `Reason: ${label}`}
          />
          <Legend />

          <Bar yAxisId="left" dataKey="qty" name="Scrap Qty" radius={[6, 6, 0, 0]} />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="cumPct"
            name="Cumulative %"
            dot={{ r: 2 }}
            strokeWidth={2}
          />
        </ComposedChart>
      </ResponsiveContainer>

      <p className="mt-2 text-[11px] text-slate-500">
        Tip: Lihat titik saat garis mendekati <span className="font-semibold">80%</span> — itu alasan paling dominan.
      </p>
    </div>
  );
}
