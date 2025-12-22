'use client';

import { useState, useEffect } from 'react';
import { ResponsiveContainer, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Tooltip, Legend } from 'recharts';
import { fetchApi } from '@/lib/api';

export default function LocationRadarProfile() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

useEffect(() => {
    fetchApi('/api/workorderrouting/location-efficiency-profile')
      .then(res => {
        const formattedData = (res || []).map(item => ({
          ...item,
          A: Number(item.A),        // Konversi Avg Cost
          B: Number(item.B),        // Konversi Avg Hours
          fullMark: Number(item.fullMark) // Konversi Avg Variance
        }));
        setData(formattedData);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="h-80 flex items-center justify-center text-xs text-slate-400">Memuat chart...</div>;

  return (
    <div className="w-full h-80 relative">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="75%" data={data}>
          <PolarGrid />
          <PolarAngleAxis dataKey="subject" tick={{fontSize: 10, fill: '#64748b'}} />
          <PolarRadiusAxis angle={30} domain={[0, 'auto']} tick={false} axisLine={false} />
          
          <Radar name="Avg Cost" dataKey="A" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.5} />
          <Radar name="Avg Hours (x10)" dataKey="B" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.5} />
          <Radar name="Avg Variance" dataKey="fullMark" stroke="#ef4444" fill="#ef4444" fillOpacity={0.5} />
          
          <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '11px' }} />
          <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
        </RadarChart>
      </ResponsiveContainer>
      <div className="absolute bottom-0 right-0 text-[9px] text-slate-400 bg-white/80 p-1 rounded border border-slate-100">
        *Hours dikali 10 agar skala seimbang
      </div>
    </div>
  );
}