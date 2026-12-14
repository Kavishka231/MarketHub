import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createAdminCategory, fetchAdminCategories, setAdminCategoryActive, updateAdminCategory } from "../api/adminCategories";
import type { CategoryInput } from "../types/admin";

export const adminCategoryKey = ["admin", "categories"] as const;

export function useAdminCategories() {
  return useQuery({ queryKey: adminCategoryKey, queryFn: fetchAdminCategories });
}

function useRefreshCategories() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: adminCategoryKey });
    queryClient.invalidateQueries({ queryKey: ["marketplace", "categories"] });
  };
}

export function useCreateAdminCategory() {
  const refresh = useRefreshCategories();
  return useMutation({ mutationFn: createAdminCategory, onSuccess: refresh });
}

export function useUpdateAdminCategory() {
  const refresh = useRefreshCategories();
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: CategoryInput }) => updateAdminCategory(id, input),
    onSuccess: refresh,
  });
}

export function useSetAdminCategoryActive() {
  const refresh = useRefreshCategories();
  return useMutation({
    mutationFn: ({ id, active }: { id: number; active: boolean }) => setAdminCategoryActive(id, active),
    onSuccess: refresh,
  });
}
