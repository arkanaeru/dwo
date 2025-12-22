'use client';

function formatNumber(num) {
  return new Intl.NumberFormat('id-ID').format(num);
}

export default function ProductVolumeTable({ data, onSelect, selectedId }) {
  if (!data || data.length === 0) return null;

  // Cari nilai max untuk skala progress bar background
  const maxVal = Math.max(...data.map(d => d.totalOrderQty));

  return (
    <div className="overflow-y-auto max-h-80 pr-2 space-y-2">
      {data.map((item) => {
        const percent = (item.totalOrderQty / maxVal) * 100;
        const isSelected = selectedId === item.ProductKey;

        return (
          <div 
            key={item.ProductKey}
            onClick={() => onSelect(item)}
            className={`
              relative group cursor-pointer rounded-lg border p-3 transition-all
              ${isSelected ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500' : 'border-slate-100 hover:border-indigo-300 hover:bg-slate-50'}
            `}
          >
            {/* Background Bar Visual */}
            <div 
              className="absolute left-0 top-0 bottom-0 bg-slate-100 rounded-l-lg opacity-0 group-hover:opacity-30 transition-all" 
              style={{ width: `${percent}%`, zIndex: 0 }} 
            />

            <div className="relative z-10 flex justify-between items-center">
              <div>
                <p className="text-xs font-semibold text-slate-700">{item.ProductName}</p>
                <p className="text-[10px] text-slate-500">ID: {item.ProductKey}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-slate-900">{formatNumber(item.totalOrderQty)}</p>
                <p className="text-[10px] text-slate-400">Unit</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}