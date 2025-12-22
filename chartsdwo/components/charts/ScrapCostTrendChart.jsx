'use client';

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function ScrapCostTrendChart({ data, onSelect }) {
  if (!data || data.length === 0) return null;

  return (
    <div className="h-72 w-full">
        <div style={{ width: '100%', height: 300 }}></div>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
          onClick={(state) => {
            if (state && state.activePayload) {
              onSelect(state.activePayload[0].payload);
            }
          }}
        >
          <defs>
            <linearGradient id="colorCost" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.2}/>
              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="monthName" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
          <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `${val/1000}k`} />
          <Tooltip 
            formatter={(value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(value)}
            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
          />
          <Area 
            type="monotone" 
            dataKey="totalCost" 
            stroke="#f59e0b" 
            fillOpacity={1} 
            fill="url(#colorCost)" 
            strokeWidth={2}
            activeDot={{ r: 6, strokeWidth: 0 }}
            cursor="pointer"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}