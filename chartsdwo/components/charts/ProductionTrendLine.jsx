'use client';

import {
  ResponsiveContainer,
  LineChart,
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

export default function ProductionTrendLine({ data = [] }) {
  const chartData = (data || []).map((d) => ({
    weekNum: toNumber(d.weekNum),
    totalOrderQty: toNumber(d.totalOrderQty),
    totalScrapQty: toNumber(d.totalScrapQty),
    failureRate: toNumber(d.failureRate),
  }));

  if (!chartData.length) {
    return <p className="text-xs text-slate-500">Tidak ada data production trend.</p>;
  }

  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="weekNum" tick={{ fontSize: 11 }} />
          <YAxis
            yAxisId="left"
            tick={{ fontSize: 11 }}
            tickFormatter={(v) => Number(v).toLocaleString('id-ID')}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            domain={[0, 'auto']}
            tick={{ fontSize: 11 }}
            tickFormatter={(v) => `${v}%`}
          />
          <Tooltip
            formatter={(val, name) => {
              if (name === 'Failure Rate %') return [`${val}%`, name];
              return [Number(val).toLocaleString('id-ID'), name];
            }}
            labelFormatter={(label) => `Week: ${label}`}
          />
          <Legend />
          <Line yAxisId="left" type="monotone" dataKey="totalOrderQty" name="Order Qty" strokeWidth={2} dot={false} />
          <Line yAxisId="left" type="monotone" dataKey="totalScrapQty" name="Scrap Qty" strokeWidth={2} dot={false} />
          <Line yAxisId="right" type="monotone" dataKey="failureRate" name="Failure Rate %" strokeWidth={2} dot={{ r: 2 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
