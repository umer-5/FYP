import axios from "axios";

export const getBookingTemplatesApiBase = () =>
  (import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_BACKEND_URL ||
    "http://localhost:5000") as string;

export type BookingTemplateServiceType =
  | "airport"
  | "city-to-city"
  | "rent-a-car";

export interface BookingTemplate {
  _id: string;
  label: string;
  /** Legacy `recreational-trip` may still exist in DB until removed; API list excludes it. */
  serviceType: BookingTemplateServiceType | "recreational-trip";
  pickupLocation?: string;
  dropoffLocation?: string;
  vehicleType?: string;
  /** Optional snapshot (airport). */
  passengerName?: string;
  passengerPhone?: string;
  /** Optional snapshot (city-to-city). */
  passengers?: number;
  paymentMethod?: string;
  note?: string;
  extraFields?: Record<string, unknown>;
  createdAt?: string;
}

function authHeaders(): { Authorization?: string } {
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("token") || localStorage.getItem("authToken")
      : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function fetchBookingTemplates(apiBase?: string): Promise<BookingTemplate[]> {
  const base = apiBase || getBookingTemplatesApiBase();
  const res = await axios.get(`${base}/api/customer/templates`, {
    headers: authHeaders(),
  });
  return res.data?.data ?? [];
}

export type CreateBookingTemplateBody = {
  label: string;
  serviceType: BookingTemplateServiceType;
  pickupLocation?: string;
  dropoffLocation?: string;
  vehicleType?: string;
  passengerName?: string;
  passengerPhone?: string;
  passengers?: number;
  paymentMethod?: string;
  note?: string;
  extraFields?: Record<string, unknown>;
};

export async function createBookingTemplate(
  body: CreateBookingTemplateBody,
  apiBase?: string
): Promise<BookingTemplate[]> {
  const base = apiBase || getBookingTemplatesApiBase();
  const res = await axios.post(`${base}/api/customer/templates`, body, {
    headers: authHeaders(),
  });
  return res.data?.data ?? [];
}
