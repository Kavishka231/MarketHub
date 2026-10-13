import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import * as checkoutApi from "../api/checkout";
import * as profileApi from "../api/customerProfile";
import App from "../App";
import { AuthProvider } from "../features/auth/AuthContext";
import { saveAuth } from "../features/auth/authStorage";
import type { Address } from "../types/shopping";

vi.mock("../api/customerProfile", () => ({ fetchCustomerProfile: vi.fn(), updateCustomerProfile: vi.fn() }));
vi.mock("../api/checkout", () => ({ fetchAddresses: vi.fn(), createAddress: vi.fn(), updateAddress: vi.fn(), deleteAddress: vi.fn(), makeDefaultAddress: vi.fn(), placeOrder: vi.fn() }));

const first: Address = { id: 4, fullName: "Ada Customer", phone: "0712345678", addressLine1: "1 Main Road", addressLine2: null, city: "Kandy", district: "Kandy", postalCode: "20000", defaultAddress: true, createdAt: "", updatedAt: "" };
const second: Address = { ...first, id: 5, fullName: "Ada Office", addressLine1: "20 Work Street", defaultAddress: false };
let addressList: Address[];

function show(authenticated = true) {
  if (authenticated) saveAuth({ token: "jwt", user: { id: 5, firstName: "Ada", lastName: "Customer", email: "ada@example.com", role: "CUSTOMER", status: "ACTIVE" } });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={["/account/profile"]}><AuthProvider><App /></AuthProvider></MemoryRouter></QueryClientProvider>);
}

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  vi.resetAllMocks();
  addressList = [first, second];
  vi.mocked(profileApi.fetchCustomerProfile).mockResolvedValue({ id: 5, firstName: "Ada", lastName: "Customer", email: "ada@example.com", phone: "0712345678", createdAt: "2026-01-01", updatedAt: "2026-01-01" });
  vi.mocked(profileApi.updateCustomerProfile).mockImplementation(async (input) => ({ id: 5, email: "ada@example.com", createdAt: "", updatedAt: "", phone: input.phone || null, firstName: input.firstName, lastName: input.lastName }));
  vi.mocked(checkoutApi.fetchAddresses).mockImplementation(async () => addressList);
  vi.mocked(checkoutApi.createAddress).mockImplementation(async (input) => { const created = { ...first, ...input, id: 6, addressLine2: input.addressLine2 || null, postalCode: input.postalCode || null }; addressList = [...addressList, created]; return created; });
  vi.mocked(checkoutApi.updateAddress).mockImplementation(async (id, input) => { const updated = { ...addressList.find((item) => item.id === id)!, ...input, addressLine2: input.addressLine2 || null, postalCode: input.postalCode || null }; addressList = addressList.map((item) => item.id === id ? updated : item); return updated; });
  vi.mocked(checkoutApi.makeDefaultAddress).mockImplementation(async (id) => { addressList = addressList.map((item) => ({ ...item, defaultAddress: item.id === id })); return addressList.find((item) => item.id === id)!; });
  vi.mocked(checkoutApi.deleteAddress).mockImplementation(async (id) => { addressList = addressList.filter((item) => item.id !== id); });
});

it("views and updates supported customer profile fields", async () => {
  show();
  expect(await screen.findByDisplayValue("ada@example.com")).toBeDisabled();
  fireEvent.change(screen.getByLabelText("First name"), { target: { value: "Adaline" } });
  fireEvent.click(screen.getByRole("button", { name: "Save profile" }));
  await waitFor(() => expect(profileApi.updateCustomerProfile).toHaveBeenCalledWith({ firstName: "Adaline", lastName: "Customer", phone: "0712345678" }));
  expect(await screen.findByRole("status")).toHaveTextContent("Profile updated");
  expect(localStorage.getItem("markethub.auth")).toContain("Adaline");
});

it("adds and edits a saved address", async () => {
  show();
  await screen.findByText("Ada Customer");
  fireEvent.click(screen.getByRole("button", { name: "Add address" }));
  const newAddress = within(screen.getByRole("heading", { name: "New address" }).parentElement!);
  fireEvent.change(newAddress.getByLabelText("Full name"), { target: { value: "Ada Home" } });
  fireEvent.change(newAddress.getByLabelText("Phone"), { target: { value: "0777654321" } });
  fireEvent.change(newAddress.getByLabelText("Address line 1"), { target: { value: "30 Lake Road" } });
  fireEvent.change(newAddress.getByLabelText("City"), { target: { value: "Colombo" } });
  fireEvent.change(newAddress.getByLabelText("District"), { target: { value: "Colombo" } });
  fireEvent.click(newAddress.getByRole("button", { name: "Save address" }));
  expect(await screen.findByText("Ada Home")).toBeInTheDocument();

  fireEvent.click(screen.getAllByRole("button", { name: "Edit" })[0]);
  fireEvent.change(screen.getByLabelText("Address line 1"), { target: { value: "2 Updated Road" } });
  fireEvent.click(screen.getByRole("button", { name: "Update address" }));
  await waitFor(() => expect(checkoutApi.updateAddress).toHaveBeenCalledWith(4, expect.objectContaining({ addressLine1: "2 Updated Road" })));
  expect(await screen.findByText(/2 Updated Road/)).toBeInTheDocument();
});

it("changes the default address and deletes an owned address", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  show();
  await screen.findByText("Ada Office");
  fireEvent.click(screen.getByRole("button", { name: "Make default" }));
  await waitFor(() => expect(checkoutApi.makeDefaultAddress).toHaveBeenCalledWith(5));
  await waitFor(() => expect(screen.getAllByText("Default")).toHaveLength(1));
  fireEvent.click(screen.getAllByRole("button", { name: "Delete" })[0]);
  await waitFor(() => expect(checkoutApi.deleteAddress).toHaveBeenCalledWith(4));
  await waitFor(() => expect(screen.queryByText("Ada Customer")).not.toBeInTheDocument());
});

it("validates profile and address forms before calling the API", async () => {
  show();
  await screen.findByText("Ada Customer");
  fireEvent.change(screen.getByLabelText("Phone", { selector: "input" }), { target: { value: "bad" } });
  fireEvent.click(screen.getByRole("button", { name: "Save profile" }));
  expect(await screen.findByText("Enter a valid phone number")).toBeInTheDocument();
  expect(profileApi.updateCustomerProfile).not.toHaveBeenCalled();
});

it("surfaces profile update failures without losing the form", async () => {
  vi.mocked(profileApi.updateCustomerProfile).mockRejectedValue(new Error("Profile service unavailable"));
  show();
  await screen.findByDisplayValue("ada@example.com");
  fireEvent.click(screen.getByRole("button", { name: "Save profile" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Profile service unavailable");
  expect(screen.getByDisplayValue("Ada")).toBeInTheDocument();
});

it("protects the customer profile route", async () => {
  show(false);
  expect(await screen.findByRole("heading", { name: "Sign in" })).toBeInTheDocument();
  expect(profileApi.fetchCustomerProfile).not.toHaveBeenCalled();
});
