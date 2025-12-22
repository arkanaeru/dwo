'use client';

import { useState, useEffect } from 'react';
import { fetchApi } from '@/lib/api';

function formatCurrency(value) {
  if (value == null) return '-';
  return Number(value).toLocaleString('id-ID', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
}

export default function PerformanceTable() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [opSeq, setOpSeq] = useState(''); // Default empty = all

  // List opsi sequence umum (bisa di-fetch dari DB, tapi hardcode umum dulu untuk UI)
  const sequences = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        // Build URL param
        const param = opSeq ? `?opSeq=${opSeq}` : '';
        const res = await fetchApi(`/api/workorderrouting/performance-table${param}`);
        setData(res || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    // Debounce sedikit atau langsung load saat filter berubah
    const timeout = setTimeout(() => {
      loadData();
    }, 300);

    return () => clearTimeout(timeout);
  }, [opSeq]);

  return (
    <div className="w-full">
      {/* Filter Bar */}
      <div className="flex items-center gap-3 mb-4 bg-slate-50 p-3 rounded-lg border border-slate-100">
        <span className="text-xs font-semibold text-slate-600">Filter Operasi:</span>
        <select 
          value={opSeq} 
          onChange={(e) => setOpSeq(e.target.value)}
          className="text-sm border border-slate-300 rounded px-2 py-1 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
        >
          <option value="">Semua Tahapan</option>
          {sequences.map(s => (
            <option key={s} value={s}>Sequence {s}</option>
          ))}
        </select>
        {loading && <span className="text-xs text-slate-400 ml-2">Memuat data...</span>}
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto border border-slate-200 rounded-lg max-h-96">
        <table className="min-w-full text-xs text-left whitespace-nowrap">
          <thead className="bg-slate-100 text-slate-600 font-semibold sticky top-0 z-10">
            <tr>
              <th className="px-4 py-3">WO ID</th>
              <th className="px-4 py-3">Op Seq</th>
              <th className="px-4 py-3">Lokasi</th>
              <th className="px-4 py-3 text-right">Resource (Hrs)</th>
              <th className="px-4 py-3 text-right">Actual Cost</th>
              <th className="px-4 py-3 text-right">Planned Cost</th>
              <th className="px-4 py-3 text-right">Savings</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {data.length === 0 && !loading ? (
              <tr>
                <td colSpan="7" className="px-4 py-8 text-center text-slate-400">
                  Tidak ada data untuk filter ini.
                </td>
              </tr>
            ) : (
              data.map((row, idx) => (
                <tr key={idx} className="hover:bg-indigo-50/30 transition-colors">
                  <td className="px-4 py-2 font-medium text-slate-700">{row.WorkOrderID}</td>
                  <td className="px-4 py-2 text-slate-500">{row.OperationSequence}</td>
                  <td className="px-4 py-2 text-slate-600">{row.locationName}</td>
                  <td className="px-4 py-2 text-right text-slate-600">{Number(row.ActualResourceHrs).toFixed(2)}</td>
                  <td className="px-4 py-2 text-right">{formatCurrency(row.ActualCost)}</td>
                  <td className="px-4 py-2 text-right">{formatCurrency(row.PlannedCost)}</td>
                  <td className={`px-4 py-2 text-right font-semibold ${Number(row.costSavings) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {formatCurrency(row.costSavings)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}