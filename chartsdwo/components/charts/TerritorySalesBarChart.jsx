// components/charts/TerritorySalesBarChart.jsx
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

export default function TerritorySalesBarChart({ data = [] }) {
  // data: [{ territoryName, year, revenue }]
  const latestYear = useMemo(() => {
    const years = (data || []).map((d) => d.year);
    if (!years.length) return null;
    return Math.max(...years);
  }, [data]);

  const aggregated = useMemo(() => {
    if (!latestYear) return [];
    const filtered = (data || []).filter((d) => d.year === latestYear);
    const map = new Map();
    filtered.forEach((d) => {
      const key = d.territoryName;
      const current = map.get(key) || 0;
      map.set(key, current + Number(d.revenue || 0));
    });
    return Array.from(map.entries()).map(([territoryName, revenue]) => ({
      territoryName,
      revenue,
    }));
  }, [data, latestYear]);

  const [selected, setSelected] = useState(aggregated[0] || null);

  const handleClick = (entry) => {
    if (!entry) return;
    setSelected(entry);
  };

  const detailByYear = useMemo(() => {
    if (!selected) return [];
    return (data || [])
      .filter((d) => d.territoryName === selected.territoryName)
      .map((d) => ({
        year: d.year,
        revenue: Number(d.revenue || 0),
      }))
      .sort((a, b) => a.year - b.year);
  }, [data, selected]);

  return (
    <div className="w-full">
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={aggregated}
            layout="vertical"
            margin={{ top: 10, right: 20, bottom: 10, left: 80 }}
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
              dataKey="territoryName"
              type="category"
              width={80}
              tick={{ fontSize: 11 }}
            />
            <Tooltip
              formatter={(value) => [formatCurrency(value), 'Revenue']}
              labelFormatter={(label) => `Territory: ${label}`}
            />
            <Bar dataKey="revenue" name="Revenue" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {selected && (
        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
          <div className="flex items-center justify-between mb-1">
            <span className="font-semibold">{selected.territoryName}</span>
            {latestYear && (
              <span className="text-[10px] text-slate-400">
                Ditampilkan: tahun {latestYear}
              </span>
            )}
          </div>
          <p className="text-[10px] text-slate-500 mb-1">
            Revenue per tahun untuk territory ini:
          </p>
          <div className="flex flex-wrap gap-2">
            {detailByYear.map((d) => (
              <div
                key={d.year}
                className="rounded-md bg-white border border-slate-200 px-2 py-1"
              >
                <div className="text-[10px] text-slate-500">Tahun {d.year}</div>
                <div className="text-[11px] font-medium">
                  {formatCurrency(d.revenue)}
                </div>
              </div>
            ))}
            {!detailByYear.length && (
              <p className="text-[10px] text-slate-400">
                Tidak ada data detail per tahun.
              </p>
            )}
          </div>
          <p className="mt-1 text-[10px] text-slate-400">
            Klik territory lain di chart untuk mengganti fokus.
          </p>
        </div>
      )}
    </div>
  );
}
