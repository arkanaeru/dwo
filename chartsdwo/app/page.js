// app/page.js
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

export default async function Page() {
  const [overview, growth, costLocations] = await Promise.all([
    fetchApi('/dashboard/overview'),
    fetchApi('/sales/growth-margin?year=2013'),
    fetchApi('/workorderrouting/cost-by-location'),
  ]);

  const { sales, margin, production } = overview;

  // data donut: proporsi revenue, cost, margin
  const donutData = [
    { name: 'Revenue', value: Number(margin?.revenue || 0), color: '#6366f1' },
    { name: 'Cost', value: Number(margin?.cost || 0), color: '#f97316' },
    { name: 'Margin', value: Number(margin?.margin || 0), color: '#22c55e' },
  ];

  return (
    <div className="space-y-6">
      {/* TOP BAR TITLE */}
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
          <p className="text-xs text-slate-500 mt-1">
            Overview of latest sales, margin, and production performance.
          </p>
        </div>
        <div className="hidden md:flex items-center gap-2 text-xs">
          <button className="px-3 py-1 rounded-full border border-slate-200 text-slate-600 bg-white">
            This Month
          </button>
          <button className="px-3 py-1 rounded-full border border-transparent text-slate-400 hover:border-slate-200 hover:bg-white">
            Last Month
          </button>
        </div>
      </header>

      {/* ROW 1: BIG CARD + DONUT */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* BIG OVERVIEW CARD */}
        <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-slate-100 p-5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-slate-400">
                Dashboard
              </p>
              <h2 className="text-lg font-semibold text-slate-900">
                Overview of Latest Month
              </h2>
            </div>

            {/* Fake tab seperti DAILY/WEEKLY/MONTHLY/YEARLY */}
            <div className="flex items-center gap-2 text-[11px] bg-slate-50 rounded-full px-1 py-1">
              <button className="px-3 py-1 rounded-full text-slate-400 hover:text-slate-700">
                Daily
              </button>
              <button className="px-3 py-1 rounded-full text-slate-400 hover:text-slate-700">
                Weekly
              </button>
              <button className="px-3 py-1 rounded-full bg-slate-900 text-white shadow-sm">
                Monthly
              </button>
              <button className="px-3 py-1 rounded-full text-slate-400 hover:text-slate-700">
                Yearly
              </button>
            </div>
          </div>

          {/* revenue summary + sales count */}
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-4">
            <div>
              <p className="text-xs text-slate-500">Current Month Revenue</p>
              <p className="text-3xl font-semibold text-slate-900">
                ${formatNumber(margin?.revenue)}
              </p>
              <p className="text-[11px] text-emerald-600 mt-1">
                +12.4% vs last month (dummy text)
              </p>
            </div>
            <div className="md:text-right">
              <p className="text-xs text-slate-500">Current Month Orders</p>
              <p className="text-xl font-semibold text-slate-900">
                {formatNumber(sales?.totalOrders)}
              </p>
              <button className="mt-2 inline-flex items-center justify-center rounded-full bg-fuchsia-500 text-white text-xs px-4 py-1.5 shadow-sm">
                Last Month Summary
              </button>
            </div>
          </div>

          {/* Area chart */}
          <div className="h-48 md:h-56">
            <OverviewLineChart data={growth} />
          </div>

          {/* small row like wallet/referral/estimate/earning */}
          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-[11px]">
            <SmallStat
              label="Total Revenue"
              value={`$${formatNumber(margin?.revenue)}`}
              color="text-violet-600"
            />
            <SmallStat
              label="Total Margin"
              value={`$${formatNumber(margin?.margin)}`}
              color="text-emerald-600"
            />
            <SmallStat
              label="Total Cost"
              value={`$${formatNumber(margin?.cost)}`}
              color="text-amber-600"
            />
            <SmallStat
              label="Scrap Quantity"
              value={formatNumber(production?.totalScrapQty)}
              color="text-rose-600"
            />
          </div>
        </div>

        {/* DONUT CARD */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-5 flex flex-col">
          <h2 className="text-sm font-semibold text-slate-900 mb-1">
            Profitability Mix
          </h2>
          <p className="text-[11px] text-slate-500 mb-4">
            Perbandingan proporsi revenue, cost, dan margin.
          </p>

          <div className="flex-1 flex items-center justify-center">
            <OverviewDonutChart data={donutData} />
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 text-[11px]">
            {donutData.map((d) => (
              <div key={d.name} className="flex items-center gap-1">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: d.color }}
                />
                <span className="text-slate-500">{d.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ROW 2: COLORFUL CARDS */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <ColorCard
          title="Revenue Status"
          value={`$${formatNumber(margin?.revenue)}`}
          period="This Month"
          gradient="from-violet-500 to-indigo-500"
        />
        <ColorCard
          title="Margin Rate"
          value={
            margin?.revenue
              ? `${(
                  (Number(margin.margin) / Number(margin.revenue)) *
                  100
                ).toFixed(1)}%`
              : '–'
          }
          period="Gross Margin"
          gradient="from-sky-500 to-cyan-400"
        />
        <ColorCard
          title="Orders"
          value={formatNumber(sales?.totalOrders)}
          period="All Channels"
          gradient="from-emerald-500 to-lime-400"
        />
        <ColorCard
          title="Scrap Qty"
          value={formatNumber(production?.totalScrapQty)}
          period="Production"
          gradient="from-orange-500 to-rose-500"
        />
      </section>

      {/* ROW 3: ACTIVITIES + COST TABLE */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent-like panel (dummy copy tetapi bisa dihubungkan ke data lain nanti) */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 p-5">
          <h2 className="text-sm font-semibold text-slate-900 mb-1">
            Quick Insight
          </h2>
          <p className="text-[11px] text-slate-500 mb-4">
            Beberapa hal yang bisa digali dari data saat ini.
          </p>

          <ul className="space-y-3 text-xs">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 h-6 w-6 rounded-full bg-fuchsia-100 text-fuchsia-600 flex items-center justify-center text-sm">
                ↑
              </span>
              <div>
                <p className="font-semibold text-slate-800">
                  Analisis growth penjualan vs margin
                </p>
                <p className="text-slate-500">
                  Cek di menu <span className="font-semibold">Sales</span> untuk
                  melihat wilayah mana yang kontribusi revenue paling besar dan
                  apakah margin-nya ikut naik.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 h-6 w-6 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center text-sm">
                🧭
              </span>
              <div>
                <p className="font-semibold text-slate-800">
                  Performa per wilayah & salesperson
                </p>
                <p className="text-slate-500">
                  Gunakan breakdown territory dan salesperson untuk menjawab
                  pertanyaan <i>“WHERE &amp; WHO”</i> dari asumsi bisnis.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 h-6 w-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-sm">
                ⚙️
              </span>
              <div>
                <p className="font-semibold text-slate-800">
                  Dampak scrap terhadap biaya
                </p>
                <p className="text-slate-500">
                  Panel <span className="font-semibold">Work Order</span> &
                  <span className="font-semibold"> Work Order Routing</span>{' '}
                  bisa bantu mengukur efek produksi gagal ke total cost.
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
                Lokasi dengan biaya produksi tertinggi.
              </p>
            </div>
            <span className="hidden md:inline text-[11px] text-slate-400">
              Top {Math.min(costLocations.length, 5)} locations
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
                {costLocations.slice(0, 5).map((row, idx) => (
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
                      ${formatNumber(row.totalCost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-3 text-[11px] text-slate-500">
            Detail lengkap per lokasi bisa dianalisis lebih dalam di menu{' '}
            <span className="font-semibold">Work Order Routing</span>.
          </p>
        </div>
      </section>
    </div>
  );
}

/* --- small presentational components in the same file --- */

function SmallStat({ label, value, color }) {
  return (
    <div className="flex flex-col rounded-2xl bg-slate-50 px-3 py-2">
      <span className="text-[11px] text-slate-500">{label}</span>
      <span className={`mt-1 text-sm font-semibold ${color}`}>{value}</span>
    </div>
  );
}

function ColorCard({ title, value, period, gradient }) {
  return (
    <div
      className={`relative overflow-hidden rounded-3xl bg-gradient-to-r ${gradient} text-white p-4 shadow-md`}
    >
      <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top,_white,_transparent_60%)]" />
      <div className="relative">
        <p className="text-[11px] uppercase tracking-[0.15em] text-white/80">
          {title}
        </p>
        <p className="mt-2 text-2xl font-semibold">{value}</p>
        <p className="mt-1 text-[11px] text-white/80">{period}</p>
      </div>
    </div>
  );
}
