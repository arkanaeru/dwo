// app/workorder/page.js
import { fetchApi } from '@/lib/api';

export default async function WorkorderPage() {
  const scrap = await fetchApi('/api/workorder/scrap-summary');

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold mb-4">Work Order</h2>

      <section className="bg-white shadow rounded p-4">
        <h3 className="text-lg font-semibold mb-2">
          Scrap Summary (Qty & Cost)
        </h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left p-2">Product</th>
                <th className="text-left p-2">Reason</th>
                <th className="text-right p-2">Scrap Qty</th>
                <th className="text-right p-2">Scrap Cost</th>
              </tr>
            </thead>
            <tbody>
              {scrap.map((row, i) => (
                <tr key={i} className="border-b last:border-0">
                  <td className="p-2">{row.ProductName}</td>
                  <td className="p-2">{row.ScrapReasonName || '-'}</td>
                  <td className="p-2 text-right">{row.scrapQty}</td>
                  <td className="p-2 text-right">
                    {Number(row.scrapCost).toLocaleString('en-US')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
