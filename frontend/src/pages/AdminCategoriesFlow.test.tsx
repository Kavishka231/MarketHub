import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import * as categoryApi from "../api/adminCategories";
import App from "../App";
import { AuthProvider } from "../features/auth/AuthContext";
import { saveAuth } from "../features/auth/authStorage";

vi.mock("../api/adminCategories", () => ({
  fetchAdminCategories: vi.fn(),
  createAdminCategory: vi.fn(),
  updateAdminCategory: vi.fn(),
  setAdminCategoryActive: vi.fn(),
}));

function show() {
  saveAuth({
    token: "jwt",
    user: { id: 1, firstName: "Ann", lastName: "Admin", email: "admin@example.com", role: "ADMIN", status: "ACTIVE" },
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/admin/categories"]}>
        <AuthProvider><App /></AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.resetAllMocks();
  vi.mocked(categoryApi.fetchAdminCategories).mockResolvedValue([
    { id: 2, name: "Books", slug: "books", description: "Reading", active: true },
    { id: 3, name: "Archived", slug: "archived", description: null, active: false },
  ]);
  vi.mocked(categoryApi.createAdminCategory).mockResolvedValue({ id: 4, name: "Toys", slug: "toys", description: "Play", active: true });
  vi.mocked(categoryApi.updateAdminCategory).mockResolvedValue({ id: 2, name: "Books and Media", slug: "books-and-media", description: "Reading", active: true });
  vi.mocked(categoryApi.setAdminCategoryActive).mockResolvedValue({ id: 2, name: "Books", slug: "books", description: "Reading", active: false });
});

it("creates, edits, and deactivates categories", async () => {
  show();
  expect(await screen.findByText("Books")).toBeInTheDocument();
  expect(screen.getByText("Archived")).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Toys" } });
  fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Play" } });
  fireEvent.click(screen.getByRole("button", { name: "Create category" }));
  await waitFor(() => expect(vi.mocked(categoryApi.createAdminCategory).mock.calls[0]?.[0]).toEqual({ name: "Toys", description: "Play" }));

  fireEvent.click(screen.getAllByRole("button", { name: "Edit" })[0]);
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Books and Media" } });
  fireEvent.click(screen.getByRole("button", { name: "Update category" }));
  await waitFor(() => expect(vi.mocked(categoryApi.updateAdminCategory).mock.calls[0]?.slice(0, 2)).toEqual([2, { name: "Books and Media", description: "Reading" }]));

  fireEvent.click(screen.getByRole("button", { name: "Deactivate" }));
  await waitFor(() => expect(vi.mocked(categoryApi.setAdminCategoryActive).mock.calls[0]?.slice(0, 2)).toEqual([2, false]));
});
