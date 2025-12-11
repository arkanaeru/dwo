// components/MondrianFrame.jsx
'use client';

export default function MondrianFrame({ query = 'factsales' }) {
  const src = `http://localhost:8080/mondrian/testpage.jsp?query=${encodeURIComponent(
    query
  )}`;

  return (
    <div className="w-full h-[600px] rounded-xl border border-slate-200 overflow-hidden bg-white">
      <iframe
        src={src}
        className="w-full h-full"
        style={{ border: 'none' }}
        title="Mondrian OLAP - ADVFACT"
      />
    </div>
  );
}
