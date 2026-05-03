"use client";

import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

type Props = {
  baseURL: string;
  toast: (opts: any) => void;
};

type ServiceKey = "all" | "airport" | "city-to-city" | "rent-a-car" | "recreational-trip";

const SERVICE_OPTIONS: Array<{ key: ServiceKey; label: string }> = [
  { key: "all", label: "All Services" },
  { key: "airport", label: "Airport" },
  { key: "city-to-city", label: "City to City" },
  { key: "rent-a-car", label: "Rent a Car" },
  { key: "recreational-trip", label: "Recreational Trip" },
];

const CONFIG_SECTIONS = [
  { id: "availability", label: "Service Availability" },
  { id: "intercity", label: "Intercity Routes" },
  { id: "vehicles", label: "Vehicle Types" },
] as const;

/** Fixed catalog — booking flows expect these four keys (matches fare multipliers). */
const CANONICAL_VEHICLE_TYPES = ["Standard", "Executive", "Minibus", "Luxury"] as const;

function normalizeVehicleTypes(raw: unknown): Array<{ name: string; enabled: boolean }> {
  const list = Array.isArray(raw) ? raw : [];
  const enabledByName = new Map<string, boolean>();
  for (const vt of list) {
    if (vt && typeof vt === "object" && "name" in vt) {
      const n = String((vt as { name?: string }).name || "").trim();
      if (n) enabledByName.set(n, !!(vt as { enabled?: boolean }).enabled);
    }
  }
  return CANONICAL_VEHICLE_TYPES.map((name) => ({
    name,
    enabled: enabledByName.has(name) ? Boolean(enabledByName.get(name)) : true,
  }));
}

function MiniBars({ values = [] as number[] }: { values?: number[] }) {
  const max = Math.max(...values, 1);
  return (
    <div className="mt-2 flex items-end gap-1 h-10">
      {values.map((v, idx) => {
        const height = Math.max(8, Math.round((v / max) * 36));
        return (
          <div
            key={idx}
            className="flex-1 rounded-sm bg-orange-200 hover:bg-orange-300 transition-colors"
            style={{ height: `${height}px` }}
            title={`${v} bookings`}
          />
        );
      })}
    </div>
  );
}

export default function ReportsAnalyticsPanel({ baseURL, toast }: Props) {
  const [loading, setLoading] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [report, setReport] = useState<any>(null);
  const [overview, setOverview] = useState<Record<string, any>>({});
  const [config, setConfig] = useState<any>(null);
  const [selectedService, setSelectedService] = useState<ServiceKey>("all");
  const [configSection, setConfigSection] = useState<(typeof CONFIG_SECTIONS)[number]["id"]>("availability");
  const [filters, setFilters] = useState({
    startDate: "",
    endDate: "",
    driverId: "",
    status: "",
  });

  const fetchReport = async (serviceType: ServiceKey = selectedService) => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params.append(k, v);
      });
      if (serviceType !== "all") params.append("serviceType", serviceType);
      const res = await axios.get(`${baseURL}/api/admin/reports/analytics?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setReport(res.data);
    } catch (err: any) {
      toast({ title: "Error", description: err.response?.data?.message || "Failed to load reports", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const fetchOverview = async () => {
    try {
      const token = localStorage.getItem("token");
      const entries = await Promise.all(
        SERVICE_OPTIONS.filter((s) => s.key !== "all").map(async (service) => {
          const params = new URLSearchParams();
          Object.entries(filters).forEach(([k, v]) => {
            if (v) params.append(k, v);
          });
          params.append("serviceType", service.key);
          const res = await axios.get(`${baseURL}/api/admin/reports/analytics?${params.toString()}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          return [service.key, res.data] as const;
        })
      );
      setOverview(Object.fromEntries(entries));
    } catch {
      // non-blocking
    }
  };

  const fetchConfig = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(`${baseURL}/api/admin/booking-configuration`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const raw = res.data?.data || null;
      setConfig(
        raw
          ? {
              ...raw,
              vehicleTypes: normalizeVehicleTypes(raw.vehicleTypes),
            }
          : null
      );
    } catch (err: any) {
      toast({ title: "Error", description: err.response?.data?.message || "Failed to load booking config", variant: "destructive" });
    }
  };

  useEffect(() => {
    fetchReport(selectedService);
    fetchOverview();
    fetchConfig();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseURL]);

  const saveConfig = async () => {
    try {
      setSavingConfig(true);
      const token = localStorage.getItem("token");
      const payload =
        config && typeof config === "object"
          ? { ...config, vehicleTypes: normalizeVehicleTypes(config.vehicleTypes) }
          : config;
      await axios.put(`${baseURL}/api/admin/booking-configuration`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast({ title: "Saved", description: "Booking configuration updated" });
      fetchConfig();
    } catch (err: any) {
      toast({ title: "Error", description: err.response?.data?.message || "Failed to save booking config", variant: "destructive" });
    } finally {
      setSavingConfig(false);
    }
  };

  const metrics = report?.metrics;
  const cancellationRows = useMemo(() => metrics?.cancellationTrends?.byDay || [], [metrics]);
  const allOverviewCards = SERVICE_OPTIONS.filter((s) => s.key !== "all").map((service) => ({
    ...service,
    metrics: overview[service.key]?.metrics,
  }));

  const addIntercityRoute = () =>
    setConfig((p: any) => ({
      ...p,
      intercityRoutes: [
        ...(p?.intercityRoutes || []),
        { origin: "", destination: "", active: true },
      ],
    }));

  const removeIntercityRoute = (idx: number) =>
    setConfig((p: any) => ({
      ...p,
      intercityRoutes: (p?.intercityRoutes || []).filter((_: any, i: number) => i !== idx),
    }));

  const removeVehicleType = (idx: number) =>
    setConfig((p: any) => ({
      ...p,
      vehicleTypes: (p?.vehicleTypes || []).filter((_: any, i: number) => i !== idx),
    }));

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Reports & Analytics</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {SERVICE_OPTIONS.map((service) => (
              <button
                key={service.key}
                onClick={() => {
                  setSelectedService(service.key);
                  fetchReport(service.key);
                }}
                className={`px-3 py-1.5 rounded-md text-sm border ${
                  selectedService === service.key
                    ? "bg-orange-50 border-orange-400 text-orange-800"
                    : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                }`}
              >
                {service.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <Label>Start Date</Label>
              <Input type="date" value={filters.startDate} onChange={(e) => setFilters((p) => ({ ...p, startDate: e.target.value }))} />
            </div>
            <div>
              <Label>End Date</Label>
              <Input type="date" value={filters.endDate} onChange={(e) => setFilters((p) => ({ ...p, endDate: e.target.value }))} />
            </div>
            <div>
              <Label>Driver ID</Label>
              <Input value={filters.driverId} onChange={(e) => setFilters((p) => ({ ...p, driverId: e.target.value }))} placeholder="Optional" />
            </div>
            <div>
              <Label>Status</Label>
              <select className="w-full border rounded px-2 h-10" value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}>
                <option value="">All</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
                <option value="canceled">Canceled</option>
              </select>
            </div>
          </div>
          <Button
            onClick={() => {
              fetchReport(selectedService);
              fetchOverview();
            }}
            disabled={loading}
          >
            {loading ? "Loading..." : "Apply Filters"}
          </Button>

          {selectedService === "all" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
              {allOverviewCards.map((card) => (
                <div key={card.key} className="border rounded p-3 bg-white">
                  <p className="text-xs uppercase tracking-wide text-gray-500">{card.label}</p>
                  <p className="mt-1 text-sm">Rides: <b>{card.metrics?.totalRides ?? 0}</b></p>
                  <p className="text-sm">Income: <b>${card.metrics?.totalIncome ?? 0}</b></p>
                  <p className="text-xs text-gray-500 mt-1">
                    Canceled: {card.metrics?.statusCounts?.Canceled ?? 0}
                  </p>
                  <MiniBars
                    values={(card.metrics?.peakBookingHours || [])
                      .slice(0, 6)
                      .map((h: any) => Number(h?.count || 0))}
                  />
                  <p className="text-[11px] text-gray-400 mt-1">Peak-hour trend</p>
                </div>
              ))}
            </div>
          ) : (
            <>
              {metrics && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="border rounded p-3">Total Rides: <b>{metrics.totalRides}</b></div>
                  <div className="border rounded p-3">Total Income: <b>${metrics.totalIncome}</b></div>
                  <div className="border rounded p-3">
                    Status: P {metrics.statusCounts?.Pending || 0} / C {metrics.statusCounts?.Completed || 0} / X {metrics.statusCounts?.Canceled || 0}
                  </div>
                </div>
              )}

              {metrics && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="border rounded p-3">
                    <p className="font-semibold mb-2">Peak Booking Hours</p>
                    {(metrics.peakBookingHours || []).slice(0, 6).map((r: any) => (
                      <p key={r.hour}>{r.hour}:00 - {r.count} bookings</p>
                    ))}
                    <MiniBars values={(metrics.peakBookingHours || []).slice(0, 6).map((h: any) => Number(h?.count || 0))} />
                  </div>
                  <div className="border rounded p-3">
                    <p className="font-semibold mb-2">Peak Booking Days</p>
                    {(metrics.peakBookingDays || []).map((r: any) => (
                      <p key={r.day}>{r.day}: {r.count} bookings</p>
                    ))}
                    <MiniBars values={(metrics.peakBookingDays || []).slice(0, 7).map((d: any) => Number(d?.count || 0))} />
                  </div>
                </div>
              )}

              <div className="border rounded p-3">
                <p className="font-semibold mb-2">Ride Cancellation Trends</p>
                {cancellationRows.length === 0 ? <p>No cancellation data.</p> : cancellationRows.map((r: any) => <p key={r.date}>{r.date}: {r.count}</p>)}
              </div>
            </>
          )}
          <p className="text-sm text-gray-500">Reports are view-only on screen (no export/download).</p>
        </CardContent>
      </Card>

      {config && (
        <Card>
          <CardHeader>
            <CardTitle>Booking Templates & Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {CONFIG_SECTIONS.map((section) => (
                <button
                  key={section.id}
                  onClick={() => setConfigSection(section.id)}
                  className={`px-3 py-1.5 rounded-md text-sm border ${
                    configSection === section.id
                      ? "bg-orange-50 border-orange-400 text-orange-800"
                      : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {section.label}
                </button>
              ))}
            </div>

            {configSection === "availability" && (
              <div className="space-y-3">
                <div className="rounded-md border bg-gray-50 px-3 py-2">
                  <p className="text-sm font-medium text-gray-900">Service Availability</p>
                  <p className="text-xs text-gray-600">Temporarily enable or disable customer booking access per service.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="flex items-center justify-between border rounded-lg p-3 bg-white">
                    <span className="text-sm font-medium">Airport Service</span>
                    <Switch checked={!!config.serviceAvailability?.airport} onCheckedChange={(v) => setConfig((p: any) => ({ ...p, serviceAvailability: { ...p.serviceAvailability, airport: v } }))} />
                  </div>
                  <div className="flex items-center justify-between border rounded-lg p-3 bg-white">
                    <span className="text-sm font-medium">City to City Service</span>
                    <Switch checked={!!config.serviceAvailability?.cityToCity} onCheckedChange={(v) => setConfig((p: any) => ({ ...p, serviceAvailability: { ...p.serviceAvailability, cityToCity: v } }))} />
                  </div>
                  <div className="flex items-center justify-between border rounded-lg p-3 bg-white">
                    <span className="text-sm font-medium">Rent a Car Service</span>
                    <Switch checked={!!config.serviceAvailability?.rentACar} onCheckedChange={(v) => setConfig((p: any) => ({ ...p, serviceAvailability: { ...p.serviceAvailability, rentACar: v } }))} />
                  </div>
                  <div className="flex items-center justify-between border rounded-lg p-3 bg-white">
                    <span className="text-sm font-medium">Recreational Trips</span>
                    <Switch checked={!!config.serviceAvailability?.recreationalTrip} onCheckedChange={(v) => setConfig((p: any) => ({ ...p, serviceAvailability: { ...p.serviceAvailability, recreationalTrip: v } }))} />
                  </div>
                </div>
              </div>
            )}

            {configSection === "intercity" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">Intercity Routes</p>
                    <p className="text-xs text-gray-500">Maintain suggested city pairs shown to customers in City-to-City booking.</p>
                  </div>
                  <Button variant="outline" onClick={addIntercityRoute}>+ Add Route</Button>
                </div>

                {(config.intercityRoutes || []).length === 0 ? (
                  <div className="rounded-md border border-dashed p-4 text-sm text-gray-500">
                    No routes added yet. Click <span className="font-medium">Add Route</span> to create one.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {(config.intercityRoutes || []).map((route: any, idx: number) => (
                      <div key={`route-${idx}`} className="rounded-lg border bg-white p-3">
                        <div className="mb-2 flex items-center justify-between">
                          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Route {idx + 1}</p>
                          <Button type="button" variant="ghost" className="h-7 px-2 text-red-600 hover:text-red-700" onClick={() => removeIntercityRoute(idx)}>
                            Remove
                          </Button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                          <Input placeholder="Origin (e.g. Lahore)" value={route.origin || ""} onChange={(e) => setConfig((p: any) => ({ ...p, intercityRoutes: p.intercityRoutes.map((r: any, i: number) => (i === idx ? { ...r, origin: e.target.value } : r)) }))} />
                          <Input placeholder="Destination (e.g. Islamabad)" value={route.destination || ""} onChange={(e) => setConfig((p: any) => ({ ...p, intercityRoutes: p.intercityRoutes.map((r: any, i: number) => (i === idx ? { ...r, destination: e.target.value } : r)) }))} />
                          <div className="flex items-center justify-between rounded-md border px-3">
                            <span className="text-sm text-gray-600">Enabled</span>
                            <Switch checked={!!route.active} onCheckedChange={(v) => setConfig((p: any) => ({ ...p, intercityRoutes: p.intercityRoutes.map((r: any, i: number) => (i === idx ? { ...r, active: v } : r)) }))} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {configSection === "vehicles" && (
              <div className="space-y-3">
                <div>
                  <p className="font-semibold">Vehicle Types</p>
                  <p className="text-xs text-gray-500">
                    Enable or disable each of the four vehicle categories used across airport, city-to-city, and rent-a-car bookings.
                  </p>
                </div>

                <div className="space-y-2">
                  {normalizeVehicleTypes(config.vehicleTypes).map((vt, idx) => (
                    <div
                      key={vt.name}
                      className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-2 items-center border rounded-lg p-3 bg-white"
                    >
                      <span className="font-medium text-gray-900">{vt.name}</span>
                      <div className="flex items-center justify-between rounded-md border px-3 py-2 min-w-[130px] md:justify-self-end">
                        <span className="text-sm text-gray-600">Enabled</span>
                        <Switch
                          checked={!!vt.enabled}
                          onCheckedChange={(v) =>
                            setConfig((p: any) => ({
                              ...p,
                              vehicleTypes: normalizeVehicleTypes(p?.vehicleTypes).map((item, i) =>
                                i === idx ? { ...item, enabled: v } : item
                              ),
                            }))
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-1">
              <Button onClick={saveConfig} disabled={savingConfig} className="min-w-40">
                {savingConfig ? "Saving..." : "Save Configuration"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
