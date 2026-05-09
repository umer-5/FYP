/**
 * Mirrors admin Reports → Booking configuration → Vehicle Types.
 * When a type is missing from config, it defaults to enabled (backward compatible).
 */
export function isVehicleTypeEnabledForBooking(typeName: string, vehicleTypesFromConfig: unknown): boolean {
  const list = Array.isArray(vehicleTypesFromConfig) ? vehicleTypesFromConfig : [];
  const enabledByName = new Map<string, boolean>();
  for (const vt of list) {
    if (vt && typeof vt === "object" && "name" in vt) {
      const n = String((vt as { name?: string }).name || "").trim();
      if (n) enabledByName.set(n, !!(vt as { enabled?: boolean }).enabled);
    }
  }
  const n = String(typeName || "").trim();
  if (!n) return false;
  return enabledByName.has(n) ? Boolean(enabledByName.get(n)) : true;
}

export function filterEnabledVehicleTypeKeys(
  keys: string[],
  vehicleTypesFromConfig: unknown
): string[] {
  return keys.filter((k) => isVehicleTypeEnabledForBooking(k, vehicleTypesFromConfig));
}
