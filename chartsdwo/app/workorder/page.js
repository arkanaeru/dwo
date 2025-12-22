'use client';

import { useMemo, useState } from 'react';
import { fetchApi } from '@/lib/api';

import MondrianWo from '@/components/MondrianWo';

import KpiCard from '@/components/charts/KpiCard';
import ScrapReasonDonut from '@/components/charts/ScrapReasonDonut';
import ScrapReasonPareto from '@/components/charts/ScrapReasonPareto';
import ScrapCostArea from '@/components/charts/ScrapCostArea';
import ProductionTrendLine from '@/components/charts/ProductionTrendLine';
import ProductVolumeTable from '@/components/charts/ProductVolumeTable';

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

export default function WorkOrderPage() {
  const years = useMemo(() => {
    const arr = [];
    for (let y = 2011; y <= 2015; y++) arr.push(y);
    return arr;
  }, []);

  const [year, setYear] = useState(2011);

  // data state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [summary, setSummary] = useState(null);
  const [scrapReasons, setScrapReasons] = useState([]);
  const [scrapCostTrend, setScrapCostTrend] = useState([]);
  const [productionTrend, setProductionTrend] = useState([]);
  const [productVolume, setProductVolume] = useState([]);

  async function load() {
    try {
      setLoading(true);
      setError(null);

      const [
        summaryRes,
        reasonsRes,
        costTrendRes,
        prodTrendRes,
        productVolRes,
      ] = await Promise.all([
        fetchApi(`/api/workorder/summary?year=${year}`),
        fetchApi(`/api/workorder/scrap-reasons?year=${year}&limit=10`),
        fetchApi(`/api/workorder/scrap-cost-trend?year=${year}`),
        fetchApi(`/api/workorder/production-trend?year=${year}`),
        fetchApi(`/api/workorder/product-volume?year=${year}&limit=20`),
      ]);

      setSummary(summaryRes);
      setScrapReasons(reasonsRes || []);
      setScrapCostTrend(costTrendRes || []);
      setProductionTrend(prodTrendRes || []);
      setProductVolume(productVolRes || []);
    } catch (e) {
      console.error(e);
      setError('Gagal memuat data Work Order.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 pb-20">
      {/* Header + filter */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-slate-900">Work Order Dashboard</h2>
          <p className="text-sm text-slate-500">
            Fokus: scrap (kegagalan produksi), biaya scrap, tren produksi, dan volume produk.
          </p>
          <p className="text-xs text-slate-400">
            Pilih tahun → klik Apply untuk ambil data (biar gak berat).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="year" className="text-xs font-medium text-slate-600">
            Tahun:
          </label>
          <select
            id="year"
            className="text-sm border border-slate-300 rounded-lg px-2 py-1 bg-white"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>

          <button
            onClick={load}
            className="text-sm px-3 py-1.5 rounded-lg bg-slate-900 text-white"
            disabled={loading}
          >
            {loading ? 'Loading...' : 'Apply'}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Mondrian (optional) */}
      <section className="space-y-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">
            OLAP Drill-Down (Mondrian JPivot)
          </h3>
          <p className="text-xs text-slate-500">
            Pivot table WorkOrder untuk drill-down. (Kalau belum siap, boleh skip dulu.)
          </p>
        </div>
        <MondrianWo year={year} />
      </section>

      {/* KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title="Total Completed"
          value={summary ? formatNumber(summary.totalCompleted) : '–'}
          subtitle="COUNT(WorkOrderID)"
        />
        <KpiCard
          title="Scrap Rate"
          value={summary ? `${summary.scrapRate}%` : '–'}
          subtitle="SUM(ScrappedQty) / SUM(OrderQty)"
        />
        <KpiCard
          title="Total Scrap Cost"
          value={summary ? formatCurrency(summary.totalScrapCost) : '–'}
          subtitle="SUM(ScrappedQty * StandardCost)"
        />
        <KpiCard
          title="Avg Cycle Time (days)"
          value={summary ? formatNumber(summary.avgCycleTime) : '–'}
          subtitle="AVG(DATEDIFF(end, start))"
        />
      </section>

      {/* Pareto + Donut Scrap Reason */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-800">Pareto Scrap Reason (Top 10)</h3>
          <p className="text-xs text-slate-500 mb-3">
            Lihat alasan scrap paling dominan + akumulasi % (rule 80/20).
          </p>
          <ScrapReasonPareto data={scrapReasons} />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-800">Distribusi Scrap Reason (Donut)</h3>
          <p className="text-xs text-slate-500 mb-3">
            Komposisi scrap berdasarkan alasan.
          </p>
          <ScrapReasonDonut data={scrapReasons} />
        </div>
      </section>

      {/* Trend charts */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-800">Tren Biaya Scrap per Bulan</h3>
          <p className="text-xs text-slate-500 mb-3">
            Endpoint: /workorder/scrap-cost-trend
          </p>
          <ScrapCostArea data={scrapCostTrend} />
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-800">Production vs Scrap (Weekly)</h3>
          <p className="text-xs text-slate-500 mb-3">
            Endpoint: /workorder/production-trend
          </p>
          <ProductionTrendLine data={productionTrend} />
        </div>
      </section>

      {/* Product volume */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-800">Top Produk berdasarkan Volume (Top 20)</h3>
        <p className="text-xs text-slate-500 mb-3">
          Endpoint: /workorder/product-volume
        </p>
        <ProductVolumeTable data={productVolume} />
      </section>
    </div>
  );
}
