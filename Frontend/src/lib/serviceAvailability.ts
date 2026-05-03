import axios from "axios";

export type ServiceAvailability = {
  airport: boolean;
  cityToCity: boolean;
  rentACar: boolean;
  recreationalTrip: boolean;
};

export const defaultServiceAvailability: ServiceAvailability = {
  airport: true,
  cityToCity: true,
  rentACar: true,
  recreationalTrip: true,
};

export const fetchServiceAvailability = async (baseURL: string): Promise<ServiceAvailability> => {
  try {
    const res = await axios.get(`${baseURL}/api/admin/service-availability`);
    return { ...defaultServiceAvailability, ...(res.data?.data || {}) };
  } catch {
    return defaultServiceAvailability;
  }
};
