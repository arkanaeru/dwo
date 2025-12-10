// app/sales/page.js
import { fetchApi } from '@/lib/api';
import RevenueMarginLineChart from '@/components/charts/RevenueMarginLineChart';
import ProductMarginBarChart from '@/components/charts/ProductMarginBarChart';

async function getData() {
  const [growth, marginProducts] = await Promise.all([
    fetchApi('/sales/growth-margin?year=2013'),
    fetchApi('/sales/margin-by-product?limit=10'),
  ]);

  return { growth, marginProducts };
}

export default async function SalesPage() {
  const { growth, marginProducts } = await getData();

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold mb-2 text-slate-900">
        Sales Dashboard
      </h2>
      <p className="text-sm text-slate-500 mb-4">
        Analisis pertumbuhan penjualan, margin, dan kontribusi product.
      </p>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <RevenueMarginLineChart data={growth} />
        <ProductMarginBarChart data={marginProducts} />
      </div>
    </div>
  );
}
