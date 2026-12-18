import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api/client.js";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Alert from "../components/ui/Alert.jsx";
import Badge from "../components/ui/Badge.jsx";
import Button from "../components/ui/Button.jsx";
import Field, { controlProps } from "../components/ui/Field.jsx";
import { LoadingStatus, Skeleton } from "../components/ui/Skeleton.jsx";
import { noteError, parseWhole, wholeNumberError } from "../lib/formRules.js";
import { stockStatus } from "../lib/stockStatus.js";

const quantityMessage = "Quantity must be an integer from 1 to 1000000.";

export default function Stock() {
  const [params] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState("");
  const [type, setType] = useState("in");
  const [quantity, setQuantity] = useState("1");
  const [note, setNote] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    let active = true;
    const preset = params.get("product") || "";
    async function load() {
      try {
        const data = await api("/api/products?limit=100&sort=name");
        if (!active) return;
        let items = data.products;
        if (preset && !items.some((item) => item.id === preset)) {
          try {
            const one = await api(`/api/products/${preset}`);
            items = [one.product, ...items];
          } catch {
            // The requested product is not available to this account.
          }
        }
        if (!active) return;
        setProducts(items);
        setProductId(items.some((item) => item.id === preset) ? preset : items[0]?.id || "");
      } catch (err) {
        if (active) setError(err.message || "Products could not be loaded.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [params]);

  const selected = products.find((item) => item.id === productId);

  function validate() {
    const next = {
      quantity: wholeNumberError(quantity, 1, 1000000, quantityMessage),
      note: noteError(note),
    };
    setFieldErrors(next);
    return !next.quantity && !next.note;
  }

  async function submit() {
    setSaving(true);
    setError("");
    setResult(null);
    try {
      const data = await api(`/api/products/${productId}/stock-${type}`, {
        method: "POST",
        body: JSON.stringify({ quantity: parseWhole(quantity), note }),
      });
      setResult(data);
      setProducts((current) => current.map((item) => (item.id === data.product.id ? { ...item, quantity: data.product.quantity } : item)));
      setConfirming(false);
    } catch (err) {
      setError(err.message || "The stock change could not be saved.");
      setConfirming(false);
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (!validate()) return;
    if (type === "out") {
      setConfirming(true);
      return;
    }
    void submit();
  }

  if (loading) {
    return (
      <LoadingStatus label="Loading products">
        <Skeleton className="h-80" />
      </LoadingStatus>
    );
  }

  if (products.length === 0) return <EmptyState title="No products" message="Create a product before recording stock." />;

  return (
    <>
      <form onSubmit={handleSubmit} noValidate className="mx-auto max-w-xl space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <p className="text-sm text-slate-600">Stock in adds units. Stock out removes them and stops at zero.</p>
        {error ? <Alert>{error}</Alert> : null}
        {result ? (
          <Alert tone="success">
            {result.movement.productName} is now {result.product.quantity} (was {result.movement.previousStock}).
          </Alert>
        ) : null}
        {selected ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-3">
            <div>
              <p className="text-sm font-medium text-navy">{selected.name}</p>
              <p className="text-xs text-slate-500">{selected.sku}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-navy">{selected.quantity} on hand</span>
              <Badge kind={stockStatus(selected.quantity, selected.reorderLevel)} />
            </div>
          </div>
        ) : null}
        <Field id="stock-product" label="Product">
          <select
            {...controlProps("stock-product")}
            value={productId}
            onChange={(event) => {
              setProductId(event.target.value);
              setResult(null);
              setError("");
            }}
          >
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.sku} — {product.name}
              </option>
            ))}
          </select>
        </Field>
        <fieldset>
          <legend className="text-sm font-medium text-slate-700">Direction</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <DirectionChoice
              label="Stock in"
              checked={type === "in"}
              onChange={() => {
                setType("in");
                setResult(null);
                setError("");
              }}
            />
            <DirectionChoice
              label="Stock out"
              checked={type === "out"}
              onChange={() => {
                setType("out");
                setResult(null);
                setError("");
              }}
            />
          </div>
        </fieldset>
        <Field id="stock-quantity" label="Quantity" hint="Whole number from 1 to 1000000." error={fieldErrors.quantity}>
          <input
            {...controlProps("stock-quantity", { hint: true, error: fieldErrors.quantity })}
            inputMode="numeric"
            value={quantity}
            onChange={(event) => {
              setQuantity(event.target.value);
              setFieldErrors((current) => ({ ...current, quantity: "" }));
            }}
          />
        </Field>
        <Field id="stock-note" label="Note" hint="Optional. 500 characters or fewer." error={fieldErrors.note}>
          <input
            {...controlProps("stock-note", { hint: true, error: fieldErrors.note })}
            value={note}
            maxLength={500}
            onChange={(event) => {
              setNote(event.target.value);
              setFieldErrors((current) => ({ ...current, note: "" }));
            }}
          />
        </Field>
        <Button type="submit" disabled={saving || !productId}>
          {saving ? "Saving…" : "Record movement"}
        </Button>
      </form>
      {confirming && selected ? (
        <ConfirmDialog
          title="Record this stock out?"
          body={`Remove ${parseWhole(quantity)} from ${selected.name}. Stock cannot go below zero.`}
          confirmLabel="Stock out"
          busy={saving}
          onConfirm={submit}
          onClose={() => setConfirming(false)}
        />
      ) : null}
    </>
  );
}

function DirectionChoice({ label, checked, onChange }) {
  return (
    <label
      className={`flex cursor-pointer items-center justify-center rounded-lg border px-3 py-2 text-sm font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand has-[:focus-visible]:ring-offset-2 ${
        checked ? "border-brand bg-blue-50 text-navy" : "border-slate-300 bg-white text-slate-700"
      }`}
    >
      <input type="radio" name="direction" className="sr-only" checked={checked} onChange={onChange} />
      {label}
    </label>
  );
}
