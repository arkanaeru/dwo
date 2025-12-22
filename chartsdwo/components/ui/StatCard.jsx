// components/ui/StatCard.jsx
'use client';

export default function StatCard({ title, value, subtitle }) {
  return (
    <div className="bg-white shadow-sm rounded-xl p-4 border border-slate-100">
      <p className="text-xs uppercase tracking-wide text-slate-500">
        {title}
      </p>
      <p className="mt-2 text-2xl font-semibold text-slate-900">
        {value}
      </p>
      {subtitle && (
        <p className="mt-1 text-xs text-slate-500">
          {subtitle}
        </p>
      )}
    </div>
  );
}
