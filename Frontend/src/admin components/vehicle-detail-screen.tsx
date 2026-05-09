"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useNavigation } from "./navigation-context"
import { useEffect, useState } from "react"
import axios from "axios"
import { toast } from "@/components/ui/use-toast"
import {
  ArrowLeft,
  Car,
  MapPin,
  User,
  Edit,
  Settings,
  Gauge,
  Route,
  Banknote,
  List,
} from "lucide-react"
import { SkyMoveLogoMark } from "@/components/SkyMoveLogoLoader"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { useMobile } from "../hooks/use-mobile"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  adminDetailHeaderInner,
  adminDetailHeaderWrapper,
  adminDetailPageBody,
  adminPageBackground,
} from "./lib/admin-shell"

function displayMetric(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—"
  if (typeof value === "number" && !Number.isFinite(value)) return "—"
  return String(value)
}

function vehicleHeadline(v: { make?: string; model?: string } | null): string {
  if (!v) return "Vehicle"
  const s = [v.make, v.model]
    .map((x) => (x == null ? "" : String(x).trim()))
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
  return s || "Vehicle"
}

function vehicleSubtitle(v: {
  licensePlate?: string
  year?: string | number
  type?: string
} | null): string {
  if (!v) return ""
  const bits: string[] = []
  if (v.licensePlate) bits.push(v.licensePlate)
  if (v.year != null && v.year !== "") bits.push(String(v.year))
  if (v.type) bits.push(String(v.type).replace(/-/g, " "))
  return bits.join(" · ")
}

export default function VehicleDetailScreen() {
  const { goBack, screenData, navigateTo } = useNavigation()
  const isMobile = useMobile()

  const [vehicle, setVehicle] = useState<any | null>(null)
  const [rides, setRides] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [assignOpen, setAssignOpen] = useState(false)
  const [approvedDrivers, setApprovedDrivers] = useState<any[]>([])
  const [driversLoading, setDriversLoading] = useState(false)

  // const baseURL = (import.meta as any).env?.VITE_API_BASE || "http://localhost:5000"
  const baseURL = (import.meta as any).env?.VITE_API_BASE || "http://localhost:5000"; // Use your backend URL here

  useEffect(() => {
    const id = screenData?.id || screenData?._id || screenData?.vehicleId
    if (!id) {
      setLoading(false)
      return
    }

    const fetchData = async () => {
      try {
        setLoading(true)
        const token = localStorage.getItem('token')
        const headers = token ? { Authorization: `Bearer ${token}` } : {}

        const [vehicleRes, ridesRes] = await Promise.all([
          axios.get(`${baseURL}/api/vehicle/${id}`, { headers }),
          axios.get(`${baseURL}/api/vehicle/${id}/rides`, { headers }),
        ])

        setVehicle(vehicleRes.data)
        setRides(ridesRes.data?.rides || [])
      } catch (err: any) {
        console.error('Error fetching vehicle or rides:', err)
        toast({ title: 'Error', description: err.response?.data?.message || 'Failed to fetch vehicle', variant: 'destructive' })
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [screenData])

  useEffect(() => {
    // fetch approved drivers when dialog opens
    if (!assignOpen) return

    const fetchApprovedDrivers = async () => {
      try {
        setDriversLoading(true)
        const token = localStorage.getItem('token')
        const headers = token ? { Authorization: `Bearer ${token}` } : {}
        const res = await axios.get(`${baseURL}/api/driver/approved`, { headers })
        const drivers = res.data.drivers || []
        // safety: exclude drivers that already have a vehicle assigned
        setApprovedDrivers(drivers.filter((d: any) => !d.vehicle))
      } catch (err: any) {
        console.error('Error fetching drivers:', err)
        toast({ title: 'Error', description: err.response?.data?.message || 'Failed to fetch drivers', variant: 'destructive' })
      } finally {
        setDriversLoading(false)
      }
    }

    fetchApprovedDrivers()
  }, [assignOpen])

  const statusBadgeClass =
    vehicle?.status === "approved"
      ? "bg-green-100 text-green-800 border-green-200"
      : vehicle?.status === "pending"
        ? "bg-orange-100 text-orange-800 border-orange-200"
        : vehicle?.status === "rejected"
          ? "bg-red-100 text-red-800 border-red-200"
          : "bg-gray-100 text-gray-800 border-gray-200"

  return (
    <div className={adminPageBackground}>
      {/* Header */}
      <div className={adminDetailHeaderWrapper}>
        <div className={`${adminDetailHeaderInner} flex flex-col gap-4 md:flex-row md:items-center md:justify-between`}>
          <div className="flex min-w-0 flex-1 items-start gap-3 md:items-center md:gap-4">
            <Button variant="ghost" size="sm" onClick={goBack} className="shrink-0 rounded-none">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
            <div className="flex min-w-0 flex-1 items-center gap-3 md:gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-50 to-amber-100 ring-1 ring-orange-100">
                <Car className="h-7 w-7 text-[#f97015]" />
              </div>
              <div className="min-w-0 flex-1">
                {loading && !vehicle ? (
                  <div className="space-y-2 py-1">
                    <div className="h-7 w-48 max-w-full animate-pulse rounded bg-gray-200" />
                    <div className="h-4 w-64 max-w-full animate-pulse rounded bg-gray-100" />
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-2 gap-y-1">
                      <h1 className="text-xl font-bold tracking-tight text-gray-900 md:text-2xl">
                        {vehicleHeadline(vehicle)}
                      </h1>
                      {vehicle?.status && (
                        <Badge variant="outline" className={`rounded-md border capitalize ${statusBadgeClass}`}>
                          {vehicle.status}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-0.5 text-sm text-gray-500 md:text-base">
                      {vehicleSubtitle(vehicle) || "No plate or year on file"}
                    </p>
                    {vehicle?.location ? (
                      <div className="mt-1 flex items-center gap-1.5 text-sm text-gray-600">
                        <MapPin className="h-4 w-4 shrink-0 text-gray-400" />
                        <span className="truncate">{vehicle.location}</span>
                      </div>
                    ) : null}
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2 md:ml-4">
            <Button variant="outline" size="sm" className="rounded-md border-gray-200 bg-white" disabled>
              <Edit className="mr-2 h-4 w-4" />
              Edit
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="rounded-md border-gray-200 bg-white"
              disabled={updating || !vehicle}
              onClick={async () => {
              const status = prompt('Enter new status (pending, approved, rejected):')
              if (!status) return
              if (!['pending','approved','rejected'].includes(status)) {
                toast({ title: 'Invalid status', description: 'Allowed: pending, approved, rejected', variant: 'destructive' })
                return
              }

              try {
                setUpdating(true)
                const token = localStorage.getItem('token')
                const headers = token ? { Authorization: `Bearer ${token}` } : {}
                const res = await axios.patch(`${baseURL}/api/vehicle/status/${vehicle._id}`, { status }, { headers })
                setVehicle(res.data.vehicle)
                toast({ title: 'Success', description: 'Status updated', variant: 'default' })
              } catch (err: any) {
                toast({ title: 'Error', description: err.response?.data?.message || 'Failed to update', variant: 'destructive' })
              } finally {
                setUpdating(false)
              }
            }}
            >
              <Settings className="mr-2 h-4 w-4" />
              {updating ? "…" : "Status"}
            </Button>
          </div>
        </div>
      </div>

      <div className={`${adminDetailPageBody} space-y-6`}>
        {/* Compact stats — full width */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            {
              label: "Total rides",
              value: loading ? "—" : rides.length,
              icon: List,
            },
            {
              label: "Total distance",
              value: displayMetric(vehicle?.totalDistance),
              icon: Route,
            },
            {
              label: "Total earnings",
              value: displayMetric(vehicle?.totalEarnings),
              icon: Banknote,
            },
            {
              label: "Fuel efficiency",
              value: displayMetric(vehicle?.fuelEfficiency),
              icon: Gauge,
            },
          ].map(({ label, value, icon: Icon }) => (
            <Card key={label} className="overflow-hidden rounded-lg border border-gray-200/80 bg-white shadow-sm">
              <CardContent className="flex items-center gap-3 p-3 md:p-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-50 text-gray-600">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 text-left">
                  <p className="text-lg font-semibold tabular-nums text-gray-900 md:text-xl">{value}</p>
                  <p className="text-xs text-gray-500 md:text-sm">{label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start">
          {/* Main: ride history (fills the empty area) */}
          <div className="space-y-6 lg:col-span-2">
            <Card className="overflow-hidden rounded-lg border border-gray-200/80 bg-white shadow-sm">
              <CardHeader className="border-b border-gray-100 bg-gray-50/80 py-4">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base font-semibold md:text-lg">Ride history</CardTitle>
                  {loading ? (
                    <SkyMoveLogoMark variant="micro" className="scale-90" />
                  ) : (
                    <span className="text-sm text-gray-500">{rides.length} record{rides.length === 1 ? "" : "s"}</span>
                  )}
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="max-h-[min(28rem,55vh)] overflow-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="sticky top-0 z-10 border-b border-gray-200 bg-gray-50/95 backdrop-blur">
                      <tr>
                        <th className="px-4 py-3 font-medium text-gray-600">Service</th>
                        <th className="px-4 py-3 font-medium text-gray-600">Date</th>
                        <th className="px-4 py-3 font-medium text-gray-600">Status</th>
                        <th className="px-4 py-3 font-medium text-gray-600">Plate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-12 text-center text-gray-500">
                            <div className="flex flex-col items-center gap-2">
                              <SkyMoveLogoMark variant="minimal" />
                              <span>Loading rides…</span>
                            </div>
                          </td>
                        </tr>
                      ) : rides.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-12 text-center text-gray-500">
                            <Route className="mx-auto mb-2 h-10 w-10 text-gray-300" />
                            <p className="font-medium text-gray-700">No rides yet</p>
                            <p className="mt-1 text-sm">Trips assigned to this vehicle will show up here.</p>
                          </td>
                        </tr>
                      ) : (
                        rides.map((r) => (
                          <tr key={r.id || r._id} className="border-b border-gray-100 transition-colors hover:bg-orange-50/30">
                            <td className="px-4 py-3 font-medium text-gray-900">
                              {r.serviceType ? String(r.serviceType).replace(/-/g, " ") : "—"}
                            </td>
                            <td className="px-4 py-3 text-gray-600">
                              {r.date ? new Date(r.date).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—"}
                            </td>
                            <td className="px-4 py-3">
                              <Badge variant="secondary" className="rounded-md capitalize">
                                {r.status || "—"}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 text-gray-600">{r.plateNumber || "—"}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6 lg:col-span-1">
            <Card className="rounded-lg border border-gray-200/80 bg-white shadow-sm">
              <CardHeader className="border-b border-gray-100 py-4">
                <CardTitle className="text-base font-semibold">Vehicle details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-0 pt-2">
                {[
                  ["Make", vehicle?.make],
                  ["Model", vehicle?.model],
                  ["Year", vehicle?.year],
                  ["Color", vehicle?.color],
                  ["License plate", vehicle?.licensePlate],
                  ["Type", vehicle?.type ? String(vehicle.type).replace(/-/g, " ") : null],
                ].map(([label, val], i) => (
                  <div key={String(label)}>
                    {i > 0 ? <Separator className="my-3" /> : null}
                    <div className="flex items-start justify-between gap-3 text-sm">
                      <span className="text-gray-500">{label}</span>
                      <span className="max-w-[55%] text-right font-medium text-gray-900">
                        {displayMetric(val)}
                      </span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="rounded-lg border border-gray-200/80 bg-white shadow-sm">
              <CardHeader className="border-b border-gray-100 py-4">
                <CardTitle className="text-base font-semibold">Assigned driver</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                {vehicle?.assignedDriver ? (
                  <div className="flex flex-col gap-4">
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 rounded-lg border border-transparent p-2 text-left transition-colors hover:border-orange-200 hover:bg-orange-50/50"
                      onClick={() => navigateTo("driver-detail", vehicle.assignedDriver)}
                    >
                      <Avatar className="h-11 w-11 border border-gray-100">
                        <AvatarImage src={vehicle.assignedDriver.picture?.url || vehicle.assignedDriver.avatar} />
                        <AvatarFallback className="bg-gray-100 text-gray-600">
                          <User className="h-5 w-5" />
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-gray-900">
                          {vehicle.assignedDriver.fullName || vehicle.assignedDriver.name}
                        </p>
                        <p className="text-sm text-[#f97015]">View profile →</p>
                      </div>
                    </button>
                    <Button
                      variant="outline"
                      className="w-full rounded-md border-gray-200"
                      onClick={async () => {
                        if (!confirm('Unassign vehicle from driver?')) return
                        try {
                          const token = localStorage.getItem('token')
                          const headers = token ? { Authorization: `Bearer ${token}` } : {}
                          const res = await axios.post(`${baseURL}/api/vehicle/unassign/${vehicle._id}`, {}, { headers })
                          setVehicle(res.data.vehicle)
                          toast({ title: 'Success', description: 'Vehicle unassigned', variant: 'default' })
                        } catch (err: any) {
                          toast({ title: 'Error', description: err.response?.data?.message || 'Failed to unassign', variant: 'destructive' })
                        }
                      }}
                    >
                      Unassign driver
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 text-sm text-gray-600">
                    <p>No driver is linked to this vehicle.</p>
                    <Button variant="default" className="w-full rounded-md bg-[#f97015] hover:bg-[#e8640f]" onClick={() => setAssignOpen(true)}>
                      Assign driver
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Assign driver</DialogTitle>
          </DialogHeader>
          <div className="w-full">
            {!vehicle ? (
              <p className="py-4 text-center text-gray-500">Load a vehicle first.</p>
            ) : driversLoading ? (
              <div className="flex items-center justify-center gap-2 py-8 text-gray-500">
                <SkyMoveLogoMark variant="micro" />
                Loading drivers…
              </div>
            ) : approvedDrivers.length === 0 ? (
              <div className="py-6 text-center text-gray-500">No approved drivers without a vehicle.</div>
            ) : (
              <div className="space-y-2">
                {approvedDrivers.map((d: any) => (
                  <div
                    key={d._id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-gray-100 bg-gray-50/50 p-3"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-gray-900">{d.fullName}</div>
                      <div className="truncate text-sm text-gray-500">{d.email || d.phoneNumber}</div>
                    </div>
                    <Button
                      size="sm"
                      className="shrink-0 rounded-md bg-[#f97015] hover:bg-[#e8640f]"
                      onClick={async () => {
                        if (!confirm(`Assign ${d.fullName} to this vehicle?`)) return
                        try {
                          const token = localStorage.getItem("token")
                          const headers = token ? { Authorization: `Bearer ${token}` } : {}
                          const res = await axios.post(`${baseURL}/api/vehicle/assign/${vehicle._id}/${d._id}`, {}, { headers })
                          setVehicle(res.data.vehicle)
                          setAssignOpen(false)
                          toast({ title: "Success", description: "Driver assigned", variant: "default" })
                        } catch (err: any) {
                          toast({
                            title: "Error",
                            description: err.response?.data?.message || "Failed to assign",
                            variant: "destructive",
                          })
                        }
                      }}
                    >
                      Assign
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
