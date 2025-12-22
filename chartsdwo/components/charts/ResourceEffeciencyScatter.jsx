'use client';

import { useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceLine
} from 'recharts';
import { fetchApi } from '@/lib/api';

function formatCurrency(value) {
  return Number(value).toLocaleString('id-ID', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
}

export default function ResourceEfficiencyScatter() {
  const [data, setData] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const res = await fetchApi('/api/workorderrouting/resource-efficiency');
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
        <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 10 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis 
            type="number" 
            dataKey="x_actualCost" 
            name="Actual Cost" 
            unit="" 
            tickFormatter={(val) => (val/1000).toFixed(0) + 'k'}
            label={{ value: 'Actual Cost', position: 'bottom', offset: 0, fontSize: 10 }}
            tick={{fontSize: 10}}
          />
          <YAxis 
            type="number" 
            dataKey="y_plannedCost" 
            name="Planned Cost" 
            unit="" 
            tickFormatter={(val) => (val/1000).toFixed(0) + 'k'}
            label={{ value: 'Planned Cost', angle: -90, position: 'left', offset: 0, fontSize: 10 }}
            tick={{fontSize: 10}}
          />
          <Tooltip 
            cursor={{ strokeDasharray: '3 3' }}
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const d = payload[0].payload;
                const diff = d.x_actualCost - d.y_plannedCost;
                return (
                  <div className="bg-white border border-slate-200 p-2 shadow-lg rounded text-xs z-10">
                    <p className="font-bold mb-1">WO: {d.WorkOrderID}</p>
                    <p>Act: {formatCurrency(d.x_actualCost)}</p>
                    <p>Plan: {formatCurrency(d.y_plannedCost)}</p>
                    <hr className="my-1"/>
                    <p>Resource: {Number(d.ActualResourceHrs).toFixed(1)} hrs</p>
                    <p className={diff > 0 ? 'text-rose-600' : 'text-emerald-600'}>
                      Var: {formatCurrency(diff)}
                    </p>
                  </div>
                );
              }
              return null;
            }}
          />
          {/* Garis Diagonal (Ideal jika Actual == Planned) */}
          {/* Note: ReferenceLine segment butuh koordinat pasti, kita pakai simple line jika domain diketahui, 
              atau biarkan user interpretasi manual. Scatterplot otomatis adjust domain. */}
          
          <Scatter name="Work Orders" data={data} fill="#8884d8">
            {data.map((entry, index) => {
               // Warna titik: Merah jika Actual > Planned (Boros), Hijau jika sebaliknya
               const isOverBudget = entry.x_actualCost > entry.y_plannedCost;
               return <Cell key={`cell-${index}`} fill={isOverBudget ? '#f43f5e' : '#10b981'} />;
            })}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}