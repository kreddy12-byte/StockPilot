import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api/client.js";
import StatusPill from "../components/StatusPill.jsx";
import Alert from "../components/ui/Alert.jsx";
import Badge from "../components/ui/Badge.jsx";
import { textLinkClass } from "../components/ui/Button.jsx";
import { LoadingStatus, Skeleton } from "../components/ui/Skeleton.jsx";
import { formatDateTime, formatMoney } from "../lib/format.js";

export default function Home() {
  const [dashboard, setDashboard] = useState(null);
  const [health, setHealth] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const [dashboardResult, healthResult] = await Promise.allSettled([api("/api/dashboard"), api("/api/health")]);
    if (dashboardResult.status === "fulfilled") setDashboard(dashboardResult.value);
    else setError(dashboardResult.reason?.message || "The dashboard could not be loaded.");
    if (healthResult.status === "fulfilled") setHealth(healthResult.value);
    else if (healthResult.reason?.data?.database) setHealth(healthResult.reason.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const totals = dashboard?.totals;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">Figures come from your products and stock movements.</p>
        <StatusPill health={health} loading={loading} />
      </div>

      {error ? <Alert>{error}</Alert> : null}
      {loading && !dashboard ? <DashboardSkeleton /> : null}

      {totals ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi label="Products" value={totals.products} to="/products" />
          <Kpi label="Inventory value" value={formatMoney(totals.inventoryValue)} />
          <Kpi label="Low stock" value={totals.lowStock} to="/products?stock=low" tone={totals.lowStock > 0 ? "low" : ""} />
          <Kpi label="Out of stock" value={totals.outOfStock} to="/products?stock=out" tone={totals.outOfStock > 0 ? "out" : ""} />
        </div>
      ) : null}

      {dashboard ? (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-base font-semibold text-navy">Units by category</h2>
          <p className="mt-1 text-sm text-slate-500">Units on hand</p>
          {dashboard.categories.length === 0 ? (
            <p className="mt-4 text-sm text-slate-600">Add a product to see how stock is spread across categories.</p>
          ) : (
            <CategoryChart categories={dashboard.categories} />
          )}
        </section>
      ) : null}

      {dashboard ? (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-navy">Recent movements</h2>
            <Link to="/movements" className={textLinkClass}>
              View all
            </Link>
          </div>
          {dashboard.recentMovements.length === 0 ? (
            <p className="mt-4 text-sm text-slate-600">Stock in and stock out will show up here.</p>
          ) : (
            <MovementTable rows={dashboard.recentMovements} />
          )}
        </section>
      ) : null}
    </div>
  );
}

function Kpi({ label, value, to, tone = "" }) {
  const valueClass = tone === "low" ? "text-amber-800" : tone === "out" ? "text-red-800" : "text-navy";
  const body = (
    <>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className={`mt-2 text-2xl font-semibold tracking-tight ${valueClass}`}>{value}</p>
    </>
  );
  if (!to) {
    return <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">{body}</div>;
  }
  return (
    <Link
      to={to}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
    >
      {body}
    </Link>
  );
}

function CategoryChart({ categories }) {
  const tilt = categories.length > 5 || categories.some((row) => row.name.length > 16);
  return (
    <div className="mt-4 h-64 sm:h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={categories} margin={{ top: 8, right: 8, left: 0, bottom: tilt ? 16 : 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 12, fill: "#475569" }}
            interval={0}
            angle={tilt ? -20 : 0}
            height={tilt ? 64 : 32}
            textAnchor={tilt ? "end" : "middle"}
            tickFormatter={(value) => (value.length > 18 ? `${value.slice(0, 17)}…` : value)}
          />
          <YAxis allowDecimals={false} width={36} tick={{ fontSize: 12, fill: "#475569" }} />
          <Tooltip formatter={(value) => [value, "Units"]} />
          <Bar dataKey="units" fill="#1D4ED8" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function MovementTable({ rows }) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="min-w-full text-left text-sm">
        <caption className="sr-only">Recent stock movements</caption>
        <thead className="text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th scope="col" className="px-2 py-2 font-medium">When</th>
            <th scope="col" className="px-2 py-2 font-medium">Product</th>
            <th scope="col" className="px-2 py-2 font-medium">Type</th>
            <th scope="col" className="px-2 py-2 font-medium">Qty</th>
            <th scope="col" className="px-2 py-2 font-medium">Stock</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-slate-100">
              <td className="whitespace-nowrap px-2 py-3 text-slate-600" title={new Date(row.createdAt).toLocaleString()}>
                {formatDateTime(row.createdAt)}
              </td>
              <td className="px-2 py-3">
                <p className="font-medium text-slate-900">{row.productName}</p>
                <p className="text-xs text-slate-500">{row.productSku}</p>
              </td>
              <td className="px-2 py-3">
                <Badge kind={row.type === "in" ? "stockIn" : "stockOut"} />
              </td>
              <td className="px-2 py-3 text-slate-700">{row.quantity}</td>
              <td className="whitespace-nowrap px-2 py-3 text-slate-700">
                {row.previousStock} → {row.updatedStock}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <LoadingStatus label="Loading dashboard">
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-72" />
        <Skeleton className="h-48" />
      </div>
    </LoadingStatus>
  );
}
