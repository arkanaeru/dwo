'use client';

function formatNumber(value) {
  if (value == null) return '-';
  return Number(value).toLocaleString('id-ID');
}

export default function ProductVolumeTable({ data = [] }) {
  const rows = Array.isArray(data) ? data : [];

  if (!rows.length) {
    return <p className="text-xs text-slate-500">Tidak ada data product volume.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b bg-slate-50">
            <th className="text-left p-2 font-semibold text-slate-600">Product</th>
            <th className="text-right p-2 font-semibold text-slate-600">Order Qty</th>
            <th className="text-right p-2 font-semibold text-slate-600">Scrapped Qty</th>
            <th className="text-right p-2 font-semibold text-slate-600">Scrap Rate</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const order = Number(r.totalOrderQty || 0);
            const scrap = Number(r.totalScrapped || 0);
            const rate = order > 0 ? (scrap / order) * 100 : 0;

            return (
              <tr key={r.ProductKey} className="border-b last:border-0 hover:bg-slate-50">
                <td className="p-2">
                  <div className="font-medium text-slate-800">{r.ProductName}</div>
                  <div className="text-[11px] text-slate-400">ProductKey: {r.ProductKey}</div>
                </td>
                <td className="p-2 text-right">{formatNumber(order)}</td>
                <td className="p-2 text-right">{formatNumber(scrap)}</td>
                <td className="p-2 text-right">{rate.toFixed(1)}%</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
