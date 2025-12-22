'use client';

import { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { fetchApi } from '@/lib/api';

export default function OperationDelayChart() {
  const [data, setData] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const res = await fetchApi('/api/workorderrouting/operation-delay');
        setData(res || []);
      } catch (err) {
        console.error(err);
      }
    };
    loadData();
  }, []);

  return (
    <div className="w-full h-80">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 20, right: 30, left: 0, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis 
            dataKey="OperationSequence" 
            label={{ value: 'Sequence', position: 'bottom', offset: -5, fontSize: 10 }}
            tick={{fontSize: 11}}
          />
          <YAxis 
            label={{ value: 'Avg Delay (Days)', angle: -90, position: 'insideLeft', fontSize: 10 }}
            tick={{fontSize: 11}}
          />
          <Tooltip 
             content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const d = payload[0].payload;
                return (
                  <div className="bg-white border border-slate-200 p-2 shadow-sm rounded text-xs">
                    <p className="font-semibold">Sequence {d.OperationSequence}</p>
                    <p>Avg Delay: <span className="font-bold text-amber-600">{Number(d.avgDelayDays).toFixed(2)} hari</span></p>
                    <p className="text-slate-400">Total WO: {d.totalWorkOrders}</p>
                  </div>
                );
              }
              return null;
            }}
          />
          <Bar dataKey="avgDelayDays" name="Rata-rata Delay (Hari)" radius={[4, 4, 0, 0]}>
             {data.map((entry, index) => (
                // Warna Amber semakin gelap jika delay makin lama
                <Cell key={`cell-${index}`} fill={`rgba(245, 158, 11, ${Math.min(0.4 + (entry.avgDelayDays/10), 1)})`} />
             ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}