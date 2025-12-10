// components/charts/ProductMarginBarChart.jsx
'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

export default function ProductMarginBarChart({ data }) {
  const chartData = data.map((d) => ({
    product: d.ProductName,
    margin: Number(d.margin),
  }));

  return (
    <div className="bg-white shadow-sm rounded-xl p-4 border border-slate-100 h-80">
      <h3 className="text-sm font-semibold text-slate-800 mb-3">
        Top Product by Margin
      </h3>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="product"
            tick={false}
            height={40}
          />
          <YAxis />
          <Tooltip />
          <Bar dataKey="margin" />
        </BarChart>
      </ResponsiveContainer>
      <p className="mt-2 text-xs text-slate-500">
        *Label product disembunyikan di axis untuk menghindari tabrakan, bisa
        dilihat di tooltip.
      </p>
    </div>
  );
}
