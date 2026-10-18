import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import App from "./App";
import * as productApi from "./api/products";
import { AuthProvider } from "./features/auth/AuthContext";

vi.mock("./api/products", () => ({
  fetchProducts: vi.fn(),
  fetchProduct: vi.fn(),
  fetchCategories: vi.fn(),
}));

describe("application routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the home discovery route", async () => {
    vi.mocked(productApi.fetchCategories).mockResolvedValue([]);
    vi.mocked(productApi.fetchProducts).mockResolvedValue({
      content: [],
      page: 0,
      size: 4,
      totalElements: 0,
      totalPages: 0,
    });
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <AuthProvider>
            <App />
          </AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(
      screen.getByRole("heading", { name: /shop from trusted/i }),
    ).toBeInTheDocument();
    expect(await screen.findByText("No categories are available.")).toBeInTheDocument();
  });

  it("shows failed home discovery requests and retries them", async () => {
    vi.mocked(productApi.fetchCategories)
      .mockRejectedValueOnce(new Error("Categories offline"))
      .mockResolvedValueOnce([]);
    vi.mocked(productApi.fetchProducts)
      .mockRejectedValueOnce(new Error("Products offline"))
      .mockResolvedValueOnce({
        content: [], page: 0, size: 4, totalElements: 0, totalPages: 0,
      });
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <AuthProvider><App /></AuthProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByText("Categories offline")).toBeInTheDocument();
    expect(await screen.findByText("Products offline")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Try categories again" }));
    fireEvent.click(screen.getByRole("button", { name: "Try new arrivals again" }));

    await waitFor(() => {
      expect(productApi.fetchCategories).toHaveBeenCalledTimes(2);
      expect(productApi.fetchProducts).toHaveBeenCalledTimes(2);
    });
    expect(await screen.findByText("No categories are available.")).toBeInTheDocument();
    expect(await screen.findByText("No products are available yet.")).toBeInTheDocument();
  });
});
