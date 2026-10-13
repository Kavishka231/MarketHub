import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AddressForm from "../components/checkout/AddressForm";
import AddressSelector from "../components/checkout/AddressSelector";
import { useCart } from "../hooks/useCart";
import { useAddresses, useCreateAddress, usePlaceOrder } from "../hooks/useCheckout";
import type { AddressRequest } from "../types/shopping";
import { apiErrorMessage } from "../utils/apiError";

const money = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);

export default function CheckoutPage() {
  const cart = useCart(), addresses = useAddresses(), create = useCreateAddress(), place = usePlaceOrder(), navigate = useNavigate();
  const [selected, setSelected] = useState<number>();
  useEffect(() => {
    if (!selected && addresses.data?.length) setSelected((addresses.data.find((address) => address.defaultAddress) ?? addresses.data[0]).id);
  }, [addresses.data, selected]);

  if (cart.isLoading || addresses.isLoading) return <main className="mx-auto max-w-5xl px-6 py-10"><p>Preparing checkout...</p></main>;
  if (cart.isError || addresses.isError) return <main className="mx-auto max-w-3xl px-6 py-16"><h1 className="text-2xl font-bold">Checkout unavailable</h1><p role="alert">{apiErrorMessage(cart.error ?? addresses.error, "Could not prepare checkout")}</p></main>;
  if (!cart.data?.items.length) return <main className="mx-auto max-w-3xl px-6 py-20 text-center"><h1 className="text-3xl font-bold">Your cart is empty</h1><Link className="mt-4 inline-block underline" to="/products">Browse products</Link></main>;

  const invalid = cart.data.items.some((item) => !item.available || item.quantity > item.stockQuantity);
  function addAddress(input: AddressRequest) { create.mutate(input, { onSuccess: (address) => setSelected(address.id) }); }
  function submit() { if (selected && !invalid && !place.isPending) place.mutate(selected, { onSuccess: (order) => navigate(`/account/orders/${order.id}`) }); }

  return <main className="mx-auto max-w-6xl px-6 py-10"><h1 className="text-3xl font-bold">Checkout</h1><div className="mt-6 grid gap-8 lg:grid-cols-[1fr_340px]"><div className="space-y-6">
    <section className="rounded-xl border bg-white p-5"><h2 className="text-xl font-bold">Order review</h2>{cart.data.items.map((item) => <div className="flex justify-between border-b py-3" key={item.itemId}><span>{item.productName} x {item.quantity}</span><strong>{money(item.lineTotal)}</strong></div>)}{invalid && <p role="alert" className="mt-3 text-red-700">Some items are unavailable or exceed current stock. Update your cart before ordering.</p>}</section>
    <section className="rounded-xl border bg-white p-5">{addresses.data?.length ? <AddressSelector addresses={addresses.data} value={selected} onChange={setSelected} /> : <p className="mb-4 text-slate-600">Add a delivery address to continue.</p>}<Link className="mt-3 inline-block text-sm text-brand-700 underline" to="/account/profile#addresses">Manage saved addresses</Link><details className="mt-5"><summary className="cursor-pointer font-semibold">Add another address</summary><div className="mt-4"><AddressForm busy={create.isPending} onSubmit={addAddress} /></div></details>{create.isError && <p role="alert" className="mt-3 text-red-700">{apiErrorMessage(create.error, "Could not save address")}</p>}</section>
  </div><aside className="h-fit rounded-xl border bg-white p-5"><h2 className="text-xl font-bold">Order total</h2><div className="mt-4 flex justify-between"><span>Cart subtotal</span><strong>{money(cart.data.subtotal)}</strong></div><p className="mt-3 text-sm text-slate-600">Payment: Cash on delivery. The server confirms final price, stock, and delivery fee when you place the order.</p>{place.isError && <p role="alert" className="mt-3 text-red-700">{apiErrorMessage(place.error, "Order could not be placed. Review your cart and try again.")}</p>}<button className="mt-5 w-full rounded bg-brand-700 px-4 py-3 font-semibold text-white disabled:bg-slate-300" disabled={!selected || invalid || place.isPending} onClick={submit}>{place.isPending ? "Placing order..." : "Place order"}</button></aside></div></main>;
}
