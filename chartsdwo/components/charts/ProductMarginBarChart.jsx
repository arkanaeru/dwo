// components/charts/ProductMarginBarChart.jsx
'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from 'recharts';

function formatCurrencyShort(value) {
  if (value == null) return '-';
  // bikin singkat: K, M, B
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) {
    return (value / 1_000_000_000).toFixed(1) + 'B';
  }
  if (abs >= 1_000_000) {
    return (value / 1_000_000).toFixed(1) + 'M';
  }
  if (abs >= 1_000) {
    return (value / 1_000).toFixed(1) + 'K';
  }
  return value.toString();
}

export default function ProductMarginBarChart({
  data = [],
  onSelect,
  selectedKey,
}) {
  // sort by margin desc, limit tetap di backend
  const prepared = (data || []).map((d) => ({
    ...d,
    marginPct:
      d.revenue && d.revenue !== 0
        ? (d.margin / d.revenue) * 100
        : 0,
  }));

  const handleBarClick = (entry) => {
    if (onSelect) {
      onSelect(entry);
    }
  };

  return (
    <ResponsiveContainer width="100%" height={360}>
      <BarChart
        layout="vertical"
        data={prepared}
        margin={{ top: 10, right: 20, bottom: 10, left: 5}}
      >
        <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
        <XAxis
          type="number"
          tickFormatter={formatCurrencyShort}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          type="category"
          dataKey="ProductName"
          width={120}
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 10 }}
        />
        <Tooltip
          formatter={(value, name, props) => {
            if (name === 'margin') {
              return [
                value.toLocaleString('id-ID', {
                  style: 'currency',
                  currency: 'IDR',
                  maximumFractionDigits: 0,
                }),
                'Margin',
              ];
            }
            if (name === 'revenue') {
              return [
                value.toLocaleString('id-ID', {
                  style: 'currency',
                  currency: 'IDR',
                  maximumFractionDigits: 0,
                }),
                'Revenue',
              ];
            }
            if (name === 'marginPct') {
              return [value.toFixed(1) + '%', 'Margin %'];
            }
            return [value, name];
          }}
          labelFormatter={(label) => `Produk: ${label}`}
        />
        <Bar
          dataKey="margin"
          name="Margin"
          onClick={(_, index) => handleBarClick(prepared[index])}
          radius={[0, 4, 4, 0]}
        >
          {prepared.map((entry) => (
            <Cell
              key={entry.ProductKey}
              fill={
                selectedKey && entry.ProductKey === selectedKey
                  ? '#0f766e' // teal (selected)
                  : '#cbd5f5' // soft slate (normal)
              }
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
