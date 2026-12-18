import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client.js";
import Alert from "../components/ui/Alert.jsx";
import { Button, ButtonLink, textLinkClass } from "../components/ui/Button.jsx";
import Field, { controlProps } from "../components/ui/Field.jsx";
import { LoadingStatus, Skeleton } from "../components/ui/Skeleton.jsx";
import {
  priceError,
  productNameError,
  skuError,
  supplierError,
  wholeNumberError,
} from "../lib/formRules.js";

const quantityMessage = "Quantity must be an integer from 0 to 1000000.";
const reorderMessage = "Reorder level must be an integer from 0 to 1000000.";

export default function ProductForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState({
    sku: "",
    name: "",
    categoryId: "",
    supplierName: "",
    price: "",
    quantity: "0",
    reorderLevel: "0",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const categoryResult = await api("/api/categories");
        if (!active) return;
        setCategories(categoryResult.categories);
        if (id) {
          const productResult = await api(`/api/products/${id}`);
          const product = productResult.product;
          if (!active) return;
          setForm({
            sku: product.sku,
            name: product.name,
            categoryId: product.category?.id || "",
            supplierName: product.supplierName || "",
            price: String(product.price),
            quantity: String(product.quantity),
            reorderLevel: String(product.reorderLevel),
          });
        }
      } catch (err) {
        if (active) setError(err.message || "The form could not be loaded.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: "" }));
  }

  function validate() {
    const next = {
      sku: skuError(form.sku),
      name: productNameError(form.name),
      categoryId: form.categoryId ? "" : "Choose a category.",
      supplierName: supplierError(form.supplierName),
      price: priceError(form.price),
      reorderLevel: wholeNumberError(form.reorderLevel, 0, 1000000, reorderMessage),
    };
    if (!editing) next.quantity = wholeNumberError(form.quantity, 0, 1000000, quantityMessage);
    setFieldErrors(next);
    return Object.values(next).every((message) => !message);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (!validate()) return;
    setSaving(true);
    const payload = {
      sku: form.sku,
      name: form.name,
      categoryId: form.categoryId,
      supplierName: form.supplierName,
      price: Number(form.price),
      reorderLevel: Number(form.reorderLevel),
    };
    if (!editing) payload.quantity = Number(form.quantity);
    try {
      if (editing) {
        await api(`/api/products/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
        navigate(`/products/${id}`, { state: { notice: "Product saved." } });
      } else {
        const result = await api("/api/products", { method: "POST", body: JSON.stringify(payload) });
        navigate(`/products/${result.product.id}`, { state: { notice: "Product saved." } });
      }
    } catch (err) {
      setError(err.message || "The product could not be saved.");
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <LoadingStatus label="Loading form">
        <Skeleton className="h-96" />
      </LoadingStatus>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mx-auto max-w-2xl space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <p className="text-sm text-slate-600">
        {editing
          ? "Quantity stays on the stock page."
          : "Use 0 to create the product without a movement. A larger opening quantity records opening stock."}
      </p>
      {error ? <Alert>{error}</Alert> : null}
      {categories.length === 0 ? (
        <Alert>
          Create a category before adding a product.{" "}
          <Link to="/categories" className={textLinkClass}>
            Go to categories
          </Link>
        </Alert>
      ) : null}
      <Field id="sku" label="SKU" hint="2 to 40 letters, numbers, or hyphens. Stored in uppercase." error={fieldErrors.sku}>
        <input {...controlProps("sku", { hint: true, error: fieldErrors.sku })} value={form.sku} maxLength={40} onChange={(event) => setField("sku", event.target.value)} />
      </Field>
      <Field id="name" label="Name" hint="2 to 120 characters." error={fieldErrors.name}>
        <input {...controlProps("name", { hint: true, error: fieldErrors.name })} value={form.name} maxLength={120} onChange={(event) => setField("name", event.target.value)} />
      </Field>
      <Field id="categoryId" label="Category" error={fieldErrors.categoryId}>
        <select {...controlProps("categoryId", { error: fieldErrors.categoryId })} value={form.categoryId} onChange={(event) => setField("categoryId", event.target.value)}>
          <option value="">Select a category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </Field>
      <Field id="supplierName" label="Supplier" hint="Optional. 120 characters or fewer." error={fieldErrors.supplierName}>
        <input
          {...controlProps("supplierName", { hint: true, error: fieldErrors.supplierName })}
          value={form.supplierName}
          maxLength={120}
          onChange={(event) => setField("supplierName", event.target.value)}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="price" label="Price" hint="0 to 999999.99, with at most two decimal places." error={fieldErrors.price}>
          <input
            {...controlProps("price", { hint: true, error: fieldErrors.price })}
            inputMode="decimal"
            value={form.price}
            onChange={(event) => setField("price", event.target.value)}
          />
        </Field>
        <Field id="reorderLevel" label="Reorder level" hint="Whole number from 0 to 1000000." error={fieldErrors.reorderLevel}>
          <input
            {...controlProps("reorderLevel", { hint: true, error: fieldErrors.reorderLevel })}
            inputMode="numeric"
            value={form.reorderLevel}
            onChange={(event) => setField("reorderLevel", event.target.value)}
          />
        </Field>
      </div>
      {editing ? (
        <p className="text-sm text-slate-600">
          Current quantity is {form.quantity}.{" "}
          <Link to={`/stock?product=${id}`} className={textLinkClass}>
            Change it on the stock page
          </Link>
          .
        </p>
      ) : (
        <Field id="quantity" label="Opening quantity" hint="Whole number from 0 to 1000000." error={fieldErrors.quantity}>
          <input
            {...controlProps("quantity", { hint: true, error: fieldErrors.quantity })}
            inputMode="numeric"
            value={form.quantity}
            onChange={(event) => setField("quantity", event.target.value)}
          />
        </Field>
      )}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={saving || categories.length === 0}>
          {saving ? "Saving…" : "Save product"}
        </Button>
        <ButtonLink to={editing ? `/products/${id}` : "/products"} variant="secondary">
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}
