import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchCustomerProfile, updateCustomerProfile } from "../api/customerProfile";
import { useAuth } from "../features/auth/AuthContext";
import type { CustomerProfileRequest } from "../types/customer";

export const customerProfileKey = ["customer", "profile"] as const;

export function useCustomerProfile() {
  return useQuery({ queryKey: customerProfileKey, queryFn: fetchCustomerProfile });
}

export function useUpdateCustomerProfile() {
  const client = useQueryClient();
  const { updateUser } = useAuth();
  return useMutation({
    mutationFn: (input: CustomerProfileRequest) => updateCustomerProfile(input),
    onSuccess: (profile) => {
      client.setQueryData(customerProfileKey, profile);
      updateUser({
        firstName: profile.firstName,
        lastName: profile.lastName,
        phone: profile.phone,
      });
    },
  });
}
