import client from "./client";
import type { VendorApplicationInput, VendorProfile } from "../types/vendor";

export async function fetchVendorApplication(): Promise<VendorProfile> {
  return (await client.get<VendorProfile>("/api/vendors/me")).data;
}

export async function submitVendorApplication(input: VendorApplicationInput): Promise<VendorProfile> {
  return (await client.post<VendorProfile>("/api/vendors/apply", input)).data;
}
