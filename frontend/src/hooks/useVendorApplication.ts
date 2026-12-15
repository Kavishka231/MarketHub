import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchVendorApplication, submitVendorApplication } from "../api/vendorApplication";

export const vendorApplicationKey = ["customer", "vendor-application"] as const;

export function useVendorApplication() {
  return useQuery({
    queryKey: vendorApplicationKey,
    queryFn: fetchVendorApplication,
    retry: false,
  });
}

export function useSubmitVendorApplication() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: submitVendorApplication,
    onSuccess: (application) => queryClient.setQueryData(vendorApplicationKey, application),
  });
}
