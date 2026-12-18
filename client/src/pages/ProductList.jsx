import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api/client.js";
import EmptyState from "../components/EmptyState.jsx";
import Alert from "../components/ui/Alert.jsx";
import Badge from "../components/ui/Badge.jsx";
import { ButtonLink, textLinkClass } from "../components/ui/Button.jsx";
import Field, { controlProps } from "../components/ui/Field.jsx";
import Pagination from "../components/ui/Pagination.jsx";
import { LoadingStatus, Skeleton } from "../components/ui/Skeleton.jsx";
import { formatMoney } from "../lib/format.js";
import { stockStatus } from "../lib/stockStatus.js";

export default function ProductList() {
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const q = params.get("q") || "";
  const stock = params.get("stock") || "all";
  const sort = params.get("sort") || "-updatedAt";
  const categoryId = params.get("categoryId") || "";
  const page = params.get("page") || "1";
  const [draft, setDraft] = useState(q);

  useEffect(() => {
    setDraft(q);
  }, [q]);

  useEffect(() => {
    if (draft === q) return undefined;
    const handle = window.setTimeout(() => {
      setParams((current) => {
        const next = new URLSearchParams(current);
        if (draft) next.set("q", draft);
        else next.delete("q");
        next.delete("page");
        return next;
      });
    }, 300);
    return () => window.clearTimeout(handle);
  }, [draft, q, setParams]);

  useEffect(() => {
    let active = true;
    api("/api/categories")
      .then((result) => {
        if (active) setCategories(result.categories);
      })
      .catch(() => {
        if (active) setCategories([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams({ q, stock, sort, page });
    if (categoryId) query.set("categoryId", categoryId);
    setLoading(true);
    setError("");
    api(`/api/products?${query.toString()}`)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((err) => {
        if (active) setError(err.message || "Products could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [q, stock, sort, categoryId, page]);

  function update(next) {
    setParams((current) => {
      const merged = {
        q: current.get("q") || "",
        stock: current.get("stock") || "all",
        sort: current.get("sort") || "-updatedAt",
        categoryId: current.get("categoryId") || "",
        page: current.get("page") || "1",
        ...next,
      };
      const clean = {};
      for (const [key, value] of Object.entries(merged)) {
        if (value && !(key === "stock" && value === "all") && !(key === "sort" && value === "-updatedAt") && !(key === "page" && value === "1")) {
          clean[key] = value;
        }
      }
      return clean;
    });
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <div className="space-y-4">
      <div className="flex">
        <ButtonLink to="/products/new" className="w-full sm:ml-auto sm:w-auto">
          New product
        </ButtonLink>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Field id="product-search" label="Search">
          <input
            {...controlProps("product-search")}
            value={draft}
            maxLength={80}
            placeholder="Name or SKU"
            onChange={(event) => setDraft(event.target.value)}
          />
        </Field>
        <Field id="product-stock" label="Stock">
          <select {...controlProps("product-stock")} value={stock} onChange={(event) => update({ stock: event.target.value, page: "1" })}>
            <option value="all">All stock</option>
            <option value="in">In stock</option>
            <option value="low">Low stock</option>
            <option value="out">Out of stock</option>
          </select>
        </Field>
        <Field id="product-category" label="Category">
          <select
            {...controlProps("product-category")}
            value={categoryId}
            onChange={(event) => update({ categoryId: event.target.value, page: "1" })}
          >
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </Field>
        <Field id="product-sort" label="Sort">
          <select {...controlProps("product-sort")} value={sort} onChange={(event) => update({ sort: event.target.value, page: "1" })}>
            <option value="-updatedAt">Newest</option>
            <option value="name">Name</option>
            <option value="sku">SKU</option>
            <option value="-quantity">Quantity</option>
            <option value="price">Price</option>
          </select>
        </Field>
      </div>

      {error ? <Alert>{error}</Alert> : null}
      {loading && !data ? <ProductSkeleton /> : null}

      {data && data.products.length === 0 ? (
        <EmptyState
          title="No products match"
          message="Create a product or change the filters."
          action={
            <Link to="/products/new" className={textLinkClass}>
              Create a product
            </Link>
          }
        />
      ) : null}

      {data && data.products.length > 0 ? (
        <>
          <ul className="space-y-3 md:hidden">
            {data.products.map((product) => (
              <li key={product.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link to={`/products/${product.id}`} className={textLinkClass}>
                      {product.name}
                    </Link>
                    <p className="mt-1 text-xs text-slate-500">{product.sku}</p>
                  </div>
                  <Badge kind={stockStatus(product.quantity, product.reorderLevel)} />
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-xs text-slate-500">Category</dt>
                    <dd className="font-medium text-slate-800">{product.category?.name || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Price</dt>
                    <dd className="font-medium text-slate-800">{formatMoney(product.price)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Quantity</dt>
                    <dd className="font-medium text-slate-800">{product.quantity}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Reorder</dt>
                    <dd className="font-medium text-slate-800">{product.reorderLevel}</dd>
                  </div>
                </dl>
                <div className="mt-3 flex gap-4">
                  <Link to={`/products/${product.id}/edit`} className={textLinkClass}>
                    Edit
                  </Link>
                  <Link to={`/stock?product=${product.id}`} className={textLinkClass}>
                    Stock
                  </Link>
                </div>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm md:block">
            <table className="min-w-full text-left text-sm">
              <caption className="sr-only">Products</caption>
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">SKU</th>
                  <th scope="col" className="px-4 py-3 font-medium">Name</th>
                  <th scope="col" className="px-4 py-3 font-medium">Category</th>
                  <th scope="col" className="px-4 py-3 font-medium">Price</th>
                  <th scope="col" className="px-4 py-3 font-medium">Quantity</th>
                  <th scope="col" className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.products.map((product) => (
                  <tr key={product.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-700">{product.sku}</td>
                    <td className="px-4 py-3">
                      <Link to={`/products/${product.id}`} className={textLinkClass}>
                        {product.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{product.category?.name || "—"}</td>
                    <td className="px-4 py-3 text-slate-700">{formatMoney(product.price)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-slate-800">{product.quantity}</span>
                        <Badge kind={stockStatus(product.quantity, product.reorderLevel)} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">Reorder {product.reorderLevel}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-3">
                        <Link to={`/products/${product.id}/edit`} className={textLinkClass}>
                          Edit
                        </Link>
                        <Link to={`/stock?product=${product.id}`} className={textLinkClass}>
                          Stock
                        </Link>
                      </div>
                    </td>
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
          summary={`${data.total} ${data.total === 1 ? "product" : "products"}`}
          onPage={(nextPage) => update({ page: nextPage })}
        />
      ) : null}
    </div>
  );
}

function ProductSkeleton() {
  return (
    <LoadingStatus label="Loading products">
      <div className="space-y-3">
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-14" />
        ))}
      </div>
    </LoadingStatus>
  );
}
