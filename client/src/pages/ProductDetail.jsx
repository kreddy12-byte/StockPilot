import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client.js";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import Alert from "../components/ui/Alert.jsx";
import Badge from "../components/ui/Badge.jsx";
import { Button, ButtonLink, textLinkClass } from "../components/ui/Button.jsx";
import { LoadingStatus, Skeleton } from "../components/ui/Skeleton.jsx";
import { formatMoney } from "../lib/format.js";
import { stockStatus } from "../lib/stockStatus.js";

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [notice] = useState(() => (typeof location.state?.notice === "string" ? location.state.notice : ""));
  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (location.state?.notice) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    let active = true;
    api(`/api/products/${id}`)
      .then((result) => {
        if (active) setProduct(result.product);
      })
      .catch((err) => {
        if (active) setError(err.message || "Product could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  async function remove() {
    setDeleting(true);
    try {
      await api(`/api/products/${id}`, { method: "DELETE" });
      navigate("/products");
    } catch (err) {
      setError(err.message || "Product could not be deleted.");
      setDeleting(false);
      setConfirming(false);
    }
  }

  if (loading) {
    return (
      <LoadingStatus label="Loading product">
        <Skeleton className="h-64" />
      </LoadingStatus>
    );
  }

  if (!product) {
    return (
      <div className="space-y-3">
        <Alert>{error || "Product not found."}</Alert>
        <Link to="/products" className={textLinkClass}>
          Back to products
        </Link>
      </div>
    );
  }

  const status = stockStatus(product.quantity, product.reorderLevel);
  const rows = [
    ["Category", product.category?.name || "—"],
    ["Supplier", product.supplierName || "—"],
    ["Price", formatMoney(product.price)],
    ["Quantity", String(product.quantity)],
    ["Reorder level", String(product.reorderLevel)],
    ["Line value", formatMoney(product.price * product.quantity)],
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {notice ? <Alert tone="success">{notice}</Alert> : null}
      {error ? <Alert>{error}</Alert> : null}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold text-navy">{product.name}</h2>
              <Badge kind={status} />
            </div>
            <p className="mt-1 text-sm text-slate-500">{product.sku}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ButtonLink to={`/products/${id}/edit`} variant="secondary">
              Edit
            </ButtonLink>
            <ButtonLink to={`/stock?product=${id}`}>Adjust stock</ButtonLink>
            <Button variant="dangerQuiet" onClick={() => setConfirming(true)}>
              Delete
            </Button>
          </div>
        </div>
        <p className="mt-3 text-sm text-slate-600">Stock history is kept if this product is deleted.</p>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
              <dd className="mt-1 text-sm font-medium text-slate-900">{value}</dd>
            </div>
          ))}
        </dl>
        <ButtonLink to={`/movements?productId=${id}`} variant="secondary" className="mt-6">
          View movements
        </ButtonLink>
      </div>
      {confirming ? (
        <ConfirmDialog
          title="Delete this product?"
          body="The product record will be removed. Existing stock movements stay in history with the product name and SKU."
          confirmLabel="Delete product"
          busy={deleting}
          onConfirm={remove}
          onClose={() => setConfirming(false)}
        />
      ) : null}
    </div>
  );
}
