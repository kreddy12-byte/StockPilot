export function stockStatus(quantity, reorderLevel) {
  const qty = Number(quantity);
  const reorder = Number(reorderLevel);
  if (!Number.isFinite(qty) || qty <= 0) return "out";
  if (qty <= reorder) return "low";
  return "in";
}
