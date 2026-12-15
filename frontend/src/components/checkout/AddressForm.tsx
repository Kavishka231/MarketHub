import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { AddressRequest } from "../../types/shopping";

const schema = z.object({
  fullName: z.string().trim().min(1, "Full name is required").max(150),
  phone: z.string().trim().min(1, "Phone is required").max(30),
  addressLine1: z.string().trim().min(1, "Address is required").max(255),
  addressLine2: z.string().max(255),
  city: z.string().trim().min(1, "City is required").max(100),
  district: z.string().trim().min(1, "District is required").max(100),
  postalCode: z.string().max(20),
  defaultAddress: z.boolean(),
});

const emptyAddress: AddressRequest = {
  fullName: "", phone: "", addressLine1: "", addressLine2: "",
  city: "", district: "", postalCode: "", defaultAddress: false,
};

interface AddressFormProps {
  busy: boolean;
  allowDefault?: boolean;
  initialValues?: AddressRequest;
  onCancel?: () => void;
  onSubmit: (value: AddressRequest) => void;
  submitLabel?: string;
}

export default function AddressForm({ busy, allowDefault = true, initialValues = emptyAddress, onCancel, onSubmit, submitLabel = "Save address" }: AddressFormProps) {
  const { register, handleSubmit, formState: { errors } } = useForm<AddressRequest>({
    resolver: zodResolver(schema),
    defaultValues: initialValues,
  });
  const field = (name: keyof AddressRequest, label: string) => <label className="block text-sm font-medium">{label}<input className="mt-1 w-full rounded border p-2" {...register(name)} />{errors[name] && <span className="block text-xs text-red-700">{errors[name]?.message}</span>}</label>;
  return <form className="grid gap-3 sm:grid-cols-2" onSubmit={handleSubmit(onSubmit)} noValidate>
    {field("fullName", "Full name")}{field("phone", "Phone")}{field("addressLine1", "Address line 1")}{field("addressLine2", "Address line 2")}{field("city", "City")}{field("district", "District")}{field("postalCode", "Postal code")}
    {allowDefault && <label className="flex items-center gap-2 text-sm"><input type="checkbox" {...register("defaultAddress")} />Make default</label>}
    <div className="flex gap-3 sm:col-span-2"><button className="rounded bg-slate-800 px-4 py-2 font-semibold text-white disabled:opacity-50" disabled={busy}>{busy ? "Saving..." : submitLabel}</button>{onCancel && <button className="rounded border px-4 py-2" disabled={busy} onClick={onCancel} type="button">Cancel</button>}</div>
  </form>;
}
