"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

export default function OverviewLineChart({ data }) {

  // FIX 1 — pastikan data selalu bentuk array
  const safeData = Array.isArray(data) ? data : [];

  // FIX 2 — mapping juga harus aman
  const chartData = safeData.map((d) => ({
    monthName: d.monthName || "",
    revenue: Number(d.revenue || 0),
    margin: Number(d.margin || 0),
  }));

  // FIX 3 — kalau data kosong, kasi fallback biar chart tetap jalan
  const finalData = chartData.length > 0 ? chartData : [
    { monthName: "Jan", revenue: 0, margin: 0 },
    { monthName: "Feb", revenue: 0, margin: 0 },
    { monthName: "Mar", revenue: 0, margin: 0 }
  ];

  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={finalData}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="monthName" tick={{ fontSize: 10 }} />
        <YAxis tick={{ fontSize: 10 }} />
        <Tooltip />

        <Area
          type="monotone"
          dataKey="revenue"
          stroke="#6366f1"
          fill="#6366f1"
          fillOpacity={0.25}
        />

        <Area
          type="monotone"
          dataKey="margin"
          stroke="#f97316"
          fill="#f97316"
          fillOpacity={0.2}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
