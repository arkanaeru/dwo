// app/sales/page.jsx
'use client';

import { useEffect, useMemo, useState } from 'react';
import { fetchApi } from '@/lib/api';
import MondrianFrame from '@/components/MondrianFrame';
import RevenueMarginLineChart from '@/components/charts/RevenueMarginLineChart';
import ProductMarginBarChart from '@/components/charts/ProductMarginBarChart';
import SalespersonPerformanceBarChart from '@/components/charts/SalespersonPerformanceBarChart';
import LoyalCustomersBarChart from '@/components/charts/LoyalCustomersBarChart';

function formatCurrency(value) {
  if (value == null) return '-';
  return Number(value).toLocaleString('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  });
}

function formatNumber(value) {
  if (value == null) return '-';
  return Number(value).toLocaleString('id-ID');
}

function calcDelta(current, previous) {
  if (previous == null || previous === 0) return null;
  const diff = current - previous;
  const pct = (diff / previous) * 100;
  return { diff, pct };
}

function KpiCard({ title, value, subtitle, delta }) {
  const isPositive = delta && delta.diff >= 0;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col justify-between">
      <div>
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
          {title}
        </p>
        <p className="mt-2 text-2xl font-semibold text-slate-900">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
      </div>

      {delta && (
        <div className="mt-3 inline-flex items-baseline text-xs">
          <span
            className={
              'font-medium ' + (isPositive ? 'text-emerald-600' : 'text-rose-600')
            }
          >
            {isPositive ? '▲' : '▼'} {delta.pct.toFixed(1)}%
          </span>
          <span className="ml-2 text-slate-400">
            vs bulan sebelumnya ({formatCurrency(delta.diff)})
          </span>
        </div>
      )}
    </div>
  );
}

function SectionCard({ title, subtitle, badge, badgeClass, gradientClass, children, right }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className={`h-1 w-full ${gradientClass || 'bg-slate-200'}`} />
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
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
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
}

export default function SalesPage() {
  const years = useMemo(() => {
    const arr = [];
    for (let y = 2011; y <= 2015; y++) arr.push(y);
    return arr;
  }, []);

  const [year, setYear] = useState(2011);

  // loading per-bagian biar ga “nahan” UI
  const [loadingBase, setLoadingBase] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [loadingSalesperson, setLoadingSalesperson] = useState(false);
  const [loadingCustomers, setLoadingCustomers] = useState(false);

  const [error, setError] = useState(null);

  // base (selalu dipakai)
  const [summary, setSummary] = useState(null);
  const [growth, setGrowth] = useState([]);
  const [marginProducts, setMarginProducts] = useState([]);

  // optional heavy sections
  const [salespersonPerformance, setSalespersonPerformance] = useState([]);
  const [loyalCustomers, setLoyalCustomers] = useState([]);

  // product detail
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [productDetail, setProductDetail] = useState(null);

  // dropdown load sections
  const [loadMode, setLoadMode] = useState('basic'); 
  // basic = cepat (base)
  // +salesperson
  // +customers
  // all

  const shouldLoadSalesperson = loadMode === 'salesperson' || loadMode === 'all';
  const shouldLoadCustomers = loadMode === 'customers' || loadMode === 'all';

  // 1) LOAD BASE (ringan) tiap ganti year
  useEffect(() => {
    const loadBase = async () => {
      try {
        setLoadingBase(true);
        setError(null);

        const [summaryRes, growthRes, marginRes] = await Promise.all([
          fetchApi(`/api/sales/summary?year=${year}`),
          fetchApi(`/api/sales/growth-margin?year=${year}`),
          fetchApi(`/api/sales/margin-by-product?year=${year}&limit=20`),
        ]);

        setSummary(summaryRes);
        setGrowth(growthRes || []);
        setMarginProducts(marginRes || []);

        // reset detail & optional sections biar gak mismatch lintas tahun
        setSelectedProduct(null);
        setProductDetail(null);
        setSalespersonPerformance([]);
        setLoyalCustomers([]);
      } catch (err) {
        console.error(err);
        setError('Gagal memuat data Sales.');
      } finally {
        setLoadingBase(false);
      }
    };

    loadBase();
  }, [year]);

  // 2) LOAD PRODUCT DETAIL (baru jalan kalau sudah ada selectedProduct)
  useEffect(() => {
    const loadDetail = async () => {
      if (!marginProducts?.length) return;

      // default pilih produk pertama
      if (!selectedProduct) {
        setSelectedProduct(marginProducts[0]);
        return;
      }

      try {
        setLoadingDetail(true);
        const detail = await fetchApi(
          `/api/sales/product-detail?year=${year}&productKey=${selectedProduct.ProductKey}`
        );
        setProductDetail(detail);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingDetail(false);
      }
    };

    loadDetail();
  }, [year, marginProducts, selectedProduct]);

  // 3) LOAD OPTIONAL: salesperson (jalan kalau mode butuh)
  useEffect(() => {
    const loadSalesperson = async () => {
      if (!shouldLoadSalesperson) return;
      if (salespersonPerformance?.length) return; // sudah ada, ga fetch ulang

      try {
        setLoadingSalesperson(true);
        const salesRes = await fetchApi(
          `/api/sales/salesperson-performance?year=${year}&limit=10`
        );
        setSalespersonPerformance(salesRes || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingSalesperson(false);
      }
    };

    loadSalesperson();
  }, [shouldLoadSalesperson, year]); // sengaja tidak pakai salespersonPerformance di deps

  // 4) LOAD OPTIONAL: customers (jalan kalau mode butuh)
  useEffect(() => {
    const loadCustomers = async () => {
      if (!shouldLoadCustomers) return;
      if (loyalCustomers?.length) return;

      try {
        setLoadingCustomers(true);
        const loyalRes = await fetchApi(
          `/api/sales/loyal-customers?year=${year}&minOrder=3&limit=20`
        );
        setLoyalCustomers(loyalRes || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingCustomers(false);
      }
    };

    loadCustomers();
  }, [shouldLoadCustomers, year]);

  const {
    totalRevenue,
    grossMargin,
    totalQty,
    orderCount,
    avgOrderValue,
    revenueDelta,
    marginDelta,
    qtyDelta,
    avgOrderDelta,
  } = useMemo(() => {
    const totalRevenue = summary?.totalRevenue || 0;
    const grossMargin = summary?.grossMargin || 0;
    const totalQty = summary?.totalQty || 0;
    const orderCount = summary?.orderCount || 0;
    const avgOrderValue = orderCount > 0 ? totalRevenue / orderCount : 0;

    let revenueDelta = null;
    let marginDelta = null;
    let qtyDelta = null;
    let avgOrderDelta = null;

    if (Array.isArray(growth) && growth.length >= 2) {
      const sorted = [...growth].sort((a, b) => a.month - b.month);
      const last = sorted[sorted.length - 1];
      const prev = sorted[sorted.length - 2];

      revenueDelta = calcDelta(last.revenue, prev.revenue);
      marginDelta = calcDelta(last.margin, prev.margin);
      qtyDelta = calcDelta(last.totalQty, prev.totalQty);

      const lastAov = last.orderCount > 0 ? last.revenue / last.orderCount : null;
      const prevAov = prev.orderCount > 0 ? prev.revenue / prev.orderCount : null;

      if (lastAov != null && prevAov != null) avgOrderDelta = calcDelta(lastAov, prevAov);
    }

    return {
      totalRevenue,
      grossMargin,
      totalQty,
      orderCount,
      avgOrderValue,
      revenueDelta,
      marginDelta,
      qtyDelta,
      avgOrderDelta,
    };
  }, [summary, growth]);

  const handleSelectProduct = (product) => setSelectedProduct(product);

  const detailSummary = productDetail?.summary || null;
  const detailTerritories = productDetail?.territories || [];

  return (
    <div className="space-y-6">
      {/* HEADER + FILTER */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold mb-1 text-slate-900">Sales Dashboard</h2>
          <p className="text-sm text-slate-500 mb-2">
            Analisis pertumbuhan penjualan, margin, kinerja produk, wilayah, salesperson, dan pelanggan.
          </p>
          <p className="text-xs text-slate-400">Data berdasarkan tahun penjualan yang dipilih.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            {loadingBase && <span className="text-[10px] text-slate-400">Memuat base...</span>}
          </div>

          {/* dropdown buat “manggil data” */}
          <div className="flex items-center gap-2">
            <label htmlFor="loadMode" className="text-xs font-medium text-slate-600">
              Load:
            </label>
            <select
              id="loadMode"
              className="text-sm border border-slate-300 rounded-lg px-2 py-1 bg-white"
              value={loadMode}
              onChange={(e) => setLoadMode(e.target.value)}
            >
              <option value="basic">Basic</option>
              <option value="salesperson">+ Salesperson</option>
              <option value="customers">+ Customers</option>
              <option value="all">All</option>
            </select>
            {(loadingSalesperson || loadingCustomers) && (
              <span className="text-[10px] text-slate-400">Memuat tambahan...</span>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* MONDRIAN */}
      <section className="space-y-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">OLAP Drill-Down (Mondrian JPivot)</h3>
          <p className="text-xs text-slate-500">
            Pivot table ini langsung dirender oleh Mondrian JPivot. Filter tahun dikirim sebagai parameter.
          </p>
        </div>
        <MondrianFrame query="factsales" year={year} />
      </section>

      {/* KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title="Total Penjualan"
          value={formatCurrency(totalRevenue)}
          subtitle="Sales amount (tahun berjalan)"
          delta={revenueDelta}
        />
        <KpiCard
          title="Margin Laba Kotor"
          value={formatCurrency(grossMargin)}
          subtitle="Revenue - Standard Cost"
          delta={marginDelta}
        />
        <KpiCard
          title="Total Unit Terjual"
          value={formatNumber(totalQty)}
          subtitle="Volume transaksi (Order Qty)"
          delta={qtyDelta}
        />
        <KpiCard
          title="Rata-rata Nilai Order"
          value={formatCurrency(avgOrderValue)}
          subtitle="Total Penjualan / Jumlah Order"
          delta={avgOrderDelta}
        />
      </div>

      {/* TREND */}
      <SectionCard
        title={`Tren Kinerja Penjualan · ${year}`}
        subtitle="Revenue & margin per bulan."
        badge="Base"
        badgeClass="bg-slate-100 text-slate-700"
        gradientClass="bg-gradient-to-r from-slate-900 to-slate-500"
      >
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <RevenueMarginLineChart data={growth} />
        </div>
      </SectionCard>

      {/* PRODUK + DETAIL */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <SectionCard
          title={`Pangsa & Margin Produk (Top 20) · ${year}`}
          subtitle="Klik bar untuk lihat detail produk & sebaran wilayah."
          badge="Base"
          badgeClass="bg-indigo-50 text-indigo-700"
          gradientClass="bg-gradient-to-r from-indigo-500 to-violet-500"
        >
          <div className="rounded-xl border border-slate-300 bg-white p-4">
            <ProductMarginBarChart
              data={marginProducts}
              onSelect={handleSelectProduct}
              selectedKey={selectedProduct?.ProductKey}
            />
          </div>
        </SectionCard>

        <SectionCard
          title="Detail Produk Terpilih"
          subtitle="Ringkasan penjualan & sebaran wilayah."
          badge={loadingDetail ? 'Loading...' : 'Detail'}
          badgeClass={loadingDetail ? 'bg-slate-100 text-slate-700' : 'bg-emerald-50 text-emerald-700'}
          gradientClass="bg-gradient-to-r from-emerald-500 to-teal-500"
        >
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            {!selectedProduct && (
              <p className="text-xs text-slate-500">
                Pilih salah satu bar produk di sebelah kiri untuk melihat detailnya.
              </p>
            )}

            {selectedProduct && (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] uppercase text-slate-400">Produk</p>
                    <p className="text-sm font-semibold text-slate-800">
                      {detailSummary?.ProductName || selectedProduct.ProductName}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      ProductKey: {selectedProduct.ProductKey}
                    </p>
                  </div>
                  {loadingDetail && (
                    <span className="text-[10px] text-slate-400">Memuat detail...</span>
                  )}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div>
                    <p className="text-slate-500 uppercase">Revenue</p>
                    <p className="font-semibold">{formatCurrency(detailSummary?.revenue)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 uppercase">Margin</p>
                    <p className="font-semibold">{formatCurrency(detailSummary?.margin)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 uppercase">Terjual</p>
                    <p className="font-semibold">{formatNumber(detailSummary?.totalQty)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 uppercase">Margin %</p>
                    <p className="font-semibold">
                      {detailSummary?.revenue
                        ? ((detailSummary.margin / detailSummary.revenue) * 100).toFixed(1) + '%'
                        : '-'}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-slate-600">Sebaran Wilayah</p>
                  {detailTerritories.length === 0 ? (
                    <p className="text-[11px] text-slate-400">
                      Belum ada data wilayah untuk produk ini di tahun {year}.
                    </p>
                  ) : (
                    <div className="border border-slate-100 rounded-lg max-h-64 overflow-auto">
                      <table className="min-w-full border-collapse text-[11px]">
                        <thead className="bg-slate-50">
                          <tr>
                            <th className="text-left px-2 py-1 font-medium text-slate-600">Wilayah</th>
                            <th className="text-right px-2 py-1 font-medium text-slate-600">Terjual</th>
                            <th className="text-right px-2 py-1 font-medium text-slate-600">Revenue</th>
                            <th className="text-right px-2 py-1 font-medium text-slate-600">Margin</th>
                          </tr>
                        </thead>
                        <tbody>
                          {detailTerritories.map((t) => (
                            <tr key={t.TerritoryKey} className="border-t border-slate-100">
                              <td className="px-2 py-1">{t.territoryName}</td>
                              <td className="px-2 py-1 text-right">{formatNumber(t.totalQty)}</td>
                              <td className="px-2 py-1 text-right">{formatCurrency(t.revenue)}</td>
                              <td className="px-2 py-1 text-right">{formatCurrency(t.margin)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </SectionCard>
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <SectionCard
          title={`Kinerja Tenaga Penjualan (Top 10) · ${year}`}
          badge={shouldLoadSalesperson ? (loadingSalesperson ? 'Loading...' : 'Loaded') : 'Off'}
          badgeClass={
            shouldLoadSalesperson
              ? loadingSalesperson
                ? 'bg-slate-100 text-slate-700'
                : 'bg-fuchsia-50 text-fuchsia-700'
              : 'bg-slate-100 text-slate-600'
          }
          gradientClass="bg-gradient-to-r from-fuchsia-500 to-pink-500"
          right={
            !shouldLoadSalesperson ? (
              <span className="text-[11px] text-slate-400">Aktifkan via dropdown “Load”.</span>
            ) : null
          }
        >
          {shouldLoadSalesperson ? (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <SalespersonPerformanceBarChart data={salespersonPerformance} />
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-500">
              Mode sekarang: <b>{loadMode}</b>. Pilih <b>+ Salesperson</b> atau <b>All</b> untuk load data ini.
            </div>
          )}
        </SectionCard>

        <SectionCard
          title={`Pelanggan Loyal (Top Revenue) · ${year}`}
          badge={shouldLoadCustomers ? (loadingCustomers ? 'Loading...' : 'Loaded') : 'Off'}
          badgeClass={
            shouldLoadCustomers
              ? loadingCustomers
                ? 'bg-slate-100 text-slate-700'
                : 'bg-sky-50 text-sky-700'
              : 'bg-slate-100 text-slate-600'
          }
          gradientClass="bg-gradient-to-r from-sky-500 to-cyan-500"
          right={
            !shouldLoadCustomers ? (
              <span className="text-[11px] text-slate-400">Aktifkan via dropdown “Load”.</span>
            ) : null
          }
        >
          {shouldLoadCustomers ? (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <LoyalCustomersBarChart data={loyalCustomers} />
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-500">
              Mode sekarang: <b>{loadMode}</b>. Pilih <b>+ Customers</b> atau <b>All</b> untuk load data ini.
            </div>
          )}
        </SectionCard>
      </section>
    </div>
  );
}
