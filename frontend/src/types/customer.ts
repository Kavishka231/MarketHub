export interface CustomerProfile {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerProfileRequest {
  firstName: string;
  lastName: string;
  phone?: string;
}
