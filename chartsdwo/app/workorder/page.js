'use client';

import { useEffect, useState } from 'react';
import { fetchApi } from '@/lib/api';

// Import Chart Components
import ScrapReasonChart from '@/components/charts/ScrapReasonChart';
import ScrapCostTrendChart from '@/components/charts/ScrapCostTrendChart';
import ProductionDualChart from '@/components/charts/ProductionDualChart';
import ProductVolumeTable from '@/components/charts/ProductVolumeTable';

// --- HELPER FUNCTIONS ---
function formatCurrency(value) {
  if (value == null) return '-';
  return Number(value).toLocaleString('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
}
function formatNumber(value) {
  if (value == null) return '-';
  return Number(value).toLocaleString('id-ID');
}
function formatPercent(value) {
  if (value == null) return '-';
  return Number(value).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + '%';
}
function formatDecimal(value) {
  if (value == null) return '-';
  return Number(value).toLocaleString('id-ID', { maximumFractionDigits: 1 });
}
function formatDate(dateStr) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

// --- UI COMPONENTS ---
function KpiCard({ title, value, subtitle, colorClass }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
      <div>
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{title}</p>
        <p className={`mt-2 text-2xl font-semibold ${colorClass || 'text-slate-900'}`}>{value}</p>
        {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
      </div>
    </div>
  );
}

function SectionCard({ title, subtitle, badge, badgeClass, gradientClass, children, right }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden h-full">
      <div className={`h-1 w-full ${gradientClass || 'bg-slate-200'}`} />
      <div className="p-4 h-full flex flex-col">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
              {badge && (
                <span className={`text-[10px] px-2 py-0.5 rounded-full ${badgeClass || 'bg-slate-100 text-slate-700'}`}>
                  {badge}
                </span>
              )}
            </div>
            {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
          </div>
          {right}
        </div>
        <div className="flex-1 min-h-0">{children}</div>
      </div>
    </div>
  );
}

// --- MAIN PAGE ---
export default function WorkOrderPage() {
  const [years, setYears] = useState([]);
  const [year, setYear] = useState(2011);
  const [loading, setLoading] = useState(false);
  // const [error, setError] = useState(null);
  const [error, setError] = useState(null);
  // DATA STATES
  const [summary, setSummary] = useState(null);
  const [scrapReasons, setScrapReasons] = useState([]);
  const [costTrend, setCostTrend] = useState([]);
  const [productionTrend, setProductionTrend] = useState([]);
  const [productVolume, setProductVolume] = useState([]);

  // DRILL-DOWN STATES
  const [detailReason, setDetailReason] = useState(null);       // Data List WO untuk Reason
  const [selectedReasonName, setSelectedReasonName] = useState(''); 

  const [detailCost, setDetailCost] = useState(null);           // Data Produk rugi untuk Bulan
  const [selectedMonthName, setSelectedMonthName] = useState('');

  const [detailWeek, setDetailWeek] = useState(null);           // Data Produk produksi untuk Minggu
  const [selectedWeekNum, setSelectedWeekNum] = useState('');

  const [detailProductWO, setDetailProductWO] = useState(null); // Data List WO untuk Produk
  const [selectedProduct, setSelectedProduct] = useState(null);

  // 1. INIT LOAD
  useEffect(() => {
    fetchApi('/api/workorder/years').then(res => {
      if (Array.isArray(res)) setYears(res.map(i => i.year));
    });
  }, []);

  // 2. LOAD DATA UTAMA (Saat ganti tahun)
  useEffect(() => {
    const loadAll = async () => {
      setLoading(true);
      setError(null);
      // Reset details
      setDetailReason(null); setDetailCost(null); setDetailWeek(null); setDetailProductWO(null);
      setSelectedProduct(null);

      try {
        const [sumRes, reasonRes, costRes, prodRes, volRes] = await Promise.all([
          fetchApi(`/api/workorder/summary?year=${year}`),
          fetchApi(`/api/workorder/scrap-reasons?year=${year}&limit=8`),
          fetchApi(`/api/workorder/scrap-cost-trend?year=${year}`),
          fetchApi(`/api/workorder/production-trend?year=${year}`),
          fetchApi(`/api/workorder/product-volume?year=${year}&limit=20`)
        ]);

        setSummary(sumRes);

        // --- PERBAIKAN DISINI: Konversi String ke Number ---
        
        // 1. Scrap Reason
        const fixedReasons = (reasonRes || []).map(d => ({
          ...d,
          totalScrapQty: Number(d.totalScrapQty) // Paksa jadi angka
        }));
        setScrapReasons(fixedReasons);

        // 2. Cost Trend
        const fixedCost = (costRes || []).map(d => ({
          ...d,
          totalCost: Number(d.totalCost)
        }));
        setCostTrend(fixedCost);

        // 3. Production Trend
        const fixedProduction = (prodRes || []).map(d => ({
          ...d,
          totalOrderQty: Number(d.totalOrderQty),
          failureRate: Number(d.failureRate)
        }));
        setProductionTrend(fixedProduction);

        // 4. Product Volume
        const fixedVolume = (volRes || []).map(d => ({
          ...d,
          totalOrderQty: Number(d.totalOrderQty)
        }));
        setProductVolume(fixedVolume);

      } catch (err) {
        console.error(err);
        setError("Gagal memuat data chart.");
      } finally {
        setLoading(false);
      }
    };
    loadAll();
  }, [year]);

  // --- HANDLERS DRILL-DOWN ---

  const handleReasonClick = async (data) => {
    setSelectedReasonName(data.reasonName);
    const res = await fetchApi(`/api/workorder/scrap-reasons/detail?year=${year}&reasonKey=${data.ScrapReasonKey}`);
    setDetailReason(res);
  };

  const handleCostClick = async (data) => {
    setSelectedMonthName(data.monthName);
    const res = await fetchApi(`/api/workorder/scrap-cost-trend/detail?year=${year}&month=${data.monthNum}`);
    setDetailCost(res);
  };

  const handleTrendClick = async (data) => {
    setSelectedWeekNum(data.weekNum);
    const res = await fetchApi(`/api/workorder/production-trend/detail?year=${year}&week=${data.weekNum}`);
    setDetailWeek(res);
  };

  const handleProductClick = async (data) => {
    setSelectedProduct(data);
    const res = await fetchApi(`/api/workorder/product-volume/detail?year=${year}&productKey=${data.ProductKey}`);
    setDetailProductWO(res);
  };

  return (
    <div className="space-y-6 pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold mb-1 text-slate-900">Work Order Dashboard</h2>
          <p className="text-sm text-slate-500">Monitoring produksi, kegagalan, dan efisiensi pabrik.</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-600">Tahun:</label>
          <select 
            value={year} 
            onChange={(e) => setYear(Number(e.target.value))}
            className="text-sm border border-slate-300 rounded px-2 py-1 bg-white"
          >
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          {loading && <span className="text-[10px] text-slate-400 animate-pulse">Loading...</span>}
        </div>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard title="Throughput Selesai" value={formatNumber(summary?.totalCompleted)} subtitle="Total WO Selesai" colorClass="text-emerald-600" />
        <KpiCard title="Scrap Rate" value={formatPercent(summary?.scrapRate)} subtitle="Rasio Kegagalan" colorClass="text-rose-600" />
        <KpiCard title="Total Biaya Scrap" value={formatCurrency(summary?.totalScrapCost)} subtitle="Kerugian Finansial" colorClass="text-amber-600" />
        <KpiCard title="Avg Cycle Time" value={`${formatDecimal(summary?.avgCycleTime)} Hari`} subtitle="Durasi Rata-rata" colorClass="text-indigo-600" />
      </div>

      {/* ROW 1: SCRAP ANALYSIS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[500px]">
        <SectionCard 
          title="Penyebab Utama Kegagalan" 
          subtitle="Top alasan scrap. Klik bar untuk lihat daftar WO."
          badge="Drill-down" badgeClass="bg-rose-50 text-rose-600"
          gradientClass="bg-gradient-to-r from-rose-500 to-pink-500"
        >
          <ScrapReasonChart data={scrapReasons} onSelect={handleReasonClick} />
        </SectionCard>

        {/* <div className="text-xs text-red-500 bg-gray-100 p-2 overflow-auto max-h-20">
    DEBUG DATA: {JSON.stringify(scrapReasons, null, 2)}
  </div> */}

        {/* DETAIL PANEL FOR REASON */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 overflow-hidden flex flex-col">
          <div className="mb-2 pb-2 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-800">
              {detailReason ? `Work Order Gagal: ${selectedReasonName}` : 'Detail Scrap'}
            </h3>
            <p className="text-xs text-slate-500">
              {detailReason ? 'Daftar WO dengan jumlah scrap tertinggi.' : 'Klik chart di sebelah kiri untuk melihat detail.'}
            </p>
          </div>
          <div className="flex-1 overflow-auto">
            {!detailReason ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400 italic">Menunggu interaksi...</div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="text-slate-500 bg-slate-50 sticky top-0">
                  <tr>
                    <th className="p-2">WO ID</th>
                    <th className="p-2">Produk</th>
                    <th className="p-2 text-right">Scrap</th>
                    <th className="p-2 text-right">Tgl</th>
                  </tr>
                </thead>
                <tbody>
                  {detailReason.map((wo, idx) => (
                    <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50">
                      <td className="p-2 font-mono text-slate-600">{wo.WorkOrderID}</td>
                      <td className="p-2 truncate max-w-[120px]" title={wo.ProductName}>{wo.ProductName}</td>
                      <td className="p-2 text-right font-bold text-rose-600">{wo.ScrappedQty}</td>
                      <td className="p-2 text-right text-slate-400">{formatDate(wo.startDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* ROW 2: COST TREND & PRODUCTION */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[400px]">
         <SectionCard 
          title="Tren Biaya Kegagalan" 
          subtitle="Total kerugian per bulan. Klik area untuk lihat produk kontributor."
          badge="Drill-down" badgeClass="bg-amber-50 text-amber-600"
          gradientClass="bg-gradient-to-r from-amber-500 to-orange-500"
        >
          <ScrapCostTrendChart data={costTrend} onSelect={handleCostClick} />
        </SectionCard>

         <div className="bg-white border border-slate-200 rounded-2xl p-4 overflow-hidden flex flex-col">
          <div className="mb-2 pb-2 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-800">
              {detailCost ? `Top Rugi: ${selectedMonthName}` : 'Detail Biaya'}
            </h3>
            <p className="text-xs text-slate-500">Produk penyumbang scrap cost terbesar bulan ini.</p>
          </div>
          <div className="flex-1 overflow-auto">
            {!detailCost ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400 italic">Klik chart biaya...</div>
            ) : (
              <ul className="space-y-3 mt-2">
                {detailCost.map((item, idx) => (
                  <li key={idx} className="flex justify-between items-center text-xs">
                    <span className="font-medium text-slate-700 truncate w-2/3" title={item.ProductName}>{item.ProductName}</span>
                    <span className="font-bold text-amber-600">{formatCurrency(item.costContribution)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* ROW 3: PRODUCTION TREND (FULL WIDTH) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[400px]">
        <div className="lg:col-span-2">
          <SectionCard 
            title="Tren Produksi vs Kegagalan (Mingguan)" 
            subtitle="Volume (Bar) vs Failure Rate (Line). Klik bar untuk detail."
            badge="Dual Axis" badgeClass="bg-indigo-50 text-indigo-600"
            gradientClass="bg-gradient-to-r from-indigo-500 to-blue-500"
          >
            <ProductionDualChart data={productionTrend} onSelect={handleTrendClick} />
          </SectionCard>
        </div>
        
        {/* Detail Mingguan */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 overflow-hidden flex flex-col">
          <div className="mb-2 pb-2 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-800">
              {detailWeek ? `Kinerja Week ${selectedWeekNum}` : 'Detail Produksi'}
            </h3>
            <p className="text-xs text-slate-500">Performa produk di minggu terpilih.</p>
          </div>
          <div className="flex-1 overflow-auto">
            {!detailWeek ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400 italic">Klik grafik mingguan...</div>
            ) : (
              <table className="w-full text-xs">
                <thead><tr className="text-slate-400 text-left"><th className="pb-2">Produk</th><th className="pb-2 text-right">Vol</th><th className="pb-2 text-right">Fail%</th></tr></thead>
                <tbody>
                  {detailWeek.map((d, i) => (
                    <tr key={i} className="border-b border-slate-50">
                      <td className="py-2 pr-2 truncate max-w-[100px]" title={d.ProductName}>{d.ProductName}</td>
                      <td className="py-2 text-right font-medium">{formatNumber(d.productionVolume)}</td>
                      <td className={`py-2 text-right font-bold ${d.failureRate > 2 ? 'text-rose-500' : 'text-emerald-500'}`}>
                        {formatDecimal(d.failureRate)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* ROW 4: PRODUCT LIST & DETAIL */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[500px]">
        <SectionCard 
          title="Volume Produksi per Produk" 
          subtitle="Top 20 Produk. Klik item untuk melihat riwayat WO."
          badge="Interactive" badgeClass="bg-slate-100 text-slate-600"
        >
          <ProductVolumeTable 
            data={productVolume} 
            onSelect={handleProductClick} 
            selectedId={selectedProduct?.ProductKey} 
          />
        </SectionCard>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 overflow-hidden flex flex-col">
          <div className="mb-2 pb-2 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-800">
              {selectedProduct ? `Riwayat WO: ${selectedProduct.ProductName}` : 'Riwayat WO Produk'}
            </h3>
            <p className="text-xs text-slate-500">Detail status pengerjaan produk terpilih.</p>
          </div>
          <div className="flex-1 overflow-auto">
            {!detailProductWO ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400 italic">Pilih produk di tabel kiri...</div>
            ) : (
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 sticky top-0">
                  <tr>
                    <th className="p-2">WO ID</th>
                    <th className="p-2 text-right">Qty</th>
                    <th className="p-2 text-right">Scrap</th>
                    <th className="p-2 text-right">Start</th>
                    <th className="p-2 text-right">End</th>
                  </tr>
                </thead>
                <tbody>
                  {detailProductWO.map((wo, i) => (
                    <tr key={i} className="border-b border-slate-50 hover:bg-slate-50">
                      <td className="p-2 font-mono">{wo.WorkOrderID}</td>
                      <td className="p-2 text-right">{wo.OrderQty}</td>
                      <td className={`p-2 text-right ${wo.ScrappedQty > 0 ? 'text-rose-600 font-bold' : 'text-slate-300'}`}>{wo.ScrappedQty}</td>
                      <td className="p-2 text-right text-slate-500">{formatDate(wo.startDate)}</td>
                      <td className="p-2 text-right text-slate-500">{wo.endDate ? formatDate(wo.endDate) : 'In Progress'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}