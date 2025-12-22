'use client';

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

function toNumber(x) {
  const n = Number(x);
  return Number.isFinite(n) ? n : 0;
}

export default function ScrapCostArea({ data = [] }) {
  const chartData = (data || []).map((d) => ({
    monthName: d.monthName ?? `M${d.monthNum}`,
    totalCost: toNumber(d.totalCost),
  }));

  if (!chartData.length) {
    return <p className="text-xs text-slate-500">Tidak ada data tren biaya scrap.</p>;
  }

  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="monthName" tick={{ fontSize: 11 }} />
          <YAxis
            tick={{ fontSize: 11 }}
            tickFormatter={(v) => Number(v).toLocaleString('id-ID')}
          />
          <Tooltip
            formatter={(val) => Number(val).toLocaleString('id-ID')}
            labelFormatter={(label) => `Bulan: ${label}`}
          />
          <Area type="monotone" dataKey="totalCost" strokeWidth={2} fillOpacity={0.25} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
