'use client';

import { ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function ProductionDualChart({ data, onSelect }) {
  if (!data || data.length === 0) return null;

  return (
    <div className="h-72 w-full">
        <div style={{ width: '100%', height: 300 }}></div>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={data}
          margin={{ top: 20, right: 20, bottom: 20, left: 20 }}
          onClick={(state) => {
            if (state && state.activePayload) {
              onSelect(state.activePayload[0].payload);
            }
          }}
        >
          <CartesianGrid stroke="#f1f5f9" vertical={false} />
          <XAxis dataKey="weekNum" scale="band" stroke="#94a3b8" fontSize={10} tickFormatter={(val) => `W${val}`} />
          
          {/* Axis Kiri: Volume Produksi */}
          <YAxis yAxisId="left" orientation="left" stroke="#94a3b8" fontSize={10} tickLine={false} axisLine={false} />
          
          {/* Axis Kanan: Failure Rate % */}
          <YAxis yAxisId="right" orientation="right" stroke="#f43f5e" fontSize={10} tickLine={false} axisLine={false} tickFormatter={(val) => `${val}%`} />
          
          <Tooltip 
            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
            labelFormatter={(label) => `Week ${label}`}
          />
          <Legend wrapperStyle={{ paddingTop: '10px' }} />
          
          <Bar yAxisId="left" dataKey="totalOrderQty" name="Volume Produksi" barSize={10} fill="#6366f1" radius={[4, 4, 0, 0]} />
          <Line yAxisId="right" type="monotone" dataKey="failureRate" name="Rate Gagal (%)" stroke="#f43f5e" strokeWidth={2} dot={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}