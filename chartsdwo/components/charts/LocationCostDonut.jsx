'use client';

import { useState, useEffect } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { fetchApi } from '@/lib/api';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899']; // Warna Tailwind

function formatCurrency(value) {
  return 'USD ' + Number(value).toLocaleString('id-ID', { maximumFractionDigits: 0 });
}

export default function LocationCostDonut() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchApi('/api/workorderrouting/location-cost-share')
      .then(res => {
        // FIX: Konversi nilai string dari database menjadi Number
        const formattedData = (res || []).map(item => ({
          ...item,
          value: Number(item.value) // "15000.00" -> 15000
        }));
        setData(formattedData);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="h-80 flex items-center justify-center text-xs text-slate-400">Memuat chart...</div>;
  return (
    <div className="w-full h-80">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60} // Membuat efek Donut
            outerRadius={90}
            paddingAngle={5}
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip 
            formatter={(val) => formatCurrency(val)} 
            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
          />
          <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '12px' }}/>
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}