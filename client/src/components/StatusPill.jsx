const pill = "rounded-full px-2.5 py-1 text-xs font-medium";

export default function StatusPill({ health, loading }) {
  const apiUp = Boolean(health?.ok);
  const databaseUp = health?.database === "connected";
  const apiLabel = loading && !health ? "API checking" : apiUp ? "API up" : "API down";
  const databaseLabel = health?.database ? `Database ${health.database}` : "Database unknown";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className={`${pill} ${apiUp ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>{apiLabel}</span>
      <span className={`${pill} ${databaseUp ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>
        {databaseLabel}
      </span>
    </div>
  );
}
