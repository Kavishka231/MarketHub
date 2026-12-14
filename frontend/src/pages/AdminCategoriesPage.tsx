import { useState, type FormEvent } from "react";
import { AdminEmpty, AdminError, AdminLoading } from "../components/admin/AdminState";
import { useAdminCategories, useCreateAdminCategory, useSetAdminCategoryActive, useUpdateAdminCategory } from "../hooks/useAdminCategories";
import type { AdminCategory } from "../types/admin";
import { apiErrorMessage } from "../utils/apiError";

export default function AdminCategoriesPage() {
  const categories = useAdminCategories();
  const create = useCreateAdminCategory();
  const update = useUpdateAdminCategory();
  const setActive = useSetAdminCategoryActive();
  const [editing, setEditing] = useState<AdminCategory>();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  function resetForm() {
    setEditing(undefined);
    setName("");
    setDescription("");
  }

  function edit(category: AdminCategory) {
    setEditing(category);
    setName(category.name);
    setDescription(category.description ?? "");
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const input = { name: name.trim(), description: description.trim() || undefined };
    if (!input.name) return;
    const options = { onSuccess: resetForm };
    if (editing) update.mutate({ id: editing.id, input }, options);
    else create.mutate(input, options);
  }

  const mutationError = create.error ?? update.error ?? setActive.error;
  const busy = create.isPending || update.isPending;

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-3xl font-bold">Category management</h1>
      <p className="mt-2 text-slate-600">Create categories and control which ones are available in the marketplace.</p>

      {mutationError && <div className="mt-6"><AdminError message={apiErrorMessage(mutationError, "Could not save the category")} /></div>}

      <div className="mt-8 grid gap-8 lg:grid-cols-[340px_1fr]">
        <form className="h-fit space-y-4 rounded-xl border bg-white p-6" onSubmit={submit}>
          <h2 className="text-xl font-bold">{editing ? "Edit category" : "New category"}</h2>
          <label className="block font-medium">
            Name
            <input className="mt-1 w-full rounded border p-2" maxLength={120} required value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <label className="block font-medium">
            Description
            <textarea className="mt-1 min-h-28 w-full rounded border p-2" maxLength={1000} value={description} onChange={(event) => setDescription(event.target.value)} />
          </label>
          <div className="flex gap-3">
            <button className="rounded bg-brand-700 px-4 py-2 font-semibold text-white disabled:opacity-50" disabled={busy}>
              {busy ? "Saving…" : editing ? "Update category" : "Create category"}
            </button>
            {editing && <button className="rounded border px-4 py-2" type="button" onClick={resetForm}>Cancel</button>}
          </div>
        </form>

        <section>
          {categories.isLoading ? <AdminLoading label="Loading categories" />
            : categories.isError ? <AdminError message={apiErrorMessage(categories.error, "Could not load categories")} />
              : categories.data!.length === 0 ? <AdminEmpty message="No categories have been created." />
                : <div className="space-y-4">{categories.data!.map((category) => (
                  <article className="rounded-xl border bg-white p-5" key={category.id}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h2 className="text-xl font-bold">{category.name}</h2>
                        <p className="text-sm text-slate-500">{category.slug}</p>
                        <p className="mt-2 text-slate-600">{category.description || "No description provided."}</p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-sm font-semibold ${category.active ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-700"}`}>
                        {category.active ? "Active" : "Inactive"}
                      </span>
                    </div>
                    <div className="mt-4 flex gap-4 text-sm">
                      <button className="font-semibold text-brand-700 underline" onClick={() => edit(category)}>Edit</button>
                      <button className="font-semibold text-brand-700 underline" disabled={setActive.isPending} onClick={() => setActive.mutate({ id: category.id, active: !category.active })}>
                        {category.active ? "Deactivate" : "Activate"}
                      </button>
                    </div>
                  </article>
                ))}</div>}
        </section>
      </div>
    </main>
  );
}
