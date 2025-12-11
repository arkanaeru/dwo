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
  return value.toLocaleString('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  });
}

function formatNumber(value) {
  if (value == null) return '-';
  return value.toLocaleString('id-ID');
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
        {subtitle && (
          <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
        )}
      </div>
      {delta && (
        <div className="mt-3 inline-flex items-baseline text-xs">
          <span
            className={
              'font-medium ' +
              (isPositive ? 'text-emerald-600' : 'text-rose-600')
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

export default function SalesPage() {
  // range tahun fixed 2011–2015
  const years = useMemo(() => {
    const arr = [];
    for (let y = 2011; y <= 2015; y++) arr.push(y);
    return arr;
  }, []);

  const [year, setYear] = useState(2011);
  const [loadingYear, setLoadingYear] = useState(false);
  const [error, setError] = useState(null);

  const [summary, setSummary] = useState(null);
  const [growth, setGrowth] = useState([]);
  const [marginProducts, setMarginProducts] = useState([]);
  const [salespersonPerformance, setSalespersonPerformance] = useState([]);
  const [loyalCustomers, setLoyalCustomers] = useState([]);

  // Untuk detail produk
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [productDetail, setProductDetail] = useState(null);
  const [loadingProductDetail, setLoadingProductDetail] = useState(false);

  // Ambil data dashboard setiap kali tahun berubah
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoadingYear(true);
        setError(null);

        const [
          summaryRes,
          growthRes,
          marginRes,
          salesRes,
          loyalRes,
        ] = await Promise.all([
          fetchApi(`/api/sales/summary?year=${year}`),
          fetchApi(`/api/sales/growth-margin?year=${year}`),
          fetchApi(`/api/sales/margin-by-product?year=${year}&limit=20`),
          fetchApi(
            `/api/sales/salesperson-performance?year=${year}&limit=10`
          ),
          fetchApi(
            `/api/sales/loyal-customers?year=${year}&minOrder=3&limit=20`
          ),
        ]);

        setSummary(summaryRes);
        setGrowth(growthRes);
        setMarginProducts(marginRes);
        setSalespersonPerformance(salesRes);
        setLoyalCustomers(loyalRes);

        // reset product detail ketika ganti tahun
        setSelectedProduct(null);
        setProductDetail(null);
      } catch (err) {
        console.error(err);
        setError('Gagal memuat data dashboard');
      } finally {
        setLoadingYear(false);
      }
    };

    loadData();
  }, [year]);

  // Ambil detail produk setiap kali:
  // - tahun berubah
  // - daftar marginProducts berubah
  // - atau selectedProduct berubah
  useEffect(() => {
    const loadDetail = async () => {
      if (!year || !marginProducts || marginProducts.length === 0) {
        setProductDetail(null);
        return;
      }

      // kalau belum ada selectedProduct, default ke produk pertama di Top 20
      if (!selectedProduct) {
        setSelectedProduct(marginProducts[0]);
        return;
      }

      try {
        setLoadingProductDetail(true);
        const detail = await fetchApi(
          `/api/sales/product-detail?year=${year}&productKey=${selectedProduct.ProductKey}`
        );
        setProductDetail(detail);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingProductDetail(false);
      }
    };

    loadDetail();
  }, [year, marginProducts, selectedProduct]);

  // Hitung KPI & delta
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

      const lastAov =
        last.orderCount > 0 ? last.revenue / last.orderCount : null;
      const prevAov =
        prev.orderCount > 0 ? prev.revenue / prev.orderCount : null;

      if (lastAov != null && prevAov != null) {
        avgOrderDelta = calcDelta(lastAov, prevAov);
      }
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

  const handleSelectProduct = (product) => {
    setSelectedProduct(product);
  };

  const detailSummary = productDetail?.summary || null;
  const detailTerritories = productDetail?.territories || [];

  return (
    <div className="space-y-6">
      {/* HEADER + FILTER TAHUN */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold mb-1 text-slate-900">
            Sales Dashboard
          </h2>
          <p className="text-sm text-slate-500 mb-2">
            Analisis pertumbuhan penjualan, margin, kinerja produk, wilayah,
            salesperson, dan pelanggan.
          </p>
          <p className="text-xs text-slate-400">
            Data berdasarkan tahun penjualan yang dipilih.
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
          {loadingYear && (
            <span className="text-[10px] text-slate-400">
              Memuat data...
            </span>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* MONDRIAN DI ATAS KPI, IKUT PARAM YEAR */}
      <section className="space-y-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">
            OLAP Drill-Down (Mondrian JPivot)
          </h3>
          <p className="text-xs text-slate-500">
            Pivot table ini langsung dirender oleh Mondrian JPivot. Fitur
            drill-down / expand tetap aktif, dan filter tahun dikirim sebagai
            parameter ke Mondrian.
          </p>
        </div>

        <MondrianFrame query="factsales" year={year} />
      </section>

      {/* KPI ROW */}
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

      {/* TREND PENJUALAN */}
      <section className="space-y-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">
            Tren Kinerja Penjualan
          </h3>
          <p className="text-xs text-slate-500">
            Line chart revenue & margin per bulan di tahun {year}. Klik titik
            data untuk melihat detail bulan tersebut.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <RevenueMarginLineChart data={growth} />
        </div>
      </section>

      {/* PRODUK & WILAYAH (DIGABUNG) */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* KIRI: CHART PRODUK */}
        <div className="space-y-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">
              Pangsa & Margin Produk (Top 20)
            </h3>
            <p className="text-xs text-slate-500">
              Bar chart produk dengan margin terbesar di tahun {year}. Klik bar
              untuk melihat detail kontribusi produk dan wilayah penjualannya.
            </p>
          </div>
          <div className="rounded-xl border border-slate-300 bg-white p-4 shadow-sm">
            <ProductMarginBarChart
              data={marginProducts}
              onSelect={handleSelectProduct}
              selectedKey={selectedProduct?.ProductKey}
            />
          </div>
        </div>

        {/* KANAN: DETAIL PRODUK & WILAYAH */}
        <div className="space-y-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-800">
              Detail Produk Terpilih
            </h3>
            <p className="text-xs text-slate-500">
              Ringkasan penjualan dan sebaran wilayah untuk produk yang
              dipilih dari chart di sebelah kiri.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm h-full">
            {!selectedProduct && (
              <p className="text-xs text-slate-500">
                Pilih salah satu bar produk di sebelah kiri untuk melihat
                detailnya.
              </p>
            )}

            {selectedProduct && (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] uppercase text-slate-400">
                      Produk
                    </p>
                    <p className="text-sm font-semibold text-slate-800">
                      {detailSummary?.ProductName ||
                        selectedProduct.ProductName}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      ProductKey: {selectedProduct.ProductKey}
                    </p>
                  </div>
                  {loadingProductDetail && (
                    <span className="text-[10px] text-slate-400">
                      Memuat detail...
                    </span>
                  )}
                </div>

                {/* Ringkasan angka */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div>
                    <p className="text-slate-500 uppercase">Revenue</p>
                    <p className="font-semibold">
                      {formatCurrency(detailSummary?.revenue)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 uppercase">Margin</p>
                    <p className="font-semibold">
                      {formatCurrency(detailSummary?.margin)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 uppercase">Terjual</p>
                    <p className="font-semibold">
                      {formatNumber(detailSummary?.totalQty)}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 uppercase">Margin %</p>
                    <p className="font-semibold">
                      {detailSummary?.revenue
                        ? (
                            (detailSummary.margin /
                              detailSummary.revenue) *
                            100
                          ).toFixed(1) + '%'
                        : '-'}
                    </p>
                  </div>
                </div>

                {/* Sebaran wilayah */}
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-slate-600">
                    Sebaran Wilayah
                  </p>
                  {detailTerritories.length === 0 ? (
                    <p className="text-[11px] text-slate-400">
                      Belum ada data wilayah untuk produk ini di tahun{' '}
                      {year}.
                    </p>
                  ) : (
                    <div className="border border-slate-100 rounded-lg max-h-64 overflow-auto">
                      <table className="min-w-full border-collapse text-[11px]">
                        <thead className="bg-slate-50">
                          <tr>
                            <th className="text-left px-2 py-1 font-medium text-slate-600">
                              Wilayah
                            </th>
                            <th className="text-right px-2 py-1 font-medium text-slate-600">
                              Terjual
                            </th>
                            <th className="text-right px-2 py-1 font-medium text-slate-600">
                              Revenue
                            </th>
                            <th className="text-right px-2 py-1 font-medium text-slate-600">
                              Margin
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {detailTerritories.map((t) => (
                            <tr
                              key={t.TerritoryKey}
                              className="border-t border-slate-100"
                            >
                              <td className="px-2 py-1">
                                {t.territoryName}
                              </td>
                              <td className="px-2 py-1 text-right">
                                {formatNumber(t.totalQty)}
                              </td>
                              <td className="px-2 py-1 text-right">
                                {formatCurrency(t.revenue)}
                              </td>
                              <td className="px-2 py-1 text-right">
                                {formatCurrency(t.margin)}
                              </td>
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
        </div>
      </section>

      {/* SALES PERSON & CUSTOMER */}
      <section className="grid-cols-2 xl:grid-cols-2 gap-8">
        <div className="space-y-2">
          <div>
            <h3 className="mt-10 text-sm font-semibold text-slate-800">
              Kinerja Tenaga Penjualan (Top 10)
            </h3>
            <p className="text-xs text-slate-500">
              Bar chart horizontal tenaga penjualan di tahun {year}.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <SalespersonPerformanceBarChart
              data={salespersonPerformance}
            />
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <h3 className="mt-10 text-sm font-semibold text-slate-800">
              Pelanggan Loyal (Top Revenue)
            </h3>
            <p className="text-xs text-slate-500">
              Distribusi pelanggan berdasarkan total revenue & jumlah
              order di tahun {year}.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <LoyalCustomersBarChart data={loyalCustomers} />
          </div>
        </div>
      </section>
    </div>
  );
}
