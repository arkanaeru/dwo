'use client';

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Tooltip,
  Legend,
  Cell,
} from 'recharts';

const COLORS = [
  '#6366f1', '#f97316', '#22c55e', '#ec4899', '#14b8a6',
  '#0ea5e9', '#a855f7', '#84cc16', '#facc15', '#ef4444',
];

function toNumber(x) {
  const n = Number(x);
  return Number.isFinite(n) ? n : 0;
}

export default function ScrapReasonDonut({ data = [] }) {
  const chartData = (data || []).map((d, i) => ({
    name: d.reasonName ?? 'Unknown',
    value: toNumber(d.totalScrapQty),
    color: COLORS[i % COLORS.length],
  }));

  const total = chartData.reduce((s, d) => s + d.value, 0);

  if (!chartData.length || total <= 0) {
    return <p className="text-xs text-slate-500">Tidak ada data donut.</p>;
  }

  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="name"
            innerRadius="55%"
            outerRadius="80%"
            paddingAngle={2}
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>

          <Tooltip
            formatter={(val, name) => [val?.toLocaleString('id-ID'), name]}
          />
          <Legend
            verticalAlign="bottom"
            height={36}
            formatter={(value) => (
              <span className="text-[11px] text-slate-600">{value}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>

      <p className="mt-2 text-[11px] text-slate-500">
        Total scrap (Top reasons): <span className="font-semibold">{total.toLocaleString('id-ID')}</span>
      </p>
    </div>
  );
}
