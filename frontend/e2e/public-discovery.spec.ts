import { expect, test } from "@playwright/test";

const emptyPage = {
  content: [],
  page: 0,
  size: 12,
  totalElements: 0,
  totalPages: 0,
};

test.beforeEach(async ({ page }) => {
  await page.route((url) => url.pathname === "/api/categories", (route) =>
    route.fulfill({
      json: [{ id: 7, name: "Electronics", description: "Devices and accessories" }],
    }),
  );
  await page.route((url) => url.pathname === "/api/products", (route) => route.fulfill({ json: emptyPage }));
});

test("public discovery loads and preserves marketplace navigation", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Shop from trusted local vendors" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Electronics" })).toBeVisible();

  await page.getByRole("link", { name: "Explore all products" }).click();
  await expect(page).toHaveURL(/\/products$/);
  await expect(page.getByRole("heading", { name: "Find products" })).toBeVisible();
});

test("category shortcuts open the selected public category", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("link", { name: "Electronics" }).click();

  await expect(page).toHaveURL(/\/categories\/7$/);
  await expect(page.getByRole("heading", { name: "Electronics" })).toBeVisible();
  await expect(page.getByText("No public products are available in this category yet.")).toBeVisible();
});

test("product search updates the shareable URL and can be cleared", async ({ page }) => {
  await page.goto("/products");

  const searchRequest = page.waitForRequest((request) => {
    const url = new URL(request.url());
    return url.pathname === "/api/products" && url.searchParams.get("search") === "tea";
  });
  await page.getByLabel("Search products").fill("  tea  ");
  await searchRequest;

  await expect(page).toHaveURL(/\/products\?q=tea$/);
  await expect(page.getByLabel("Active filters")).toContainText("Search: tea");

  await page.getByRole("button", { name: "Clear search" }).click();

  await expect(page).toHaveURL(/\/products$/);
  await expect(page.getByLabel("Active filters")).toHaveCount(0);
});
