'use client';

import { useEffect, useState } from 'react';
import { fetchApi } from '@/lib/api';
import MondrianWor from '@/components/MondrianWor'; 

// --- IMPORT KOMPONEN CHART ---
// (Chart Variance dan Scatter sudah dihapus dari import)
import PerformanceTable from '@/components/charts/PerformanceTable';
import OperationDelayChart from '@/components/charts/OperationDelayChart';
import LocationCostDonut from '@/components/charts/LocationCostDonut';
import SequenceCostArea from '@/components/charts/SequenceCostArea';
import LocationRadarProfile from '@/components/charts/LocationRadarProfile';

// --- HELPER FORMATTERS ---
function formatCurrency(value) {
  if (value == null) return '-';
  return Number(value).toLocaleString('id-ID', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
}

function formatNumber(value) {
  if (value == null) return '-';
  return Number(value).toLocaleString('id-ID');
}

function formatDecimal(value) {
  if (value == null) return '-';
  return Number(value).toLocaleString('id-ID', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

// --- KOMPONEN KARTU KECIL (Internal) ---
function StatCard({ title, value, subtitle, indicatorColor, rightIcon, footer }) {
  let valueColorClass = 'text-slate-900';
  if (indicatorColor === 'red') valueColorClass = 'text-rose-600';
  if (indicatorColor === 'green') valueColorClass = 'text-emerald-600';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col justify-between h-full relative overflow-hidden hover:shadow-md transition-shadow">
      {indicatorColor && (
        <div className={`absolute top-0 left-0 w-full h-1 ${indicatorColor === 'red' ? 'bg-rose-500' : 'bg-emerald-500'}`} />
      )}
      <div>
        <div className="flex justify-between items-start mb-2">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{title}</p>
          {rightIcon && <span className="text-xl opacity-30 grayscale">{rightIcon}</span>}
        </div>
        <p className={`text-2xl font-bold ${valueColorClass}`}>{value}</p>
        {subtitle && <div className="mt-1 text-xs text-slate-500 font-medium">{subtitle}</div>}
      </div>
      {footer && <div className="mt-4">{footer}</div>}
    </div>
  );
}

// --- KOMPONEN CONTAINER CHART (Internal) ---
function SectionCard({ title, subtitle, children }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden flex flex-col h-full">
      <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50">
         <h3 className="text-sm font-bold text-slate-800">{title}</h3>
         {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
      </div>
      <div className="p-5 flex-1">
        {children}
      </div>
    </div>
  );
}

// --- MAIN PAGE ---
export default function WorkorderRoutingPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [availability, setAvailability] = useState(92.5); // Dummy

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const result = await fetchApi('/api/workorderrouting/top-cards');
        setData(result);
      } catch (err) {
        console.error('Failed to load workorder routing:', err);
        setError('Gagal memuat data dashboard.');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const totalCost = data?.totalCost || {};
  const actualCost = totalCost.actual || 0;
  const plannedCost = totalCost.planned || 0;
  const variance = totalCost.variance || 0;
  const costIndicator = totalCost.indicator || 'green';
  const avgResourceUsage = data?.avgResourceUsage || 0;
  const totalWorkorders = data?.totalWorkorders || 0;

  return (
    <div className="space-y-6 pb-20">
      
      {/* --- HEADER --- */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Workorder Routing Analytics</h2>
          <p className="text-sm text-slate-500 mt-1">
            Monitoring biaya produksi, efisiensi sumber daya, dan analisis keterlambatan operasional.
          </p>
        </div>
        <div className="text-right hidden md:block">
          <p className="text-xs text-slate-400">Data Source: AdventureWorks / Fact_Adv</p>
          <p className="text-xs font-semibold text-emerald-600">● System Operational</p>
        </div>
      </div>

      {error && <div className="p-4 bg-rose-50 text-rose-700 rounded-lg border border-rose-200 text-sm font-medium">{error}</div>}

      {/* --- SECTION 1: TOP CARDS (KPI) --- */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Varians Biaya"
          value={loading ? '...' : formatCurrency(variance)}
          indicatorColor={loading ? null : costIndicator}
          rightIcon="💰"
          subtitle={loading ? 'Memuat...' : (
            <span className="flex flex-col">
              <span>Aktual: {formatCurrency(actualCost)}</span>
              <span className="opacity-70 text-[10px]">Plan: {formatCurrency(plannedCost)}</span>
            </span>
          )}
        />
        <StatCard
          title="Rata-rata Resource Usage"
          value={loading ? '...' : formatDecimal(avgResourceUsage)}
          rightIcon="⏱️"
          subtitle="Jam (Hours) per Work Order"
          footer={!loading && <div className="w-full bg-slate-100 rounded-full h-1.5 mt-1"><div className="bg-blue-500 h-1.5 rounded-full w-2/3 shadow-sm"></div></div>}
        />
        <StatCard
          title="Avg. Availability"
          value={loading ? '...' : `${availability}%`}
          rightIcon="⚙️"
          subtitle="Ketersediaan Mesin"
          footer={!loading && <div className="w-full bg-slate-100 rounded-full h-1.5 mt-1"><div className="bg-emerald-500 h-1.5 rounded-full shadow-sm" style={{width: `${availability}%`}}></div></div>}
        />
        <StatCard
          title="Total Jumlah Pekerjaan"
          value={loading ? '...' : formatNumber(totalWorkorders)}
          rightIcon="📦"
          subtitle="Volume WO Diproses"
        />
      </section>
      
      <section className="space-y-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">OLAP Drill-Down (Mondrian JPivot)</h3>
          <p className="text-xs text-slate-500">
            Pivot table ini langsung dirender oleh Mondrian JPivot. Filter tahun dikirim sebagai parameter.
          </p>
        </div>
        <MondrianWor query="factwor" />
      </section>

      {/* --- SECTION 2: PROPORSI & PROFIL (Donut & Radar) --- */}
      {/* Naik ke atas menggantikan chart yang dihapus */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <SectionCard 
          title="Proporsi Biaya per Lokasi" 
          subtitle="Distribusi total biaya aktual berdasarkan lokasi kerja."
        >
          <LocationCostDonut />
        </SectionCard>

        <SectionCard 
          title="Profil Efisiensi (Benchmarking)" 
          subtitle="Perbandingan metrik Cost, Hours, dan Variance untuk Top 5 Lokasi."
        >
          <LocationRadarProfile />
        </SectionCard>
      </div>

      {/* --- SECTION 3: FLOW ANALYSIS (Area Chart) --- */}
      <div className="grid grid-cols-1">
        <SectionCard 
          title="Alur Biaya per Sequence (Flow)" 
          subtitle="Akumulasi biaya seiring berjalannya tahapan operasi (Sequence 1-14)."
        >
          <SequenceCostArea />
        </SectionCard>
      </div>

      {/* --- SECTION 4: DETAIL DATA (Table & Delay) --- */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2">
          <SectionCard 
            title="Tabel Kinerja Pekerjaan" 
            subtitle="Data tabular rinci dengan filter sequence."
          >
            <PerformanceTable />
          </SectionCard>
        </div>
        <div className="xl:col-span-1">
          <SectionCard 
            title="Analisis Keterlambatan (Delay)" 
            subtitle="Rata-rata selisih hari (Actual - Scheduled) per operasi."
          >
            <OperationDelayChart />
          </SectionCard>
        </div>
      </div>

    </div>
  );
}