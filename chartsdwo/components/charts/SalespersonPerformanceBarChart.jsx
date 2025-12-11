// components/charts/SalespersonPerformanceBarChart.jsx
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
    currency: 'IDR',
    maximumFractionDigits: 0,
  });
}

export default function SalespersonPerformanceBarChart({ data = [] }) {
  const preparedData = useMemo(
    () =>
      (data || []).map((d) => ({
        ...d,
        revenue: Number(d.revenue || 0),
        totalQty: Number(d.totalQty || 0),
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
            margin={{ top: 10, right: 20, bottom: 10, left: 5 }}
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
              dataKey="PersonName"
              type="category"
              width={90}
              tick={{ fontSize: 11 }}
            />
            <Tooltip
              formatter={(value, name) => {
                if (name === 'revenue') {
                  return [formatCurrency(value), 'Revenue'];
                }
                if (name === 'totalQty') {
                  return [`${value} unit`, 'Total Qty'];
                }
                return [value, name];
              }}
              labelFormatter={(label) => `Salesperson: ${label}`}
            />
            <Bar dataKey="revenue" name="Revenue" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {selected && (
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
          <div className="flex items-center justify-between mb-1">
            <div>
              <div className="font-semibold">{selected.PersonName}</div>
              <div className="text-[10px] text-slate-500">
                Territory: {selected.territoryName}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-1">
            <div>
              <p className="text-[10px] text-slate-500 uppercase">
                Revenue total
              </p>
              <p className="font-medium">
                {formatCurrency(selected.revenue)}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500 uppercase">
                Total unit terjual
              </p>
              <p className="font-medium">
                {selected.totalQty?.toLocaleString('id-ID') || 0} unit
              </p>
            </div>
          </div>
          <p className="mt-1 text-[10px] text-slate-400">
            Klik salesperson lain di chart untuk mengganti fokus.
          </p>
        </div>
      )}
    </div>
  );
}
