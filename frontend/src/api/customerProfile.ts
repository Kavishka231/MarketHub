import client from "./client";
import type { CustomerProfile, CustomerProfileRequest } from "../types/customer";

export async function fetchCustomerProfile(): Promise<CustomerProfile> {
  return (await client.get<CustomerProfile>("/api/customer/profile")).data;
}

export async function updateCustomerProfile(input: CustomerProfileRequest): Promise<CustomerProfile> {
  return (await client.put<CustomerProfile>("/api/customer/profile", input)).data;
}
