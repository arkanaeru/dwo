// components/charts/RevenueMarginLineChart.jsx
'use client';

import {
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

export default function RevenueMarginLineChart({ data }) {
  // pastikan angka dalam bentuk number
  const chartData = data.map((d) => ({
    monthName: d.monthName,
    revenue: Number(d.revenue),
    margin: Number(d.margin),
  }));

  return (
    <div className="bg-white shadow-sm rounded-xl p-4 border border-slate-100 h-80">
      <h3 className="text-sm font-semibold text-slate-800 mb-3">
        Revenue vs Margin per Bulan
      </h3>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="monthName" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey="revenue" stroke="#0f766e" />
          <Line type="monotone" dataKey="margin" stroke="#7c3aed" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
