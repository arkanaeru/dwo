// components/charts/RevenueMarginLineChart.jsx
'use client';

import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

function formatCurrency(value) {
  if (value == null) return '-';
  return value.toLocaleString('id-ID', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
}

export default function RevenueMarginLineChart({ data = [] }) {
  const preparedData = useMemo(
    () =>
      (data || []).map((d) => ({
        ...d,
        revenue: Number(d.revenue || 0),
        margin: Number(d.margin || 0),
      })),
    [data]
  );

  const [selectedPoint, setSelectedPoint] = useState(
    preparedData[preparedData.length - 1] || null
  );

  const handleClick = (e) => {
    if (e && e.activePayload && e.activePayload.length > 0) {
      const point = e.activePayload[0].payload;
      setSelectedPoint(point);
    }
  };

  return (
    <div className="w-full">
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={preparedData} margin={{ top: 10, right: 20, bottom: 20, left: 0 }} onClick={handleClick}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="monthName"
              tick={{ fontSize: 11 }}
              tickMargin={10}
            />
            <YAxis
              tickFormatter={(v) =>
                v >= 1_000_000 ? `${(v / 1_000_000).toFixed(0)} jt` : v
              }
              tick={{ fontSize: 11 }}
            />
            <Tooltip
              formatter={(value, name) => {
                if (name === 'revenue' || name === 'margin') {
                  return [formatCurrency(value), name === 'revenue' ? 'Revenue' : 'Margin'];
                }
                return [value, name];
              }}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey="revenue"
              name="Revenue"
              strokeWidth={2}
              dot={{ r: 3 }}
              activeDot={{ r: 6 }}
            />
            <Line
              type="monotone"
              dataKey="margin"
              name="Margin"
              strokeWidth={2}
              dot={{ r: 3 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {selectedPoint && (
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
          <div className="flex items-center justify-between mb-1">
            <span className="font-semibold">
              {selectedPoint.monthName} {selectedPoint.year}
            </span>
            <span className="text-[10px] text-slate-400">
              Klik titik lain untuk ganti fokus
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <div>
              <p className="text-[10px] text-slate-500 uppercase">Revenue</p>
              <p className="font-medium">
                {formatCurrency(selectedPoint.revenue)}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500 uppercase">Margin</p>
              <p className="font-medium">
                {formatCurrency(selectedPoint.margin)}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500 uppercase">
                Margin %
              </p>
              <p className="font-medium">
                {selectedPoint.revenue
                  ? ((selectedPoint.margin / selectedPoint.revenue) * 100).toFixed(1) + '%'
                  : '-'}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500 uppercase">
                Order & Qty
              </p>
              <p className="font-medium">
                {selectedPoint.orderCount || 0} order •{' '}
                {selectedPoint.totalQty || 0} unit
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
