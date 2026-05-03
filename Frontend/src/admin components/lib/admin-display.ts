/** Human-readable admin labels — avoid showing Mongo `_id` in the UI. */

const SERVICE_TYPE_LABELS: Record<string, string> = {
  "airport-transfer": "Airport transfer",
  airport: "Airport transfer",
  "city-to-city": "City to city",
  "rent-a-car": "Rent a car",
  recreational: "Recreational trip",
  trip: "Recreational trip",
  ride: "Ride",
}

export function serviceTypeLabel(type?: string | null): string {
  if (!type) return "Ride"
  const k = String(type).toLowerCase()
  return SERVICE_TYPE_LABELS[k] || String(type).replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
}

export function formatBookingWhen(
  createdAt?: string | Date | null,
  bookingDateTime?: string | Date | null
): string {
  const raw = createdAt ?? bookingDateTime
  if (!raw) return ""
  try {
    const d = new Date(raw as string)
    if (Number.isNaN(d.getTime())) return ""
    return d.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  } catch {
    return ""
  }
}

/** Table column: replaces raw trip / booking id. */
export function rideTableSummary(ride: {
  type?: string
  createdAt?: string
  bookingDateTime?: string
}): string {
  const svc = serviceTypeLabel(ride.type)
  const when = formatBookingWhen(ride.createdAt, ride.bookingDateTime)
  return when ? `${svc} · ${when}` : svc
}

/** Ride detail page `<h1>` — no database id. */
export function rideDetailTitle(ride: {
  type?: string
  customer?: { fullName?: string; name?: string }
  pickupLocation?: string
  dropoffLocation?: string
  bookingDateTime?: string
  createdAt?: string
}): string {
  const svc = serviceTypeLabel(ride.type)
  const cust = ride.customer?.fullName || ride.customer?.name
  const when = formatBookingWhen(ride.bookingDateTime, ride.createdAt)
  if (cust) return `${svc} — ${cust}`
  if (when) return `${svc} · ${when}`
  const route = [ride.pickupLocation, ride.dropoffLocation].filter(Boolean).join(" → ")
  if (route) return `${svc} — ${route}`
  return svc
}

/** Issue modal subtitle under the title. */
export function issueModalSubtitle(issue: {
  createdAt?: string
  reporterId?: { fullName?: string; name?: string }
}): string {
  const when = issue.createdAt ? new Date(issue.createdAt).toLocaleString() : ""
  const reporter = issue.reporterId?.fullName || issue.reporterId?.name
  if (when && reporter) return `Opened ${when} · Reporter: ${reporter}`
  if (when) return `Opened ${when}`
  if (reporter) return `Reporter: ${reporter}`
  return "Support issue"
}

/** One-line label for assign-ride lists (no id). */
export function assignRidePrimaryLabel(r: {
  type?: string
  pickupLocation?: string
  dropoffLocation?: string
}): string {
  return serviceTypeLabel(r.type)
}
