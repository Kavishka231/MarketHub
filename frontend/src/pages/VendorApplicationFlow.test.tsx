import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import * as vendorApi from "../api/vendorApplication";
import App from "../App";
import { AuthProvider } from "../features/auth/AuthContext";
import { saveAuth } from "../features/auth/authStorage";

vi.mock("../api/vendorApplication", () => ({
  fetchVendorApplication: vi.fn(),
  submitVendorApplication: vi.fn(),
}));

function show() {
  saveAuth({
    token: "jwt",
    user: { id: 5, firstName: "Ada", lastName: "Customer", email: "ada@example.com", role: "CUSTOMER", status: "ACTIVE" },
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/account/vendor-application"]}>
        <AuthProvider><App /></AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
});

it("submits a missing vendor application and displays its pending state", async () => {
  vi.mocked(vendorApi.fetchVendorApplication).mockRejectedValue({ response: { status: 404 } });
  vi.mocked(vendorApi.submitVendorApplication).mockResolvedValue({
    id: 9,
    userId: 5,
    storeName: "Island Store",
    description: "Local products",
    phone: "0771234567",
    status: "PENDING",
    createdAt: "2026-01-01",
    updatedAt: "2026-01-01",
  });

  show();
  fireEvent.change(await screen.findByLabelText("Store name"), { target: { value: "Island Store" } });
  fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Local products" } });
  fireEvent.change(screen.getByLabelText("Store phone"), { target: { value: "0771234567" } });
  fireEvent.click(screen.getByRole("button", { name: "Submit application" }));

  await waitFor(() => expect(vi.mocked(vendorApi.submitVendorApplication).mock.calls[0]?.[0]).toEqual({
    storeName: "Island Store",
    description: "Local products",
    phone: "0771234567",
  }));
  expect(await screen.findByText("PENDING")).toBeInTheDocument();
});

it("shows the existing approved application without a duplicate form", async () => {
  vi.mocked(vendorApi.fetchVendorApplication).mockResolvedValue({
    id: 9,
    userId: 5,
    storeName: "Island Store",
    description: null,
    phone: "0771234567",
    status: "APPROVED",
    createdAt: "2026-01-01",
    updatedAt: "2026-01-01",
  });

  show();

  expect(await screen.findByText("APPROVED")).toBeInTheDocument();
  expect(screen.getByText(/sign out and sign in again/i)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Submit application" })).not.toBeInTheDocument();
});
