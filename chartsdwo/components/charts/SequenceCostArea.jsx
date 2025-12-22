'use client';

import { useState, useEffect } from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { fetchApi } from '@/lib/api';

function formatCurrencyShort(value) {
  if (value >= 1_000_000) return (value / 1_000_000).toFixed(1) + 'jt';
  return value;
}

export default function SequenceCostArea() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);

 useEffect(() => {
    fetchApi('/api/workorderrouting/sequence-cost-flow')
      .then(res => {
        const formattedData = (res || []).map(item => ({
          ...item,
          Actual: Number(item.Actual),   // Konversi ke Number
          Planned: Number(item.Planned)  // Konversi ke Number
        }));
        setData(formattedData);
      })
      .finally(() => setLoading(false));
  }, []);
  if (loading) return <div className="h-80 flex items-center justify-center text-xs text-slate-400">Memuat chart...</div>;

  return (
    <div className="w-full h-80">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="colorActual" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
            </linearGradient>
            <linearGradient id="colorPlanned" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
              <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <XAxis dataKey="OperationSequence" label={{value: 'Sequence', position: 'bottom', offset: -5, fontSize:10}} tick={{fontSize:11}} />
          <YAxis tickFormatter={formatCurrencyShort} tick={{fontSize:11}} />
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <Tooltip 
             formatter={(val) => Number(val).toLocaleString('id-ID')}
             labelFormatter={(label) => `Sequence: ${label}`}
             contentStyle={{ borderRadius: '8px', fontSize: '12px' }}
          />
          <Legend verticalAlign="top" height={36} iconType="plainline" />
          <Area type="monotone" dataKey="Actual" stroke="#8b5cf6" fillOpacity={1} fill="url(#colorActual)" activeDot={{r: 6}} />
          <Area type="monotone" dataKey="Planned" stroke="#10b981" fillOpacity={1} fill="url(#colorPlanned)" activeDot={{r: 6}} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}