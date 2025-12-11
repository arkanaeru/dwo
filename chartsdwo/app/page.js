// app/page.jsx
'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { fetchApi } from '@/lib/api';
import OverviewLineChart from '@/components/dashboard/OverviewLineChart';
import OverviewDonutChart from '@/components/dashboard/OverviewDonutChart';

function formatNumber(num) {
  const n = Number(num || 0);
  if (Number.isNaN(n)) return '-';
  if (n >= 1_000_000_000) return (n / 1_000_000_000).toFixed(1) + 'B';
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return n.toLocaleString('en-US');
}

function formatCurrency(num) {
  const n = Number(num || 0);
  if (Number.isNaN(n)) return '-';
  // ganti ke "Rp " kalau mau full IDR
  return '$' + formatNumber(n);
}

const PRODUCT_COLORS = [
  '#6366f1',
  '#f97316',
  '#22c55e',
  '#ec4899',
  '#14b8a6',
  '#0ea5e9',
  '#a855f7',
  '#84cc16',
  '#facc15',
  '#ef4444',
];

export default function HomePage() {
  // range tahun sama kayak yang dipakai di sales: 2011–2015 (bisa disesuaikan)
  const years = useMemo(() => {
    const arr = [];
    for (let y = 2011; y <= 2015; y++) arr.push(y);
    return arr;
  }, []);

  const [year, setYear] = useState(2013);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [overview, setOverview] = useState(null);
  const [growth, setGrowth] = useState([]);
  const [costLocations, setCostLocations] = useState([]);
  const [topProducts, setTopProducts] = useState([]);

  // load data setiap kali tahun berubah
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [overviewRes, growthRes, costRes, topRes] = await Promise.all([
          fetchApi(`/api/dashboard/overview?year=${year}`),
          fetchApi(`/api/sales/growth-margin?year=${year}`),
          fetchApi(`/api/workorderrouting/cost-by-location?year=${year}`),
          fetchApi(`/api/sales/top-products?year=${year}&limit=10`),
        ]);

        setOverview(overviewRes);
        setGrowth(growthRes || []);
        setCostLocations(costRes || []);

        // Bentuk data donut dari top products
        if (topRes && Array.isArray(topRes.top)) {
          const items = topRes.top.map((p, i) => ({
            name: p.ProductName,
            value: Number(p.totalQty || 0),
            color: PRODUCT_COLORS[i % PRODUCT_COLORS.length],
          }));

          if (topRes.others && topRes.others > 0) {
            items.push({
              name: 'Others',
              value: Number(topRes.others),
              color: '#94a3b8', // abu-abu untuk "lainnya"
            });
          }

          setTopProducts(items);
        } else {
          setTopProducts([]);
        }
      } catch (err) {
        console.error('Error load dashboard:', err);
        setError('Gagal memuat data dashboard.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [year]);

  const sales = overview?.sales || {};
  const margin = overview?.margin || {};
  const production = overview?.production || {};

  // agregasi routing
  const totalRoutingCost = (costLocations || []).reduce(
    (sum, row) => sum + Number(row.totalCost || 0),
    0
  );
  const totalRoutingHours = (costLocations || []).reduce(
    (sum, row) => sum + Number(row.totalHours || 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* HEADER + FILTER TAHUN */}
      <header className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
          <p className="text-xs text-slate-500 mt-1">
            Ringkasan penjualan, produksi, dan biaya routing dari data warehouse fact_adv.
          </p>
          <p className="text-[11px] text-slate-400">
            Data ditampilkan berdasarkan tahun yang dipilih.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="year"
            className="text-xs font-medium text-slate-600"
          >
            Tahun:
          </label>
          <select
            id="year"
            className="text-sm border border-slate-300 rounded-lg px-2 py-1 bg-white"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          {loading && (
            <span className="text-[10px] text-slate-400">
              Memuat data...
            </span>
          )}
        </div>
      </header>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* ROW 0: 3 CARD UTAMA (SALES / WORK ORDER / WORK ORDER ROUTING) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <DomainCard
          title="Sales"
          description="Ringkasan performa penjualan tahun ini."
          mainValue={formatCurrency(margin?.revenue)}
          mainLabel="Total Revenue"
          items={[
            {
              label: 'Total Orders',
              value: formatNumber(sales?.totalOrders),
            },
            {
              label: 'Gross Margin',
              value: formatCurrency(margin?.margin),
            },
          ]}
          gradient="from-violet-500 to-indigo-500"
          link="/sales"
          linkLabel="Lihat selengkapnya"
        />

        <DomainCard
          title="Work Order"
          description="Volume produksi & scrap di tahun berjalan."
          mainValue={formatNumber(production?.totalScrapQty)}
          mainLabel="Total Scrap Qty"
          items={[
            {
              label: 'Work Orders (jika tersedia)',
              value: formatNumber(production?.totalWorkOrders),
            },
            {
              label: 'Scrap Rate',
              value: production?.scrapRate
                ? `${Number(production.scrapRate).toFixed(1)}%`
                : '–',
            },
          ]}
          gradient="from-emerald-500 to-lime-400"
          link="/workorder"
          linkLabel="Ke detail Work Order"
        />

        <DomainCard
          title="Work Order Routing"
          description="Biaya dan jam kerja di proses routing."
          mainValue={formatCurrency(totalRoutingCost)}
          mainLabel="Total Routing Cost"
          items={[
            {
              label: 'Total Hours',
              value: formatNumber(totalRoutingHours),
            },
            {
              label: 'Top Location',
              value:
                costLocations && costLocations.length > 0
                  ? costLocations[0].LocationName
                  : '–',
            },
          ]}
          gradient="from-orange-500 to-rose-500"
          link="/workorderrouting"
          linkLabel="Ke detail Routing"
        />
      </section>

      {/* ROW 1: BIG SALES OVERVIEW + DONUT HIGH DEMAND PRODUCTS */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* BIG SALES CARD */}
        <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-slate-100 p-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                Sales Overview
              </p>
              <h2 className="text-lg font-semibold text-slate-900">
                Tren Revenue & Margin · {year}
              </h2>
              <p className="text-[11px] text-slate-500 mt-1">
                Menggambarkan perubahan total penjualan dan margin kotor per bulan di tahun {year}.
              </p>
            </div>

            {/* Fake tabs, purely visual */}
            <div className="flex items-center gap-2 text-[11px] bg-slate-50 rounded-full px-1 py-1">
              <button className="px-3 py-1 rounded-full text-slate-400">
                Daily
              </button>
              <button className="px-3 py-1 rounded-full text-slate-400">
                Weekly
              </button>
              <button className="px-3 py-1 rounded-full bg-slate-900 text-white shadow-sm">
                Monthly
              </button>
              <button className="px-3 py-1 rounded-full text-slate-400">
                Yearly
              </button>
            </div>
          </div>

          {/* ringkasan singkat */}
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-4">
            <div>
              <p className="text-xs text-slate-500">
                Total Revenue (Year {year})
              </p>
              <p className="text-3xl font-semibold text-slate-900">
                {formatCurrency(margin?.revenue)}
              </p>
            </div>
            <div className="md:text-right">
              <p className="text-xs text-slate-500">
                Total Orders (Year {year})
              </p>
              <p className="text-xl font-semibold text-slate-900">
                {formatNumber(sales?.totalOrders)}
              </p>
              <Link
                href="/sales"
                className="inline-flex items-center justify-center rounded-full bg-slate-900 text-white text-[11px] px-4 py-1.5 mt-2"
              >
                Buka halaman Sales
              </Link>
            </div>
          </div>

          {/* line chart */}
          <div className="h-48 md:h-56">
            <OverviewLineChart data={growth} />
          </div>

          {/* small stats row */}
          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-[11px]">
            <SmallStat
              label="Total Revenue"
              value={formatCurrency(margin?.revenue)}
              color="text-violet-600"
            />
            <SmallStat
              label="Total Margin"
              value={formatCurrency(margin?.margin)}
              color="text-emerald-600"
            />
            <SmallStat
              label="Total Cost"
              value={formatCurrency(margin?.cost)}
              color="text-amber-600"
            />
            <SmallStat
              label="Scrap Qty (All)"
              value={formatNumber(production?.totalScrapQty)}
              color="text-rose-600"
            />
          </div>
        </div>

        {/* DONUT: HIGH-DEMAND PRODUCTS */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-5 flex flex-col">
          <div className="flex items-center justify-between mb-1">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                High-Demand Products (Top 10)
              </h2>
              <p className="text-[11px] text-slate-500">
                Proporsi jumlah unit terjual berdasarkan produk paling laris di tahun {year}.
              </p>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center">
            <OverviewDonutChart data={topProducts} />
          </div>

          <div className="mt-4 flex items-center justify-between">
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              {topProducts.map((d) => (
                <div key={d.name} className="flex items-center gap-1">
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: d.color }}
                  />
                  <span className="text-slate-500 truncate max-w-[110px]">
                    {d.name}
                  </span>
                </div>
              ))}
            </div>
            <Link
              href="/sales"
              className="text-[11px] font-semibold text-slate-700 underline-offset-2 hover:underline ml-3"
            >
              Lihat detail di Sales →
            </Link>
          </div>
        </div>
      </section>

      {/* ROW 2: QUICK INSIGHT + COST TABLE */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Quick Insight */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-1">
            Quick Insight
          </h2>
          <p className="text-[11px] text-slate-500 mb-4">
            Beberapa pertanyaan bisnis yang bisa dijawab dari dashboard ini.
          </p>

          <ul className="space-y-3 text-xs">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 h-6 w-6 rounded-full bg-fuchsia-100 text-fuchsia-600 flex items-center justify-center text-sm">
                ↑
              </span>
              <div>
                <p className="font-semibold text-slate-800">
                  Pertumbuhan revenue & margin
                </p>
                <p className="text-slate-500">
                  Gunakan tren di panel <span className="font-semibold">Sales</span> untuk melihat
                  apakah kenaikan penjualan diikuti kenaikan margin, atau justru margin menurun.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 h-6 w-6 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center text-sm">
                🧭
              </span>
              <div>
                <p className="font-semibold text-slate-800">
                  Efektivitas produksi & scrap
                </p>
                <p className="text-slate-500">
                  Panel <span className="font-semibold">Work Order</span> membantu melihat seberapa
                  besar scrap yang terjadi dan apakah perlu investigasi lebih lanjut.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 h-6 w-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-sm">
                ⚙️
              </span>
              <div>
                <p className="font-semibold text-slate-800">
                  Lokasi dengan biaya tertinggi
                </p>
                <p className="text-slate-500">
                  Panel <span className="font-semibold">Work Order Routing</span> membantu mengidentifikasi lokasi produksi
                  dengan cost dan jam kerja tertinggi.
                </p>
              </div>
            </li>
          </ul>
        </div>

        {/* Cost per Location Table */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Cost by Location
              </h2>
              <p className="text-[11px] text-slate-500">
                Lokasi dengan biaya routing produksi tertinggi di tahun {year}.
              </p>
            </div>
            <span className="hidden md:inline text-[11px] text-slate-400">
              Top {Math.min((costLocations || []).length, 5)} locations
            </span>
          </div>

          <div className="overflow-x-auto -mx-3">
            <table className="min-w-full text-xs mx-3">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50">
                  <th className="text-left p-2 font-semibold text-slate-600">
                    Location
                  </th>
                  <th className="text-right p-2 font-semibold text-slate-600">
                    Total Hours
                  </th>
                  <th className="text-right p-2 font-semibold text-slate-600">
                    Total Cost
                  </th>
                </tr>
              </thead>
              <tbody>
                {(costLocations || []).slice(0, 5).map((row, idx) => (
                  <tr
                    key={row.LocationKey}
                    className={`border-b border-slate-100 ${
                      idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'
                    } hover:bg-emerald-50/60 transition-colors`}
                  >
                    <td className="p-2">{row.LocationName}</td>
                    <td className="p-2 text-right">
                      {formatNumber(row.totalHours)}
                    </td>
                    <td className="p-2 text-right">
                      {formatCurrency(row.totalCost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-3 text-[11px] text-slate-500">
            Detail lengkap per lokasi bisa dianalisis lebih dalam di menu{' '}
            <Link
              href="/workorderrouting"
              className="font-semibold text-slate-700 underline-offset-2 hover:underline"
            >
              Work Order Routing
            </Link>.
          </p>
        </div>
      </section>
    </div>
  );
}

/* --- presentational components --- */

function SmallStat({ label, value, color }) {
  return (
    <div className="flex flex-col rounded-2xl bg-slate-50 px-3 py-2">
      <span className="text-[11px] text-slate-500">{label}</span>
      <span className={`mt-1 text-sm font-semibold ${color}`}>{value}</span>
    </div>
  );
}

function DomainCard({
  title,
  description,
  mainValue,
  mainLabel,
  items,
  gradient,
  link,
  linkLabel,
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-3xl bg-gradient-to-r ${gradient} text-white p-4 shadow-md`}
    >
      <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top,_white,_transparent_60%)]" />
      <div className="relative space-y-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.15em] text-white/80">
            {title}
          </p>
          <p className="mt-1 text-[11px] text-white/80">{description}</p>
        </div>
        <div>
          <p className="text-xs text-white/70">{mainLabel}</p>
          <p className="mt-1 text-2xl font-semibold">{mainValue}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          {items?.map((item) => (
            <div key={item.label} className="flex flex-col">
              <span className="text-white/70">{item.label}</span>
              <span className="font-semibold text-white">{item.value}</span>
            </div>
          ))}
        </div>
        {link && (
          <div>
            <Link
              href={link}
              className="inline-flex items-center text-[11px] font-semibold text-white/90 underline-offset-2 hover:underline"
            >
              {linkLabel || 'Lihat selengkapnya'} →
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
