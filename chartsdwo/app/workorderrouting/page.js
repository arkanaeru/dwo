// app/workorderrouting/page.js
import { fetchApi } from '@/lib/api';

export default async function WorkorderRoutingPage() {
  const data = await fetchApi('/api/workorderrouting/cost-by-location');

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold mb-4">Work Order Routing</h2>

      <section className="bg-white shadow rounded p-4">
        <h3 className="text-lg font-semibold mb-2">
          Biaya & Jam Kerja per Lokasi
        </h3>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b">
                <th className="text-left p-2">Location</th>
                <th className="text-right p-2">Total Hours</th>
                <th className="text-right p-2">Total Cost</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={row.LocationKey} className="border-b last:border-0">
                  <td className="p-2">{row.LocationName}</td>
                  <td className="p-2 text-right">{row.totalHours}</td>
                  <td className="p-2 text-right">
                    {Number(row.totalCost).toLocaleString('en-US')}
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
