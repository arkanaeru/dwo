// components/charts/LoyalCustomersBarChart.jsx
'use client';

import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

function formatCurrency(value) {
  if (value == null) return '-';
  return value.toLocaleString('id-ID', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
}

export default function LoyalCustomersBarChart({ data = [] }) {
  const preparedData = useMemo(
    () =>
      (data || []).map((d) => ({
        ...d,
        totalRevenue: Number(d.totalRevenue || 0),
        orderCount: Number(d.orderCount || 0),
      })),
    [data]
  );

  const [selected, setSelected] = useState(preparedData[0] || null);

  const handleClick = (entry) => {
    if (!entry) return;
    setSelected(entry);
  };

  return (
    <div className="w-full">
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={preparedData}
            layout="vertical"
            margin={{ top: 10, right: 20, bottom: 10, left: 100 }}
            onClick={(e) => {
              if (e && e.activePayload && e.activePayload.length > 0) {
                handleClick(e.activePayload[0].payload);
              }
            }}
          >
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              type="number"
              tickFormatter={(v) =>
                v >= 1_000_000 ? `${(v / 1_000_000).toFixed(0)} jt` : v
              }
              tick={{ fontSize: 11 }}
            />
            <YAxis
              dataKey="CustomerName"
              type="category"
              width={110}
              tick={{ fontSize: 11 }}
            />
            <Tooltip
              formatter={(value, name) => {
                if (name === 'totalRevenue') {
                  return [formatCurrency(value), 'Revenue'];
                }
                if (name === 'orderCount') {
                  return [`${value} order`, 'Order'];
                }
                return [value, name];
              }}
              labelFormatter={(label) => `Customer: ${label}`}
            />
            <Bar dataKey="totalRevenue" name="Revenue" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {selected && (
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
          <div className="font-semibold mb-1">{selected.CustomerName}</div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <p className="text-[10px] text-slate-500 uppercase">
                Total Revenue
              </p>
              <p className="font-medium">
                {formatCurrency(selected.totalRevenue)}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500 uppercase">
                Jumlah Order
              </p>
              <p className="font-medium">
                {selected.orderCount} order
              </p>
            </div>
          </div>
          <p className="mt-1 text-[10px] text-slate-400">
            Klik customer lain di chart untuk mengganti fokus.
          </p>
        </div>
      )}
    </div>
  );
}
