import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useSubmitVendorApplication, useVendorApplication } from "../hooks/useVendorApplication";
import type { VendorApplicationInput } from "../types/vendor";
import { apiErrorMessage, normalizeApiError } from "../utils/apiError";

const schema = z.object({
  storeName: z.string().trim().min(1, "Store name is required").max(150),
  description: z.string().trim().max(2000).optional(),
  phone: z.string().trim().max(30)
    .refine((value) => !value || /^\+?[0-9][0-9 ()-]{6,19}$/.test(value), "Enter a valid phone number")
    .optional(),
});

export default function VendorApplicationPage() {
  const application = useVendorApplication();
  const submit = useSubmitVendorApplication();
  const form = useForm<VendorApplicationInput>({
    resolver: zodResolver(schema),
    defaultValues: { storeName: "", description: "", phone: "" },
  });
  const responseStatus = (application.error as { response?: { status?: number } } | null)?.response?.status;
  const missingApplication = application.isError
    && (responseStatus === 404 || normalizeApiError(application.error).status === 404);

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <p className="font-semibold text-brand-700">Sell on MarketHub</p>
      <h1 className="text-3xl font-bold">Vendor application</h1>
      <p className="mt-2 text-slate-600">Submit your store details for administrator review.</p>

      {application.isLoading && <p className="mt-8">Loading application…</p>}
      {application.data && (
        <section className="mt-8 rounded-xl border bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">{application.data.storeName}</h2>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold">
              {application.data.status}
            </span>
          </div>
          <p className="mt-3 text-slate-600">{application.data.description || "No description provided."}</p>
          {application.data.phone && <p className="mt-2 text-sm">{application.data.phone}</p>}
          {application.data.status === "APPROVED" && (
            <p className="mt-4 rounded bg-emerald-50 p-3 text-emerald-800">
              Your store is approved. Sign out and sign in again to open the vendor dashboard.
            </p>
          )}
          {application.data.status === "REJECTED" && (
            <p className="mt-4 rounded bg-red-50 p-3 text-red-800">
              This application was rejected. Contact the administrator if the decision needs review.
            </p>
          )}
        </section>
      )}

      {application.isError && !missingApplication && (
        <p className="mt-8 rounded bg-red-50 p-3 text-red-700" role="alert">
          {apiErrorMessage(application.error, "Could not load your vendor application")}
        </p>
      )}

      {missingApplication && (
        <form className="mt-8 space-y-5 rounded-xl border bg-white p-6" onSubmit={form.handleSubmit((input) => submit.mutate(input))} noValidate>
          <label className="block font-medium">
            Store name
            <input className="mt-1 w-full rounded border p-2" {...form.register("storeName")} />
            {form.formState.errors.storeName && <span className="block text-sm text-red-700">{form.formState.errors.storeName.message}</span>}
          </label>
          <label className="block font-medium">
            Description
            <textarea className="mt-1 min-h-32 w-full rounded border p-2" {...form.register("description")} />
            {form.formState.errors.description && <span className="block text-sm text-red-700">{form.formState.errors.description.message}</span>}
          </label>
          <label className="block font-medium">
            Store phone
            <input className="mt-1 w-full rounded border p-2" {...form.register("phone")} />
            {form.formState.errors.phone && <span className="block text-sm text-red-700">{form.formState.errors.phone.message}</span>}
          </label>
          {submit.isError && <p className="rounded bg-red-50 p-3 text-red-700" role="alert">{apiErrorMessage(submit.error, "Could not submit application")}</p>}
          <button className="rounded bg-brand-700 px-5 py-2 font-semibold text-white disabled:opacity-50" disabled={submit.isPending}>
            {submit.isPending ? "Submitting…" : "Submit application"}
          </button>
        </form>
      )}
    </main>
  );
}
