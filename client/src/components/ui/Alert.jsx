export default function Alert({ tone = "error", children }) {
  const styles =
    tone === "success"
      ? "border border-emerald-200 bg-emerald-50 text-emerald-900"
      : "border border-red-200 bg-red-50 text-red-800";
  return (
    <p role={tone === "success" ? "status" : "alert"} className={`rounded-lg px-3 py-2 text-sm ${styles}`}>
      {children}
    </p>
  );
}
