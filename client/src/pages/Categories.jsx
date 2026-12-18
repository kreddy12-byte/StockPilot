import { useEffect, useState } from "react";
import { api } from "../api/client.js";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import EmptyState from "../components/EmptyState.jsx";
import Alert from "../components/ui/Alert.jsx";
import { Button } from "../components/ui/Button.jsx";
import Field, { controlProps } from "../components/ui/Field.jsx";
import { LoadingStatus, Skeleton } from "../components/ui/Skeleton.jsx";
import { categoryNameError, descriptionError } from "../lib/formRules.js";

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [editingId, setEditingId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const result = await api("/api/categories");
      setCategories(result.categories);
    } catch (err) {
      setError(err.message || "Categories could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function resetForm() {
    setEditingId("");
    setName("");
    setDescription("");
    setFieldErrors({});
  }

  function validate() {
    const next = {
      name: categoryNameError(name),
      description: descriptionError(description),
    };
    setFieldErrors(next);
    return !next.name && !next.description;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!validate()) return;
    setSaving(true);
    const payload = { name, description };
    try {
      if (editingId) {
        await api(`/api/categories/${editingId}`, { method: "PATCH", body: JSON.stringify(payload) });
      } else {
        await api("/api/categories", { method: "POST", body: JSON.stringify(payload) });
      }
      resetForm();
      setNotice("Category saved.");
      await load();
    } catch (err) {
      setError(err.message || "The category could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(category) {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await api(`/api/categories/${category.id}`, { method: "DELETE" });
      setPendingDelete(null);
      if (editingId === category.id) resetForm();
      await load();
    } catch (err) {
      setError(err.message || "The category could not be deleted.");
      setPendingDelete(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
      <form onSubmit={handleSubmit} noValidate className="h-fit space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-base font-semibold text-navy">{editingId ? "Edit category" : "New category"}</h2>
        {notice ? <Alert tone="success">{notice}</Alert> : null}
        {error ? <Alert>{error}</Alert> : null}
        <Field id="category-name" label="Name" hint="2 to 60 characters. Capitalization is kept." error={fieldErrors.name}>
          <input
            {...controlProps("category-name", { hint: true, error: fieldErrors.name })}
            value={name}
            maxLength={60}
            onChange={(event) => {
              setName(event.target.value);
              setFieldErrors((current) => ({ ...current, name: "" }));
            }}
          />
        </Field>
        <Field id="category-description" label="Description" hint="Optional. 200 characters or fewer." error={fieldErrors.description}>
          <textarea
            {...controlProps("category-description", { hint: true, error: fieldErrors.description })}
            rows={3}
            value={description}
            maxLength={200}
            onChange={(event) => {
              setDescription(event.target.value);
              setFieldErrors((current) => ({ ...current, description: "" }));
            }}
          />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
          {editingId ? (
            <Button variant="secondary" onClick={resetForm}>
              Cancel
            </Button>
          ) : null}
        </div>
      </form>

      <div>
        {loading && categories.length === 0 ? (
          <LoadingStatus label="Loading categories">
            <div className="space-y-3">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
          </LoadingStatus>
        ) : null}
        {!loading && categories.length === 0 ? <EmptyState title="No categories" message="Add a category before you create products." /> : null}
        {categories.length > 0 ? (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full text-left text-sm">
              <caption className="sr-only">Categories</caption>
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Name</th>
                  <th scope="col" className="px-4 py-3 font-medium">Description</th>
                  <th scope="col" className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((category) => (
                  <tr key={category.id} className={`border-t border-slate-100 ${editingId === category.id ? "bg-blue-50" : ""}`}>
                    <td className="px-4 py-3 font-medium text-slate-900">{category.name}</td>
                    <td className="px-4 py-3 text-slate-600">{category.description || "—"}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <Button
                          variant="secondary"
                          onClick={() => {
                            setEditingId(category.id);
                            setName(category.name);
                            setDescription(category.description || "");
                            setFieldErrors({});
                            setNotice("");
                          }}
                        >
                          Edit
                        </Button>
                        <Button variant="dangerQuiet" onClick={() => setPendingDelete(category)}>
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>

      {pendingDelete ? (
        <ConfirmDialog
          title="Delete this category?"
          body="Categories that still have products cannot be deleted. Products will not be removed."
          confirmLabel="Delete category"
          busy={saving}
          onConfirm={() => remove(pendingDelete)}
          onClose={() => setPendingDelete(null)}
        />
      ) : null}
    </div>
  );
}
