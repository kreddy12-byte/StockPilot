import { Boxes } from "lucide-react";

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand text-white">
            <Boxes size={20} />
          </span>
          <div>
            <p className="text-base font-semibold tracking-tight text-navy">StockPilot</p>
            <p className="text-xs text-slate-500">Inventory</p>
          </div>
        </div>
        <h1 className="text-2xl font-semibold text-navy">{title}</h1>
        <p className="mt-1 text-sm text-slate-600">{subtitle}</p>
        <div className="mt-6">{children}</div>
        <div className="mt-6 text-sm text-slate-600">{footer}</div>
      </div>
    </div>
  );
}
