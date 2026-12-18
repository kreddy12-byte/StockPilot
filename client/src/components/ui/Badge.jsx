const styles = {
  in: "bg-emerald-50 text-emerald-800",
  low: "bg-amber-50 text-amber-900",
  out: "bg-red-50 text-red-800",
  stockIn: "bg-emerald-50 text-emerald-800",
  stockOut: "bg-slate-100 text-slate-700",
};

const labels = {
  in: "In stock",
  low: "Low stock",
  out: "Out of stock",
  stockIn: "Stock in",
  stockOut: "Stock out",
};

export default function Badge({ kind, children }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[kind]}`}>
      {children || labels[kind]}
    </span>
  );
}
