import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import AddressForm from "../components/checkout/AddressForm";
import { useAddresses, useCreateAddress, useDeleteAddress, useMakeDefaultAddress, useUpdateAddress } from "../hooks/useCheckout";
import { useCustomerProfile, useUpdateCustomerProfile } from "../hooks/useCustomerProfile";
import type { CustomerProfileRequest } from "../types/customer";
import type { Address, AddressRequest } from "../types/shopping";
import { apiErrorMessage } from "../utils/apiError";

const profileSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(100),
  lastName: z.string().trim().min(1, "Last name is required").max(100),
  phone: z.string().max(30).refine((value) => !value || /^\+?[0-9][0-9 ()-]{6,19}$/.test(value), "Enter a valid phone number"),
});

function addressValues(address: Address): AddressRequest {
  return { fullName: address.fullName, phone: address.phone, addressLine1: address.addressLine1, addressLine2: address.addressLine2 ?? "", city: address.city, district: address.district, postalCode: address.postalCode ?? "", defaultAddress: address.defaultAddress };
}

export default function CustomerProfilePage() {
  const profile = useCustomerProfile(), addresses = useAddresses(), updateProfile = useUpdateCustomerProfile();
  const createAddress = useCreateAddress(), updateAddress = useUpdateAddress(), deleteAddress = useDeleteAddress(), makeDefault = useMakeDefaultAddress();
  const [adding, setAdding] = useState(false), [editingId, setEditingId] = useState<number>();
  const form = useForm<CustomerProfileRequest>({ resolver: zodResolver(profileSchema), defaultValues: { firstName: "", lastName: "", phone: "" } });
  useEffect(() => { if (profile.data) form.reset({ firstName: profile.data.firstName, lastName: profile.data.lastName, phone: profile.data.phone ?? "" }); }, [form, profile.data]);

  if (profile.isLoading || addresses.isLoading) return <main className="mx-auto max-w-6xl px-6 py-10"><div aria-label="Loading profile" className="h-64 animate-pulse rounded-xl bg-slate-200" /></main>;
  const loadError = profile.error ?? addresses.error;
  if (loadError) return <main className="mx-auto max-w-3xl px-6 py-16 text-center"><h1 className="text-3xl font-bold">Profile unavailable</h1><p className="mt-3 text-red-700" role="alert">{apiErrorMessage(loadError, "Could not load your profile")}</p><button className="mt-4 underline" onClick={() => { profile.refetch(); addresses.refetch(); }}>Try again</button></main>;

  const mutationError = updateProfile.error ?? createAddress.error ?? updateAddress.error ?? deleteAddress.error ?? makeDefault.error;
  function remove(address: Address) { if (window.confirm(`Delete the address for ${address.fullName}?`)) deleteAddress.mutate(address.id); }
  return <main className="mx-auto max-w-6xl px-6 py-10">
    <div><p className="font-semibold text-brand-700">Customer account</p><h1 className="text-3xl font-bold">Profile and addresses</h1><p className="mt-2 text-slate-600">Keep your contact details and delivery addresses up to date.</p></div>
    {mutationError && <p className="mt-6 rounded bg-red-50 p-3 text-red-700" role="alert">{apiErrorMessage(mutationError, "Could not save your changes")}</p>}
    <div className="mt-8 grid gap-8 lg:grid-cols-[360px_1fr]">
      <section className="h-fit rounded-xl border bg-white p-6"><h2 className="text-xl font-bold">Account details</h2><form className="mt-5 space-y-4" onSubmit={form.handleSubmit((input) => updateProfile.mutate(input))} noValidate>
        <label className="block text-sm font-medium">First name<input className="mt-1 w-full rounded border p-2" {...form.register("firstName")} />{form.formState.errors.firstName && <span className="block text-xs text-red-700">{form.formState.errors.firstName.message}</span>}</label>
        <label className="block text-sm font-medium">Last name<input className="mt-1 w-full rounded border p-2" {...form.register("lastName")} />{form.formState.errors.lastName && <span className="block text-xs text-red-700">{form.formState.errors.lastName.message}</span>}</label>
        <label className="block text-sm font-medium">Email<input className="mt-1 w-full rounded border bg-slate-100 p-2 text-slate-600" disabled value={profile.data!.email} /></label><p className="text-xs text-slate-500">Email is your sign-in identity and cannot be changed here.</p>
        <label className="block text-sm font-medium">Phone<input className="mt-1 w-full rounded border p-2" {...form.register("phone")} />{form.formState.errors.phone && <span className="block text-xs text-red-700">{form.formState.errors.phone.message}</span>}</label>
        {updateProfile.isSuccess && <p className="text-sm text-emerald-700" role="status">Profile updated.</p>}<button className="w-full rounded bg-brand-700 px-4 py-2 font-semibold text-white disabled:opacity-50" disabled={updateProfile.isPending}>{updateProfile.isPending ? "Saving..." : "Save profile"}</button>
      </form></section>
      <section id="addresses"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl font-bold">Saved addresses</h2><p className="text-sm text-slate-600">Your default address is selected first during checkout.</p></div><button className="rounded bg-brand-700 px-4 py-2 font-semibold text-white" onClick={() => { setAdding(true); setEditingId(undefined); }}>Add address</button></div>
        {adding && <div className="mt-5 rounded-xl border bg-white p-5"><h3 className="mb-4 text-lg font-bold">New address</h3><AddressForm busy={createAddress.isPending} onCancel={() => setAdding(false)} onSubmit={(input) => createAddress.mutate(input, { onSuccess: () => setAdding(false) })} /></div>}
        <div className="mt-5 space-y-4">{addresses.data?.length ? addresses.data.map((address) => <article className="rounded-xl border bg-white p-5" key={address.id}>{editingId === address.id ? <AddressForm allowDefault={false} busy={updateAddress.isPending} initialValues={addressValues(address)} onCancel={() => setEditingId(undefined)} onSubmit={(input) => updateAddress.mutate({ id: address.id, input }, { onSuccess: () => setEditingId(undefined) })} submitLabel="Update address" /> : <><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-bold">{address.fullName}</h3><p className="mt-1 text-sm text-slate-600">{address.addressLine1}{address.addressLine2 ? `, ${address.addressLine2}` : ""}<br />{address.city}, {address.district}{address.postalCode ? ` ${address.postalCode}` : ""}<br />{address.phone}</p></div>{address.defaultAddress && <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">Default</span>}</div><div className="mt-4 flex flex-wrap gap-4 text-sm"><button className="font-semibold text-brand-700 underline" onClick={() => { setEditingId(address.id); setAdding(false); }}>Edit</button>{!address.defaultAddress && <button className="font-semibold text-brand-700 underline" disabled={makeDefault.isPending} onClick={() => makeDefault.mutate(address.id)}>Make default</button>}<button className="font-semibold text-red-700 underline" disabled={deleteAddress.isPending} onClick={() => remove(address)}>Delete</button></div></>}</article>) : <div className="rounded-xl border bg-white p-8 text-center text-slate-600">No saved addresses yet.</div>}</div>
      </section>
    </div>
  </main>;
}
