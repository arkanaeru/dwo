// app/layout.js
import './globals.css';
import Link from 'next/link';
import { Poppins } from 'next/font/google';

// Import font Poppins
const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

export const metadata = {
  title: 'AdventureWorks Dashboard',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${poppins.className} min-h-screen bg-slate-100 text-slate-900`}
      >
        <div className="flex min-h-screen">
          {/* SIDEBAR */}
          <aside className="w-64 bg-slate-900 text-slate-100 flex flex-col shadow-xl">
            <div className="px-5 py-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-xl bg-emerald-500 flex items-center justify-center text-sm font-bold">
                  AW
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                    AdventureWorks
                  </p>
                  <p className="text-sm font-semibold">DWH Dashboard</p>
                </div>
              </div>
            </div>

            <nav className="flex-1 px-3 py-4 space-y-1 text-sm">
              <SidebarLink href="/" label="Dashboard Utama" icon="📊" />
              <SidebarLink href="/sales" label="Sales" icon="💰" />
              <SidebarLink href="/workorder" label="Work Order" icon="⚙️" />
              <SidebarLink
                href="/workorderrouting"
                label="Work Order Routing"
                icon="🏭"
              />
            </nav>

            <div className="px-4 py-3 border-t border-slate-800 text-[11px] text-slate-400">
              <p>Powered by AdventureWorks DWH</p>
            </div>
          </aside>

          {/* MAIN CONTENT */}
          <main className="flex-1 p-6 md:p-8">
            <div className="max-w-6xl mx-auto">{children}</div>
          </main>
        </div>
      </body>
    </html>
  );
}

// Komponen kecil buat sidebar item
function SidebarLink({ href, label, icon }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-800 hover:text-white transition-colors"
    >
      <span className="text-base">{icon}</span>
      <span>{label}</span>
    </Link>
  );
}
