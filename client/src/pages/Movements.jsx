import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api/client.js";
import EmptyState from "../components/EmptyState.jsx";
import Alert from "../components/ui/Alert.jsx";
import Badge from "../components/ui/Badge.jsx";
import Field, { controlProps } from "../components/ui/Field.jsx";
import Pagination from "../components/ui/Pagination.jsx";
import { LoadingStatus, Skeleton } from "../components/ui/Skeleton.jsx";
import { formatDateTime } from "../lib/format.js";

export default function Movements() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [products, setProducts] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const type = params.get("type") || "";
  const productId = params.get("productId") || "";
  const page = params.get("page") || "1";

  useEffect(() => {
    let active = true;
    api("/api/products?limit=100&sort=name")
      .then((result) => {
        if (active) setProducts(result.products);
      })
      .catch(() => {
        if (active) setProducts([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams({ page });
    if (type) query.set("type", type);
    if (productId) query.set("productId", productId);
    setLoading(true);
    setError("");
    api(`/api/movements?${query.toString()}`)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (active) setError(err.message || "Movements could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [type, productId, page]);

  function update(next) {
    setParams((current) => {
      const merged = {
        type: current.get("type") || "",
        productId: current.get("productId") || "",
        page: current.get("page") || "1",
        ...next,
      };
      const clean = {};
      for (const [key, value] of Object.entries(merged)) {
        if (value && !(key === "page" && value === "1")) clean[key] = value;
      }
      return clean;
    });
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;
  const knownProduct = products.find((product) => product.id === productId);
  const filteredLabel = knownProduct
    ? `${knownProduct.sku} — ${knownProduct.name}`
    : data?.movements?.[0]
      ? `${data.movements[0].productSku} — ${data.movements[0].productName}`
      : "Selected product";

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="movement-type" label="Type">
          <select {...controlProps("movement-type")} value={type} onChange={(event) => update({ type: event.target.value, page: "1" })}>
            <option value="">All types</option>
            <option value="in">Stock in</option>
            <option value="out">Stock out</option>
          </select>
        </Field>
        <Field id="movement-product" label="Product">
          <select {...controlProps("movement-product")} value={productId} onChange={(event) => update({ productId: event.target.value, page: "1" })}>
            <option value="">All products</option>
            {productId && !knownProduct ? <option value={productId}>{filteredLabel}</option> : null}
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.sku} — {product.name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {error ? <Alert>{error}</Alert> : null}
      {loading && !data ? <MovementSkeleton /> : null}
      {data && data.movements.length === 0 ? (
        <EmptyState title="No movements" message="Stock changes, including ones for deleted products, are listed here." />
      ) : null}

      {data && data.movements.length > 0 ? (
        <>
          <ul className="space-y-3 md:hidden">
            {data.movements.map((row) => (
              <li key={row.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-navy">{row.productName}</p>
                    <p className="text-xs text-slate-500">{row.productSku}</p>
                  </div>
                  <Badge kind={row.type === "in" ? "stockIn" : "stockOut"} />
                </div>
                <p className="mt-2 text-xs text-slate-500" title={new Date(row.createdAt).toLocaleString()}>
                  {formatDateTime(row.createdAt)}
                </p>
                <dl className="mt-3 grid grid-cols-3 gap-3 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500">Qty</dt>
                    <dd className="font-medium text-slate-800">{row.quantity}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Before</dt>
                    <dd className="font-medium text-slate-800">{row.previousStock}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">After</dt>
                    <dd className="font-medium text-slate-800">{row.updatedStock}</dd>
                  </div>
                </dl>
                <p className="mt-3 text-sm text-slate-600">{row.note || "No note"}</p>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm md:block">
            <table className="min-w-full text-left text-sm">
              <caption className="sr-only">Stock movements</caption>
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">When</th>
                  <th scope="col" className="px-4 py-3 font-medium">Product</th>
                  <th scope="col" className="px-4 py-3 font-medium">Type</th>
                  <th scope="col" className="px-4 py-3 font-medium">Qty</th>
                  <th scope="col" className="px-4 py-3 font-medium">Before</th>
                  <th scope="col" className="px-4 py-3 font-medium">After</th>
                  <th scope="col" className="px-4 py-3 font-medium">Note</th>
                </tr>
              </thead>
              <tbody>
                {data.movements.map((row) => (
                  <tr key={row.id} className="border-t border-slate-100">
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600" title={new Date(row.createdAt).toLocaleString()}>
                      {formatDateTime(row.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{row.productName}</p>
                      <p className="text-xs text-slate-500">{row.productSku}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge kind={row.type === "in" ? "stockIn" : "stockOut"} />
                    </td>
                    <td className="px-4 py-3 text-slate-700">{row.quantity}</td>
                    <td className="px-4 py-3 text-slate-700">{row.previousStock}</td>
                    <td className="px-4 py-3 text-slate-700">{row.updatedStock}</td>
                    <td className="px-4 py-3 text-slate-600">{row.note || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      {data ? (
        <Pagination
          page={page}
          totalPages={totalPages}
          summary={`${data.total} ${data.total === 1 ? "movement" : "movements"}`}
          onPage={(nextPage) => update({ page: nextPage })}
        />
      ) : null}
    </div>
  );
}

function MovementSkeleton() {
  return (
    <LoadingStatus label="Loading movements">
      <div className="space-y-3">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-14" />
        ))}
      </div>
    </LoadingStatus>
  );
}
