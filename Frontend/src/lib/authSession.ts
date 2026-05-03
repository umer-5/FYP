import axios from "axios";

const API_BASE = "http://localhost:5000";

type TokenPayload = {
  id?: string;
  role?: string;
  exp?: number;
};

type DriverRedirectState = {
  complianceStatus?: string;
  rejectionReason?: string;
  activeSidebarTab?: string;
  disableTabsUntilPayment?: boolean;
  bankAccount?: unknown;
};

export type SessionRedirectResult = {
  path: string;
  state?: DriverRedirectState;
  notice?: "driver-pending";
};

/** Which app surface is loading — used to reject a JWT issued for another actor. */
export type AuthPortal = "customer" | "driver" | "admin";

export const clearStoredSession = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("authToken");
  delete axios.defaults.headers.common.Authorization;
};

/** Clears session when a token exists but belongs to another actor (same rules as portal in `resolveValidSessionRedirect`). */
export const clearStoredSessionIfWrongPortal = (portal: AuthPortal): void => {
  const token = localStorage.getItem("token");
  if (!token) return;
  if (isExpired(token)) {
    clearStoredSession();
    return;
  }
  const role = getTokenRole(token);
  if (!role) {
    clearStoredSession();
    return;
  }
  if (role !== portal) clearStoredSession();
};

const parseJwtPayload = (token: string): TokenPayload | null => {
  try {
    const [, payload] = token.split(".");
    if (!payload) return null;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = atob(normalized);
    return JSON.parse(decoded);
  } catch {
    return null;
  }
};

const getTokenRole = (token: string): string | null => {
  const payload = parseJwtPayload(token);
  if (!payload?.role) return null;
  return String(payload.role).toLowerCase();
};

const isExpired = (token: string): boolean => {
  const payload = parseJwtPayload(token);
  if (!payload?.exp) return false;
  return payload.exp * 1000 <= Date.now();
};

const getDriverRedirect = (driver: any): SessionRedirectResult => {
  const complianceStatus = driver?.complianceStatus;
  const rejectionReason = driver?.rejectionReason;
  const requiredTypes = ["license", "insurance", "id_card"];
  const docTypes = Array.isArray(driver?.documents)
    ? driver.documents.map((doc: any) => doc?.type)
    : [];

  const hasUploadedDocuments = requiredTypes.every((type) =>
    docTypes.includes(type)
  );
  const hasPaymentMethod = !!driver?.bankAccount?.accountNumber;
  const needsPaymentSetup = complianceStatus === "approved" && !hasPaymentMethod;

  if (!hasUploadedDocuments) {
    return { path: "/driver-dashboard" };
  }

  if (needsPaymentSetup) {
    return {
      path: "/driver-view",
      state: {
        complianceStatus: "approved",
        activeSidebarTab: "Payments",
        disableTabsUntilPayment: true,
        bankAccount: driver?.bankAccount || null,
      },
    };
  }

  if (complianceStatus === "approved") {
    return { path: "/driver-view", state: { complianceStatus: "approved" } };
  }

  if (complianceStatus === "rejected") {
    return {
      path: "/driver-view",
      state: { complianceStatus: "rejected", rejectionReason },
    };
  }

  if (complianceStatus === "pending") {
    return { path: "/", notice: "driver-pending" };
  }

  return { path: "/driver-dashboard" };
};

export const resolveValidSessionRedirect = async (
  portal?: AuthPortal
): Promise<SessionRedirectResult | null> => {
  const token = localStorage.getItem("token");
  if (!token) return null;

  if (isExpired(token)) {
    clearStoredSession();
    return null;
  }

  const role = getTokenRole(token);
  if (!role) {
    clearStoredSession();
    return null;
  }

  if (portal && role !== portal) {
    clearStoredSession();
    return null;
  }

  axios.defaults.headers.common.Authorization = `Bearer ${token}`;

  try {
    if (role === "customer") {
      await axios.get(`${API_BASE}/api/customer/profile`);
      return { path: "/dashboard" };
    }

    if (role === "driver") {
      const res = await axios.get(`${API_BASE}/api/driver/profile`);
      return getDriverRedirect(res.data);
    }

    if (role === "admin") {
      await axios.get(`${API_BASE}/api/admin/profile`);
      return { path: "/admin-dashboard" };
    }
  } catch {
    clearStoredSession();
    return null;
  }

  clearStoredSession();
  return null;
};

export const logoutUser = (redirectPath = "/") => {
  clearStoredSession();
  window.location.assign(redirectPath);
};
