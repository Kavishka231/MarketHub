import client from "./client";
import { fetchCustomerProfile, updateCustomerProfile } from "./customerProfile";

vi.mock("./client", () => ({ default: { get: vi.fn(), put: vi.fn() } }));

it("uses the authenticated customer profile contract", async () => {
  const profile = { id: 5, firstName: "Ada", lastName: "Customer", email: "ada@example.com", phone: null };
  vi.mocked(client.get).mockResolvedValue({ data: profile });
  vi.mocked(client.put).mockResolvedValue({ data: { ...profile, phone: "0771234567" } });

  await expect(fetchCustomerProfile()).resolves.toEqual(profile);
  await updateCustomerProfile({ firstName: "Ada", lastName: "Customer", phone: "0771234567" });

  expect(client.get).toHaveBeenCalledWith("/api/customer/profile");
  expect(client.put).toHaveBeenCalledWith("/api/customer/profile", {
    firstName: "Ada", lastName: "Customer", phone: "0771234567",
  });
});
