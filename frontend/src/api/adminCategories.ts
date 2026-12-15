import client from "./client";
import type { AdminCategory, CategoryInput } from "../types/admin";

export async function fetchAdminCategories(): Promise<AdminCategory[]> {
  return (await client.get<AdminCategory[]>("/api/admin/categories")).data;
}

export async function createAdminCategory(input: CategoryInput): Promise<AdminCategory> {
  return (await client.post<AdminCategory>("/api/admin/categories", input)).data;
}

export async function updateAdminCategory(id: number, input: CategoryInput): Promise<AdminCategory> {
  return (await client.put<AdminCategory>(`/api/admin/categories/${id}`, input)).data;
}

export async function setAdminCategoryActive(id: number, active: boolean): Promise<AdminCategory> {
  return (await client.patch<AdminCategory>(`/api/admin/categories/${id}/${active ? "activate" : "deactivate"}`)).data;
}
