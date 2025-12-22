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

// --- Helper Formatter ---
function formatCurrency(value) {
  if (value == null) return '-';
  return value.toLocaleString('id-ID', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
}

// --- MODAL COMPONENT (Internal) ---
function DrillDownModal({ locationName, onClose }) {
  const [loading, setLoading] = useState(true);
  const [details, setDetails] = useState([]);

  useEffect(() => {
    if (!locationName) return;
    const loadDetail = async () => {
      try {
        setLoading(true);
        const res = await fetchApi(`/api/workorderrouting/variance-by-location/detail?locationName=${encodeURIComponent(locationName)}`);
        setDetails(res || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadDetail();
  }, [locationName]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h3 className="text-lg font-semibold text-slate-800">Detail Varians: {locationName}</h3>
            <p className="text-xs text-slate-500">Top 10 Work Order dengan selisih biaya terbesar</p>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 font-bold text-xl px-2"
          >
            &times;
          </button>
        </div>

        {/* Content */}
        <div className="p-0 overflow-auto flex-1">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Memuat data detail...</div>
          ) : details.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">Tidak ada data detail.</div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 sticky top-0 z-10 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Work Order ID</th>
                  <th className="px-4 py-3">Product Key</th>
                  <th className="px-4 py-3 text-right">Actual</th>
                  <th className="px-4 py-3 text-right">Planned</th>
                  <th className="px-4 py-3 text-right">Variance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {details.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="px-4 py-2 font-medium text-slate-700">{row.WorkOrderID}</td>
                    <td className="px-4 py-2 text-slate-500">{row.ProductKey}</td>
                    <td className="px-4 py-2 text-right">{formatCurrency(row.ActualCost)}</td>
                    <td className="px-4 py-2 text-right">{formatCurrency(row.PlannedCost)}</td>
                    <td className={`px-4 py-2 text-right font-semibold ${row.variance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {formatCurrency(row.variance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        
        {/* Footer */}
        <div className="p-3 border-t border-slate-100 bg-slate-50 text-right">
          <button onClick={onClose} className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 shadow-sm">
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

// --- MAIN CHART COMPONENT ---
export default function VarianceLocationBarChart() {
  const [data, setData] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const res = await fetchApi('/api/workorderrouting/variance-by-location');
        // Transform angka string ke number jika perlu
        const formatted = (res || []).map(d => ({
          ...d,
          totalVariance: Number(d.totalVariance),
          actualCost: Number(d.actualCost),
          plannedCost: Number(d.plannedCost),
        }));
        setData(formatted);
      } catch (err) {
        console.error(err);
      }
    };
    loadData();
  }, []);

  const handleClick = (state) => {
    if (state && state.activePayload && state.activePayload.length > 0) {
      const payload = state.activePayload[0].payload;
      setSelectedLocation(payload.locationName);
    }
  };

  return (
    <>
      <div className="w-full h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            layout="vertical"
            data={data}
            margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
            onClick={handleClick}
            className="cursor-pointer"
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" tickFormatter={(val) => (val / 1000000).toFixed(0) + 'jt'} tick={{fontSize: 10}} />
            <YAxis type="category" dataKey="locationName" width={100} tick={{fontSize: 11}} />
            <Tooltip
              cursor={{fill: 'transparent'}}
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const d = payload[0].payload;
                  return (
                    <div className="bg-white border border-slate-200 p-2 shadow-lg rounded text-xs">
                      <p className="font-semibold mb-1">{d.locationName}</p>
                      <p>Variance: <span className={d.totalVariance > 0 ? 'text-rose-600' : 'text-emerald-600'}>{formatCurrency(d.totalVariance)}</span></p>
                      <p className="text-slate-400 mt-1 text-[10px]">Klik bar untuk detail Work Order</p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Bar dataKey="totalVariance" radius={[0, 4, 4, 0]}>
              {data.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={entry.totalVariance > 0 ? '#f43f5e' : '#10b981'} // Rose-500 or Emerald-500
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <p className="text-center text-[10px] text-slate-400 mt-2 italic">
          * Klik pada bar lokasi untuk melihat rincian Work Order
        </p>
      </div>

      {selectedLocation && (
        <DrillDownModal 
          locationName={selectedLocation} 
          onClose={() => setSelectedLocation(null)} 
        />
      )}
    </>
  );
}