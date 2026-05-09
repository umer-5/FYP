"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

import { Button } from "@/components/ui/button"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

import { Badge } from "@/components/ui/badge"

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

import {
  Home,
  Inbox,
  BarChart3,
  Bell,
  MoreHorizontal,
  TrendingUp,
  Users,
  DollarSign,
  ChevronDown,
  Star,
  MapPin,
  Car,
  Fuel,
  Calendar,
  X,
  FileText,
  Phone,
  CreditCard,
  CheckCircle,
  XCircle,
  Mail,
  AlertTriangle,
  Eye,
  UserPlus,
  Menu,
  Navigation,
  Search,
  LogOut,
} from "lucide-react"

import { SkyMoveLogoLoader } from "../components/SkyMoveLogoLoader"
import { useState, useEffect, useMemo } from "react"
import axios from "axios"

import { useMobile } from "../hooks/use-mobile"

import { useNavigation } from "./navigation-context"

import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import DriverDocumentsDetail from "./DriverDocumentsDetail"
import { MapLocationPicker } from "../components"

import { issueModalSubtitle, rideTableSummary } from "./lib/admin-display"
import { adminDashboardRoot, adminMainColumn, adminMainInner, adminSidebarBase } from "./lib/admin-shell"
import ReportsAnalyticsPanel from "./reports-analytics-panel"
import { logoutUser } from "../lib/authSession"
import { filterEnabledVehicleTypeKeys, isVehicleTypeEnabledForBooking } from "../lib/vehicleTypeAvailability"


const AdminIssuesList = ({ baseURL, toast, navigateTo }: any) => {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState({ status: "", serviceType: "", reporterType: "" });
  const [selectedIssue, setSelectedIssue] = useState<any>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [adminResponse, setAdminResponse] = useState("");
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    fetchIssues();
  }, [filter]);

  const fetchIssues = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const params = new URLSearchParams();
      if (filter.status) params.append("status", filter.status);
      if (filter.serviceType) params.append("serviceType", filter.serviceType);
      if (filter.reporterType) params.append("reporterType", filter.reporterType);

      const res = await axios.get(`${baseURL}/api/issue?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setIssues(res.data.data || []);
    } catch (err) {
      console.error("Error fetching issues:", err);
      toast({
        title: "Error",
        description: "Failed to load issues",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateIssue = async (issueId: string, updates: any) => {
    try {
      setUpdating(true);
      const token = localStorage.getItem("token");
      await axios.put(`${baseURL}/api/issue/${issueId}`, updates, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast({
        title: "Success",
        description: "Issue updated successfully",
      });
      fetchIssues();
      setShowDetail(false);
    } catch (err: any) {
      console.error("Error updating issue:", err);
      toast({
        title: "Error",
        description: err.response?.data?.error || "Failed to update issue",
        variant: "destructive",
      });
    } finally {
      setUpdating(false);
    }
  };

  const handleResolveIssue = async (issueId: string) => {
    try {
      const token = localStorage.getItem("token");
      await axios.put(`${baseURL}/api/issue/resolve/${issueId}`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast({
        title: "Success",
        description: "Issue marked as resolved",
      });
      fetchIssues();
    } catch (err: any) {
      console.error("Error resolving issue:", err);
      toast({
        title: "Error",
        description: err.response?.data?.error || "Failed to resolve issue",
        variant: "destructive",
      });
    }
  };

  const handleNavigateToRide = (issue: any) => {
    if (issue.rideId) {
      navigateTo("ride-detail", { id: issue.rideId._id || issue.rideId });
    }
  };

  const handleNavigateToVehicle = (issue: any) => {
    if (issue.vehicleId) {
      const vehicleId = issue.vehicleId._id || issue.vehicleId;
      navigateTo("vehicle-detail", { id: vehicleId });
    } else {
      toast({
        title: "No Vehicle",
        description: "This issue is not associated with a vehicle",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <Card className="rounded-none shadow-none">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label>Status</Label>
              <select
                value={filter.status}
                onChange={(e) => setFilter({ ...filter, status: e.target.value })}
                className="w-full px-3 py-2 border rounded-md mt-1"
              >
                <option value="">All Status</option>
                <option value="open">Open</option>
                <option value="in-progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <div>
              <Label>Service Type</Label>
              <select
                value={filter.serviceType}
                onChange={(e) => setFilter({ ...filter, serviceType: e.target.value })}
                className="w-full px-3 py-2 border rounded-md mt-1"
              >
                <option value="">All Services</option>
                <option value="airport-transfer">Airport Transfer</option>
                <option value="rent-a-car">Rent a Car</option>
                <option value="city-to-city">City to City</option>
                <option value="trip">Recreational Trip</option>
                <option value="vehicle">Vehicle</option>
              </select>
            </div>
            <div>
              <Label>Reporter</Label>
              <select
                value={filter.reporterType}
                onChange={(e) => setFilter({ ...filter, reporterType: e.target.value })}
                className="w-full px-3 py-2 border rounded-md mt-1"
              >
                <option value="">All Reporters</option>
                <option value="driver">Driver</option>
                <option value="passenger">Passenger</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Issues List */}
      {loading ? (
        <div className="text-center py-8">
          <SkyMoveLogoLoader variant="compact" showWordmark={false} />
        </div>
      ) : issues.length === 0 ? (
        <Card className="rounded-none shadow-none">
          <CardContent className="p-6">
            <div className="text-center py-8">
              <AlertTriangle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No issues found</h3>
              <p className="text-gray-500">Issues will appear here when reported</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {issues.map((issue: any) => (
            <Card key={issue._id} className="rounded-none shadow-none">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge className="capitalize">
                        {issue.reporterType}
                      </Badge>
                      <Badge className={issue.status === 'open' ? 'bg-blue-100 text-blue-800' : issue.status === 'resolved' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                        {issue.status}
                      </Badge>
                      <span className="text-sm text-gray-500">
                        {new Date(issue.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="font-medium text-gray-900 mb-1">
                      {issue.subject || `${issue.issueType} Issue`}
                    </h3>
                    <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                      {issue.description}
                    </p>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span>Reporter: {issue.reporterId?.fullName || issue.reporterId?.name || 'Unknown'}</span>
                      <span>Type: {issue.issueType}</span>
                      <span>Service: {issue.serviceType}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {issue.rideId && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleNavigateToRide(issue)}
                      >
                        <Navigation className="w-4 h-4 mr-1" />
                        View Ride
                      </Button>
                    )}
                    {issue.vehicleId && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleNavigateToVehicle(issue)}
                      >
                        <Car className="w-4 h-4 mr-1" />
                        View Vehicle
                      </Button>
                    )}
                    <Button
                      size="sm"
                      onClick={() => {
                        setSelectedIssue(issue);
                        setAdminResponse(issue.adminResponse || "");
                        setShowDetail(true);
                      }}
                    >
                      Manage
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Issue Management Modal */}
      {showDetail && selectedIssue && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h2 className="text-xl font-semibold mb-1">
                    {selectedIssue.subject || `${selectedIssue.issueType} Issue`}
                  </h2>
                  <p className="text-sm text-gray-500">{issueModalSubtitle(selectedIssue)}</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowDetail(false);
                    setSelectedIssue(null);
                    setAdminResponse("");
                  }}
                >
                  <XCircle className="w-5 h-5" />
                </Button>
              </div>

              <div className="space-y-6">
                {/* Issue Details */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Reporter</p>
                    <p className="text-sm capitalize">
                      {selectedIssue.reporterType} - {selectedIssue.reporterId?.fullName || selectedIssue.reporterId?.name || 'Unknown'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Status</p>
                    <Badge className={selectedIssue.status === 'open' ? 'bg-blue-100 text-blue-800' : selectedIssue.status === 'resolved' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                      {selectedIssue.status}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Issue Type</p>
                    <p className="text-sm capitalize">{selectedIssue.issueType}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Service Type</p>
                    <p className="text-sm capitalize">{selectedIssue.serviceType}</p>
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-gray-500 mb-2">Description</p>
                  <p className="text-sm text-gray-900 whitespace-pre-wrap p-3 bg-gray-50 rounded">
                    {selectedIssue.description}
                  </p>
                </div>

                {/* Admin Response */}
                <div>
                  <Label htmlFor="adminResponse">Admin Response</Label>
                  <Textarea
                    id="adminResponse"
                    value={adminResponse}
                    onChange={(e) => setAdminResponse(e.target.value)}
                    rows={4}
                    className="mt-2"
                    placeholder="Type your response to the reporter..."
                  />
                </div>

                {/* Status Update */}
                <div>
                  <Label>Update Status</Label>
                  <div className="flex gap-2 mt-2">
                    <Button
                      size="sm"
                      variant={selectedIssue.status === 'open' ? 'default' : 'outline'}
                      onClick={() => handleUpdateIssue(selectedIssue._id, { status: 'open' })}
                      disabled={updating}
                    >
                      Open
                    </Button>
                    <Button
                      size="sm"
                      variant={selectedIssue.status === 'in-progress' ? 'default' : 'outline'}
                      onClick={() => handleUpdateIssue(selectedIssue._id, { status: 'in-progress' })}
                      disabled={updating}
                    >
                      In Progress
                    </Button>
                    <Button
                      size="sm"
                      variant={selectedIssue.status === 'resolved' ? 'default' : 'outline'}
                      onClick={() => handleResolveIssue(selectedIssue._id)}
                      disabled={updating}
                    >
                      Resolve
                    </Button>
                    <Button
                      size="sm"
                      variant={selectedIssue.status === 'closed' ? 'default' : 'outline'}
                      onClick={() => handleUpdateIssue(selectedIssue._id, { status: 'closed' })}
                      disabled={updating}
                    >
                      Close
                    </Button>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4 border-t">
                  <Button
                    onClick={() => handleUpdateIssue(selectedIssue._id, { adminResponse })}
                    disabled={updating || !adminResponse}
                    className="flex-1"
                  >
                    {updating ? "Saving..." : "Save Response"}
                  </Button>
                  {selectedIssue.rideId && (
                    <Button
                      variant="outline"
                      onClick={() => handleNavigateToRide(selectedIssue)}
                    >
                      <Navigation className="w-4 h-4 mr-2" />
                      View Ride
                    </Button>
                  )}
                  {selectedIssue.vehicleId && (
                    <Button
                      variant="outline"
                      onClick={() => handleNavigateToVehicle(selectedIssue)}
                    >
                      <Car className="w-4 h-4 mr-2" />
                      View Vehicle
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

const AdminReassignmentRequests = ({ baseURL, toast, navigateTo }: any) => {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<"pending" | "approved" | "denied">("pending");
  const [approvingId, setApprovingId] = useState<string | null>(null);

  useEffect(() => {
    fetchRequests();
  }, [filter]);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const res = await axios.get(
        `${baseURL}/api/reassignment-request/admin?status=${filter}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setRequests(res.data.data || []);
    } catch (err) {
      console.error("Error fetching reassignment requests:", err);
      toast({ title: "Error", description: "Failed to load reassignment requests", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (requestId: string) => {
    if (!confirm("Are you sure you want to approve this reassignment? The driver will be unassigned from this ride.")) {
      return;
    }

    try {
      setApprovingId(requestId);
      const token = localStorage.getItem("token");
      
      // Approve the reassignment request - backend should handle unassigning driver
      await axios.put(
        `${baseURL}/api/reassignment-request/admin/${requestId}`,
        { status: "approved" },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast({
        title: "Success",
        description: "Request approved and driver unassigned successfully",
      });
      
      // Refresh the list
      fetchRequests();
    } catch (err: any) {
      console.error("Error approving request:", err);
      toast({
        title: "Error",
        description: err.response?.data?.error || "Failed to approve request",
        variant: "destructive",
      });
    } finally {
      setApprovingId(null);
    }
  };

  const handleNavigateToRide = async (req: any) => {
    try {
      // Fetch the full ride details from the admin rides endpoint
      const token = localStorage.getItem("token");
      const res = await axios.get(`${baseURL}/api/admin/rides`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const allRides = res.data?.data || [];
      const rideId = req.bookingId;
      
      // Find the matching ride
      const fullRide = allRides.find((r: any) => 
        (r._id?.toString() === rideId?.toString()) || 
        (r.id?.toString() === rideId?.toString())
      );
      
      if (fullRide) {
        // Navigate with the complete ride object
        navigateTo("ride-detail", fullRide);
      } else {
        // Fallback: navigate with basic data from bookingSnapshot
        const fallbackRide = {
          _id: req.bookingId,
          id: req.bookingId,
          type: req.serviceType === "recreational" ? "recreational" : req.serviceType,
          pickupLocation: req.bookingSnapshot?.pickup || "",
          dropoffLocation: req.bookingSnapshot?.dropoff || "",
          vehicleType: req.bookingSnapshot?.vehicleType || "",
          status: "pending",
          assignedDriver: req.driver?._id || req.driver,
          customer: req.bookingSnapshot?.customer || null,
        };
        navigateTo("ride-detail", fallbackRide);
      }
    } catch (err) {
      console.error("Error fetching ride details:", err);
      // Fallback navigation with available data
      const fallbackRide = {
        _id: req.bookingId,
        id: req.bookingId,
        type: req.serviceType === "recreational" ? "recreational" : req.serviceType,
        pickupLocation: req.bookingSnapshot?.pickup || "",
        dropoffLocation: req.bookingSnapshot?.dropoff || "",
        vehicleType: req.bookingSnapshot?.vehicleType || "",
        status: "pending",
        assignedDriver: req.driver?._id || req.driver,
        customer: req.bookingSnapshot?.customer || null,
      };
      navigateTo("ride-detail", fallbackRide);
    }
  };

  return (
    <div className="space-y-4">
      {/* Status filter pills */}
      <Card className="rounded-none shadow-none">
        <CardContent className="p-4">
          <div className="flex gap-2">
            {(["pending", "approved", "denied"] as const).map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`px-4 py-1.5 rounded text-sm font-medium capitalize transition-colors ${
                  filter === s
                    ? s === "pending"
                      ? "bg-orange-100 text-orange-800"
                      : s === "approved"
                      ? "bg-green-100 text-green-800"
                      : "bg-red-100 text-red-800"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {s}
              </button>
            ))}
            <button
              onClick={fetchRequests}
              disabled={loading}
              className="ml-auto text-sm text-gray-500 hover:text-gray-700"
            >
              {loading ? "…" : "↻ Refresh"}
            </button>
          </div>
        </CardContent>
      </Card>

      {/* List */}
      {loading ? (
        <div className="text-center py-8">
          <SkyMoveLogoLoader variant="compact" showWordmark={false} />
        </div>
      ) : requests.length === 0 ? (
        <Card className="rounded-none shadow-none">
          <CardContent className="p-6">
            <div className="text-center py-8">
              <AlertTriangle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No {filter} requests</h3>
              <p className="text-gray-500">Reassignment requests will appear here</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {requests.map((req: any) => {
            const pickupTime = req.bookingSnapshot?.pickupTime
              ? new Date(req.bookingSnapshot.pickupTime)
              : null;
            const minutesLeft = pickupTime
              ? Math.max(0, Math.floor((pickupTime.getTime() - Date.now()) / (1000 * 60)))
              : null;

            return (
              <Card key={req._id} className="rounded-none shadow-none">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    {/* Left: info */}
                    <div className="flex-1 min-w-0">
                      {/* Header row */}
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <Badge
                          className={
                            req.status === "pending"
                              ? "bg-orange-100 text-orange-800"
                              : req.status === "approved"
                              ? "bg-green-100 text-green-800"
                              : "bg-red-100 text-red-800"
                          }
                        >
                          {req.status}
                        </Badge>
                        {req.bookingSnapshot?.vehicleType && (
                          <Badge className="bg-gray-100 text-gray-700">
                            {req.bookingSnapshot.vehicleType}
                          </Badge>
                        )}
                        <span className="text-xs text-gray-500">
                          {new Date(req.createdAt).toLocaleString()}
                        </span>
                      </div>

                      {/* Driver */}
                      <div className="flex items-center gap-2 mb-2">
                        <Avatar className="w-7 h-7">
                          <AvatarImage src={req.driver?.picture?.url || "/placeholder.svg"} className="rounded-full" />
                          <AvatarFallback className="rounded-full text-xs">
                            {(req.driver?.fullName || "D").split(" ").map((n: string) => n[0]).join("")}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-sm font-medium text-gray-900">{req.driver?.fullName || "Unknown"}</span>
                        {req.driver?.phoneNumber && (
                          <span className="text-xs text-gray-500">• {req.driver.phoneNumber}</span>
                        )}
                      </div>

                      {/* Route */}
                      {req.bookingSnapshot && (
                        <p className="text-sm text-gray-600 mb-1">
                          <span className="font-medium">{req.bookingSnapshot.pickup}</span>
                          {" → "}
                          <span className="font-medium">{req.bookingSnapshot.dropoff}</span>
                          {minutesLeft !== null && (
                            <span className={`ml-2 text-xs font-semibold ${minutesLeft < 50 ? "text-red-600" : "text-green-700"}`}>
                              ({minutesLeft} min to pickup)
                            </span>
                          )}
                        </p>
                      )}

                      {/* Reason */}
                      <p className="text-sm text-gray-600 italic">"{req.reason}"</p>
                    </div>

                    {/* Right: actions */}
                    <div className="flex flex-col gap-2 flex-shrink-0">
                      {/* "View Ride" - navigates with full ride details */}
                      <Button
                        size="sm"
                        variant="outline"
                        className="bg-transparent text-blue-700 border-blue-300 hover:bg-blue-50"
                        onClick={() => handleNavigateToRide(req)}
                      >
                        View Ride →
                      </Button>

                      {/* Approve - only while pending */}
                      {req.status === "pending" && (
                        <Button
                          size="sm"
                          className="bg-green-600 hover:bg-green-700 text-white"
                          onClick={() => handleApprove(req._id)}
                          disabled={approvingId === req._id}
                        >
                          {approvingId === req._id ? "Approving..." : "Approve"}
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

// Type definitions
interface DriverApplication {
  id: string
  name: string
  phone: string
  avatar?: string
  cnic: string
  applicationDate: string
  documents: Array<{
    type: string
    url: string
    isApproved: boolean
  }>
  status: string
  allDocumentsApproved?: boolean
}

export default function AdminDashboard() {
  const { navigateTo } = useNavigation()
  const { toast } = useToast()

  const [activeTab, setActiveTab] = useState("Overview")

  const [activeSidebarTab, setActiveSidebarTab] = useState("Home")

  const [showDriverApplications, setShowDriverApplications] = useState(false)

  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(null)

  const [sidebarOpen, setSidebarOpen] = useState(false)

  const isMobile = useMobile()
  const [loading, setLoading] = useState(false)

  const [fareConfig, setFareConfig] = useState<any | null>(null)
  const [allowedVehicleTypes, setAllowedVehicleTypes] = useState<string[]>([])
  const [fareForm, setFareForm] = useState<{ basePerKm: number; surgeMultiplier: number; vehicleMultipliers: Record<string, number> }>({
    basePerKm: 4,
    surgeMultiplier: 1,
    vehicleMultipliers: {},
  })
  const [fareLoading, setFareLoading] = useState(false)
  const [fareSaving, setFareSaving] = useState(false)
  const [fareDirty, setFareDirty] = useState(false)

  // Rent-a-car specific state
  const [rentFareConfig, setRentFareConfig] = useState<any | null>(null)
  const [rentFareForm, setRentFareForm] = useState<{ baseRatePerHour: number; surgeMultiplier: number; minimumFare: number; vehicleMultipliers: Record<string, number> }>({
    baseRatePerHour: 500,
    surgeMultiplier: 1,
    minimumFare: 1000,
    vehicleMultipliers: {},
  })
  const [rentFareLoading, setRentFareLoading] = useState(false)
  const [rentFareSaving, setRentFareSaving] = useState(false)
  const [rentFareDirty, setRentFareDirty] = useState(false)

  const [selectedFareTab, setSelectedFareTab] = useState<'airport' | 'rentacar'>('airport')

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    notificationPreference: "email",
  })
  const [twoFAEnabled, setTwoFAEnabled] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [otpCode, setOtpCode] = useState("")
  const [passwordResetOtpSent, setPasswordResetOtpSent] = useState(false)
  const [passwordResetOtp, setPasswordResetOtp] = useState("")
  const [passwordChangeStep, setPasswordChangeStep] = useState<1 | 2 | 3>(1) // Step 1: Current password, Step 2: OTP, Step 3: New password
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")

  // Dashboard stats state
  const [dashboardStats, setDashboardStats] = useState({
    totalRides: 0,
    activeDrivers: 0,
    totalRevenue: 0,
    totalCustomers: 0,
    pendingDrivers: 0,
  })

  // Driver applications state
  const [driverApplications, setDriverApplications] = useState<DriverApplication[]>([])
  const [applicationsLoading, setApplicationsLoading] = useState(false)
  // Drivers state (live from API)
  const [driversState, setDriversState] = useState<any[]>([])
  const [driversLoading, setDriversLoading] = useState(false)
  // Fleet (vehicles) state
  const [vehicles, setVehicles] = useState<any[]>([])
  const [vehiclesLoading, setVehiclesLoading] = useState(false)
  // Rides state (live from API)
  const [rides, setRides] = useState<any[]>([])
  const [ridesLoading, setRidesLoading] = useState(false)

  const [customersState, setCustomersState] = useState<any[]>([])
  const [customersLoading, setCustomersLoading] = useState(false)

  /** Client-side table filters (display only; does not change API payloads) */
  const [rideStatusFilter, setRideStatusFilter] = useState<"all" | "completed" | "in-progress">("all")
  const [driverStatusFilter, setDriverStatusFilter] = useState<"all" | "Approved" | "Pending" | "Suspended">("all")
  const [vehicleStatusFilter, setVehicleStatusFilter] = useState<"all" | "approved" | "pending" | "rejected">("all")
  const [tripStatusFilter, setTripStatusFilter] = useState<"all" | "upcoming" | "ongoing" | "completed" | "cancelled">("all")
  const [customerSearchQuery, setCustomerSearchQuery] = useState("")

  // Recreational trips state
  const [trips, setTrips] = useState<any[]>([])
  const [tripsLoading, setTripsLoading] = useState(false)
  const [showTripModal, setShowTripModal] = useState(false)
  const [tripForm, setTripForm] = useState<any>({
    tripName: "",
    description: "",
    startLocation: "",
    startCoordinates: null,
    endLocation: "",
    endCoordinates: null,
    startDateTime: "",
    endDateTime: "",
    pricePerSeat: 0,
    totalSeats: 0,
  })

  // Map picker state for selecting start/end locations
  const [showMapPicker, setShowMapPicker] = useState(false)
  const [mapPickerField, setMapPickerField] = useState<'start' | 'end'>('start')

  const openMapPicker = (field: 'start' | 'end') => {
    setMapPickerField(field)
    setShowMapPicker(true)
    setShowTripModal(false)
  }

  const handleMapSelect = (payload: { address: string; lat: number; lng: number }) => {
    if (mapPickerField === 'start') {
      setTripForm((p: any) => ({ ...p, startLocation: payload.address, startCoordinates: { lat: payload.lat, lng: payload.lng } }))
    } else {
      setTripForm((p: any) => ({ ...p, endLocation: payload.address, endCoordinates: { lat: payload.lat, lng: payload.lng } }))
    }
    setShowMapPicker(false)
    setShowTripModal(true)
  }

  // const baseURL = (import.meta as any).env?.VITE_API_BASE || "http://localhost:5000"
  const baseURL = "http://localhost:5000"
  // Fetch admin profile and dashboard stats on mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = localStorage.getItem("token")
        if (!token) return

        // Fetch profile
        const profileRes = await axios.get(`${baseURL}/api/admin/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (profileRes?.data) {
          setProfile({
            name: profileRes.data.name || "",
            email: profileRes.data.email || "",
            phone: profileRes.data.phone || "",
            notificationPreference: profileRes.data.notificationPreference || "email",
          })
          setTwoFAEnabled(profileRes.data.twoFactorEnabled || false)
        }

        // Fetch dashboard stats
        const statsRes = await axios.get(`${baseURL}/api/admin/dashboard/stats`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (statsRes?.data?.stats) {
          setDashboardStats(statsRes.data.stats)
        }
      } catch (err: any) {
        console.error("[AdminDashboard] fetch data error", err?.response || err)
      }
    }
    fetchData()
  }, [baseURL])

  // Fetch pending applications when modal opens
  useEffect(() => {
    if (showDriverApplications) {
      fetchPendingApplications()
    }
  }, [showDriverApplications])

  // When admin visits Recreational Trips tab, load trips
  useEffect(() => {
    if (activeTab === "RecreationalTrips") {
      fetchTrips()
    }
  }, [activeTab])

  // Fetch vehicles on mount and when baseURL changes
  useEffect(() => {
    fetchVehicles()
    fetchDrivers()
    fetchRides()
    fetchCustomers()
  }, [baseURL])

  const handleProfileSave = async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem("token")
      const res = await axios.put(
        `${baseURL}/api/admin/profile/update`,
        {
          name: profile.name,
          email: profile.email,
          phone: profile.phone,
          notificationPreference: profile.notificationPreference,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      toast({ title: "Success", description: res?.data?.message || "Profile updated successfully" })
    } catch (err: any) {
      console.error("[AdminDashboard] profile save error", err?.response || err)
      toast({
        title: "Error",
        description: err?.response?.data?.message || err.message || "Failed to save profile",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleValidateCurrentPassword = async () => {
    if (!currentPassword) {
      toast({
        title: "Error",
        description: "Please enter your current password",
        variant: "destructive",
      })
      return
    }
    setLoading(true)
    try {
      const token = localStorage.getItem("token")
      // Validate current password by attempting login with it
      const identifier = profile.email || profile.phone
      await axios.post(
        `${baseURL}/api/admin/login`,
        { identifier, password: currentPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      // Password is correct, now send OTP
      const res = await axios.post(
        `${baseURL}/api/admin/password-reset/request`,
        { preference: profile.notificationPreference },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setPasswordChangeStep(2)
      toast({ title: "OTP Sent", description: res?.data?.message || "Verification code sent to your phone/email" })
    } catch (err: any) {
      console.error("[AdminDashboard] validate password error", err?.response || err)
      toast({
        title: "Error",
        description: err?.response?.data?.message || "Invalid current password",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyOTPAndProceed = async () => {
    if (passwordResetOtp.length !== 6) {
      toast({
        title: "Error",
        description: "Please enter valid 6-digit OTP",
        variant: "destructive",
      })
      return
    }
    setLoading(true)
    try {
      const token = localStorage.getItem("token")
      const identifier = profile.email || profile.phone

      // Verify OTP
      await axios.post(
        `${baseURL}/api/admin/verify-password-reset-otp`,
        { otp: passwordResetOtp, identifier },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      
      // OTP verified, move to step 3
      setPasswordChangeStep(3)
      toast({ title: "Success", description: "OTP verified! Now enter your new password." })
    } catch (err: any) {
      console.error("[AdminDashboard] verify OTP error", err?.response || err)
      toast({
        title: "Error",
        description: err?.response?.data?.message || "Invalid OTP",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleUpdatePassword = async () => {
    if (newPassword !== confirmPassword) {
      toast({
        title: "Error",
        description: "Passwords do not match",
        variant: "destructive",
      })
      return
    }
    if (newPassword.length < 8) {
      toast({
        title: "Error",
        description: "Password must be at least 8 characters",
        variant: "destructive",
      })
      return
    }
    setLoading(true)
    try {
      const token = localStorage.getItem("token")
      const identifier = profile.email || profile.phone

      // Update password
      const res = await axios.post(
        `${baseURL}/api/admin/update-password-after-reset`,
        { identifier, newPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      )

      // Store new token if returned
      if (res?.data?.token) {
        localStorage.setItem("token", res.data.token)
        axios.defaults.headers.common["Authorization"] = `Bearer ${res.data.token}`
      }

      // Reset form
      setCurrentPassword("")
      setPasswordResetOtp("")
      setNewPassword("")
      setConfirmPassword("")
      setPasswordChangeStep(1)

      toast({ title: "Success", description: "Password updated successfully! Please log in again with your new password." })
    } catch (err: any) {
      console.error("[AdminDashboard] update password error", err?.response || err)
      toast({
        title: "Error",
        description: err?.response?.data?.message || err.message || "Failed to update password",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      toast({
        title: "Error",
        description: "Passwords do not match",
        variant: "destructive",
      })
      return
    }
    if (passwordResetOtp.length !== 6) {
      toast({
        title: "Error",
        description: "Please enter valid 6-digit OTP",
        variant: "destructive",
      })
      return
    }
    setLoading(true)
    try {
      const token = localStorage.getItem("token")
      const identifier = profile.email || profile.phone

      // First verify OTP
      await axios.post(
        `${baseURL}/api/admin/verify-password-reset-otp`,
        { otp: passwordResetOtp, identifier },
        { headers: { Authorization: `Bearer ${token}` } }
      )

      // Then update password
      const res = await axios.post(
        `${baseURL}/api/admin/update-password-after-reset`,
        { identifier, newPassword },
        { headers: { Authorization: `Bearer ${token}` } }
      )

      // Store new token if returned
      if (res?.data?.token) {
        localStorage.setItem("token", res.data.token)
        axios.defaults.headers.common["Authorization"] = `Bearer ${res.data.token}`
      }

      // Reset form
      setPasswordResetOtp("")
      setPasswordResetOtpSent(false)
      setNewPassword("")
      setConfirmPassword("")

      toast({ title: "Success", description: "Password updated successfully!" })
    } catch (err: any) {
      console.error("[AdminDashboard] change password error", err?.response || err)
      toast({
        title: "Error",
        description: err?.response?.data?.message || err.message || "Failed to change password",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleToggle2FA = async (val: boolean) => {
    setLoading(true)
    try {
      const token = localStorage.getItem("token")
      if (val) {
        // Enable 2FA: generate OTP
        const res = await axios.post(
          `${baseURL}/api/2fa/generate`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        )
        setOtpSent(true)
        toast({ title: "2FA Code Sent", description: res?.data?.message || "Verification code sent to your phone" })
      } else {
        // Disable 2FA
        const res = await axios.post(
          `${baseURL}/api/2fa/disable`,
          {},
          { headers: { Authorization: `Bearer ${token}` } }
        )
        setTwoFAEnabled(false)
        toast({ title: "Success", description: res?.data?.message || "2FA disabled" })
      }
    } catch (err: any) {
      console.error("[AdminDashboard] 2FA toggle error", err?.response || err)
      toast({
        title: "Error",
        description: err?.response?.data?.error || err.message || "Failed to toggle 2FA",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleVerify2FA = async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem("token")
      const res = await axios.post(
        `${baseURL}/api/2fa/verify`,
        { token: otpCode },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setTwoFAEnabled(true)
      setOtpCode("")
      setOtpSent(false)
      toast({ title: "Success", description: res?.data?.message || "2FA enabled successfully" })
    } catch (err: any) {
      console.error("[AdminDashboard] 2FA verify error", err?.response || err)
      toast({
        title: "Error",
        description: err?.response?.data?.error || err.message || "Failed to verify 2FA",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleConnectStripe = async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem("token")
      const res = await axios.post(
        `${baseURL}/api/admin/stripe/connect`,
        { email: profile.email },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      if (res?.data?.url) {
        // Redirect to Stripe onboarding
        window.location.href = res.data.url
      } else {
        toast({ title: "Success", description: res?.data?.message || "Stripe account connected" })
      }
    } catch (err: any) {
      console.error("[AdminDashboard] Stripe connect error", err?.response || err)
      toast({
        title: "Error",
        description: err?.response?.data?.message || err.message || "Failed to connect Stripe account",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleVerifyStripeStatus = async () => {
    setLoading(true)
    try {
      const token = localStorage.getItem("token")
      const res = await axios.get(
        `${baseURL}/api/admin/stripe/status`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      if (res?.data?.linked) {
        toast({ title: "Success", description: "Stripe account is verified and ready for payments!" })
      } else {
        toast({
          title: "Pending",
          description: "Stripe account connection is pending. Please complete the setup.",
          variant: "default",
        })
      }
    } catch (err: any) {
      console.error("[AdminDashboard] Stripe status error", err?.response || err)
      toast({
        title: "Error",
        description: err?.response?.data?.message || err.message || "Failed to verify Stripe status",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Placeholder for navigation function

  const navigateToOld = (path: string, params?: any) => {
    console.log(`Navigating to ${path} with params:`, params)

    // In a real app, you would use a router like Next.js router

    // Example: router.push(`/${path}/${params.id}`)
  }

  // Map API drivers into UI-friendly shape
  const drivers = useMemo(
    () =>
      driversState.map((d) => ({
        id: d._id || d.id,
        name: d.fullName || d.name || "Unknown",
        avatar: d.picture?.url || d.avatar || "/placeholder.svg",
        status: d.complianceStatus || (d.isSuspended ? "Suspended" : d.isApproved ? "Approved" : "Pending"),
        rating: d.rating || 0,
        totalRides: d.totalRides || 0,
        location: d.location || "-",
        joinDate: d.createdAt ? new Date(d.createdAt).toLocaleDateString() : "",
        earnings: d.earnings ? `$${d.earnings}` : "-",
        raw: d,
      })),
    [driversState]
  )

  const filteredRides = useMemo(() => {
    if (rideStatusFilter === "all") return rides
    if (rideStatusFilter === "completed") return rides.filter((r) => r.status === "Completed")
    if (rideStatusFilter === "in-progress") return rides.filter((r) => r.status === "In Progress")
    return rides
  }, [rides, rideStatusFilter])

  const filteredDrivers = useMemo(() => {
    if (driverStatusFilter === "all") return drivers
    return drivers.filter((d) => d.status === driverStatusFilter)
  }, [drivers, driverStatusFilter])

  const filteredVehicles = useMemo(() => {
    if (vehicleStatusFilter === "all") return vehicles
    return vehicles.filter((v) => (String(v.status || "").toLowerCase() === vehicleStatusFilter))
  }, [vehicles, vehicleStatusFilter])

  const filteredTrips = useMemo(() => {
    if (tripStatusFilter === "all") return trips
    return trips.filter((t) => String(t.status || "").toLowerCase() === tripStatusFilter)
  }, [trips, tripStatusFilter])

  const filteredCustomers = useMemo(() => {
    const q = customerSearchQuery.trim().toLowerCase()
    if (!q) return customersState
    return customersState.filter((c: any) => {
      const name = String(c.fullName || c.name || "").toLowerCase()
      const email = String(c.email || "").toLowerCase()
      const phone = String(c.phoneNumber || c.phone || "").toLowerCase()
      return name.includes(q) || email.includes(q) || phone.includes(q)
    })
  }, [customersState, customerSearchQuery])

  const driverStatsSummary = useMemo(() => {
    const total = drivers.length
    const approved = drivers.filter((d) => d.status === "Approved").length
    const pending = drivers.filter((d) => d.status === "Pending").length
    const ratings = drivers.map((d) => Number(d.rating)).filter((r) => !Number.isNaN(r) && r > 0)
    const avgRating = ratings.length ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1) : "—"
    return { total, approved, pending, avgRating }
  }, [drivers])

  // vehicles state (live from API)

  // Fetch pending driver applications
  const fetchPendingApplications = async () => {
    try {
      setApplicationsLoading(true)
      const token = localStorage.getItem("token")
      if (!token) {
        toast({
          title: "Error",
          description: "Authentication token not found",
          variant: "destructive",
        })
        return
      }

      const response = await axios.get(`${baseURL}/api/admin/applications/pending`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.data.success) {
        setDriverApplications(response.data.data || [])
      } else {
        toast({
          title: "Error",
          description: response.data.message || "Failed to fetch applications",
          variant: "destructive",
        })
      }
    } catch (error: any) {
      console.error("Error fetching applications:", error)
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to fetch applications",
        variant: "destructive",
      })
    } finally {
      setApplicationsLoading(false)
    }
  }

  // Fetch vehicles (fleet)
  const fetchVehicles = async () => {
    try {
      setVehiclesLoading(true)
      const token = localStorage.getItem("token")
      if (!token) return

      const response = await axios.get(`${baseURL}/api/vehicle`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (Array.isArray(response.data)) {
        setVehicles(response.data)
      } else if (response.data?.vehicles) {
        setVehicles(response.data.vehicles)
      } else {
        setVehicles(response.data || [])
      }
    } catch (error: any) {
      console.error("Error fetching vehicles:", error)
      toast({ title: "Error", description: error.response?.data?.message || "Failed to fetch vehicles", variant: "destructive" })
    } finally {
      setVehiclesLoading(false)
    }
  }

  // Fetch drivers (admin)
  const fetchDrivers = async () => {
    try {
      setDriversLoading(true)
      const token = localStorage.getItem("token")
      if (!token) return

      const response = await axios.get(`${baseURL}/api/admin/drivers`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (Array.isArray(response.data)) {
        setDriversState(response.data)
      } else if (response.data?.drivers) {
        setDriversState(response.data.drivers)
      } else if (response.data?.data) {
        setDriversState(response.data.data)
      } else {
        setDriversState(response.data?.drivers || response.data || [])
      }
    } catch (error: any) {
      console.error("Error fetching drivers:", error)
      toast({ title: "Error", description: error.response?.data?.message || "Failed to fetch drivers", variant: "destructive" })
    } finally {
      setDriversLoading(false)
    }
  }

  // Fetch rides from all booking types
  const fetchRides = async () => {
    try {
      setRidesLoading(true)
      const token = localStorage.getItem("token")
      if (!token) return

      // Fetch all rides from the new admin endpoint
      const response = await axios.get(`${baseURL}/api/admin/rides`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.data?.data) {
        const transformedRides = response.data.data.map((ride: any) => {
          // Normalize status to title case for display
          const normalizeStatus = (status: string) => {
            const statusMap: Record<string, string> = {
              "pending": "Pending",
              "driver-assigned": "Driver Assigned",
              "confirmed": "Confirmed",
              "in-progress": "In Progress",
              "completed": "Completed",
              "cancelled": "Cancelled",
            }
            return statusMap[status?.toLowerCase()] || status || "Pending"
          }

          const pickupLocation = ride.pickupLocation || ride.originCity || ""
          const dropoffLocation = ride.dropoffLocation || ride.destinationCity || ""
          
          // Get customer name with fallback
          const customerName = ride.customer?.fullName || ride.customer?.name || "Unknown"
          // const customerAvatar = ride.customer?.picture || "/placeholder.svg"
          
          // Get driver name with fallback
          const driverName = ride.assignedDriver?.fullName || ride.assignedDriver?.name || "Unassigned"
          // const driverAvatar = ride.assignedDriver?.picture || "/placeholder.svg"
          const driverAvatar = ride.assignedDriver?.picture?.url || "/placeholder.svg"
          const customerAvatar = ride.customer?.picture || "/placeholder.svg"
          console.log("Driver profile:", ride.assignedDriver?.picture);
          console.log("Driver name:", ride.assignedDriver?.fullName);
          console.log("Customer profile:", ride.customer?.picture);
          
          return {
            // Keep the full original ride object so detail screen can access all fields
            ...ride,
            // Preserve the full original customer object from backend
            _originalCustomer: ride.customer,
            _originalDriver: ride.assignedDriver,
            // Display-only fields for the table
            id: ride._id || ride.id,
            driverId: ride.assignedDriver?._id || ride.driverId,
            driver: {
              name: driverName,
              avatar: driverAvatar,
            },
            customer: {
              ...ride.customer, // Include full customer object properties
              name: customerName,
              avatar: customerAvatar,
              // ...ride.customer, // Include full customer object properties
            },
            route: `${pickupLocation} → ${dropoffLocation}`?.replace(/undefined → |→ undefined/g, "").trim() || "N/A",
            status: normalizeStatus(ride.status),
            amount: (ride.finalFare || ride.totalFare) ? `$${(ride.finalFare || ride.totalFare).toFixed(2)}` : "$0.00",
            type: ride.type,
            createdAt: ride.createdAt,
          }
          console.log("Raw ride from backend:", {
            id: ride._id,
            assignedDriverPicture: ride.assignedDriver?.picture,
            customerPicture: ride.customer?.picture,
          })
        })

        // Take only the latest 10 rides for display
        // setRides(transformedRides.slice(0, 10))
        setRides(transformedRides)
      }
    } catch (error: any) {
      console.error("Error fetching rides:", error)
      // Don't show error toast for rides as it might not be critical
    } finally {
      setRidesLoading(false)
    }
  }

  const fetchCustomers = async () => {
    try {
      setCustomersLoading(true)
      const token = localStorage.getItem("token")
      if (!token) return
      const response = await axios.get(`${baseURL}/api/admin/customers`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (Array.isArray(response.data)) {
        setCustomersState(response.data)
      } else if (response.data?.customers) {
        setCustomersState(response.data.customers)
      } else if (response.data?.data) {
        setCustomersState(response.data.data)
      } else {
        setCustomersState([])
      }
    } catch (error: any) {
      console.error("Error fetching customers:", error)
      toast({ title: "Error", description: error.response?.data?.message || "Failed to fetch customers", variant: "destructive" })
    } finally {
      setCustomersLoading(false)
    }
  }

  // Fetch recreational trips (admin)
  const fetchTrips = async () => {
    try {
      setTripsLoading(true)
      const token = localStorage.getItem("token")
      if (!token) return
      const res = await axios.get(`${baseURL}/api/recreationaltrips`, { headers: { Authorization: `Bearer ${token}` } })
      setTrips(res.data?.data || res.data || [])
    } catch (err: any) {
      console.error("Error fetching trips:", err)
      toast({ title: "Error", description: err.response?.data?.message || "Failed to fetch trips", variant: "destructive" })
    } finally {
      setTripsLoading(false)
    }
  }

  const openCreateTripModal = () => {
    setTripForm({
      tripName: "",
      description: "",
      startLocation: "",
      endLocation: "",
      startDateTime: "",
      endDateTime: "",
      pricePerSeat: 0,
      totalSeats: 0,
    })
    setShowTripModal(true)
  }

  const handleSaveTrip = async () => {
    if (!tripForm.tripName || !tripForm.startLocation || !tripForm.endLocation || !tripForm.startDateTime || tripForm.pricePerSeat <= 0 || tripForm.totalSeats <= 0) {
      toast({ title: "Error", description: "Please fill required fields", variant: "destructive" })
      return
    }
    try {
      setTripsLoading(true)
      const token = localStorage.getItem("token")
      if (!token) return
      const payload: any = {
        tripName: tripForm.tripName,
        description: tripForm.description,
        startLocation: tripForm.startLocation,
        endLocation: tripForm.endLocation,
        startDateTime: tripForm.startDateTime,
        endDateTime: tripForm.endDateTime || null,
        pricePerSeat: Number(tripForm.pricePerSeat),
        totalSeats: Number(tripForm.totalSeats),
      }
      if (tripForm.startCoordinates) payload.startCoordinates = tripForm.startCoordinates
      if (tripForm.endCoordinates) payload.endCoordinates = tripForm.endCoordinates
      const res = await axios.post(`${baseURL}/api/recreationaltrips/admin`, payload, { headers: { Authorization: `Bearer ${token}` } })
      toast({ title: "Success", description: res?.data?.message || "Trip created" })
      setShowTripModal(false)
      fetchTrips()
    } catch (err: any) {
      console.error("Error saving trip:", err)
      toast({ title: "Error", description: err.response?.data?.message || "Failed to save trip", variant: "destructive" })
    } finally {
      setTripsLoading(false)
    }
  }

  const handleCancelTrip = async (tripId: string) => {
    if (!confirm("Are you sure you want to cancel this trip? This will attempt to refund paid users.")) return
    try {
      const token = localStorage.getItem("token")
      if (!token) return
      const res = await axios.put(`${baseURL}/api/recreationaltrips/admin/cancel/${tripId}`, {}, { headers: { Authorization: `Bearer ${token}` } })
      toast({ title: "Success", description: res?.data?.message || "Trip cancelled" })
      fetchTrips()
    } catch (err: any) {
      console.error("Error cancelling trip:", err)
      toast({ title: "Error", description: err.response?.data?.message || "Failed to cancel trip", variant: "destructive" })
    }
  }

  // Fetch and manage fare configuration
  const fetchFareConfig = async () => {
    try {
      setFareLoading(true)
      const token = localStorage.getItem('token')
      if (!token) return
      const res = await axios.get(`${baseURL}/api/fare`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = res.data
      setFareConfig(data)
      setAllowedVehicleTypes(Array.isArray(data?.allowedVehicleTypes) ? data.allowedVehicleTypes : [])
      setFareForm({
        basePerKm: data?.basePerKm ?? 4,
        surgeMultiplier: data?.surgeMultiplier ?? 1,
        vehicleMultipliers: { ...(data?.vehicleMultipliers || {}) },
      })
      setFareDirty(false)
    } catch (err: any) {
      console.error('Error fetching fare config', err)
      toast({ title: 'Error', description: err.response?.data?.message || 'Failed to fetch fare config', variant: 'destructive' })
    } finally {
      setFareLoading(false)
    }
  }

  // Rent-a-car fetch/save
  const fetchRentFareConfig = async () => {
    try {
      setRentFareLoading(true)
      const token = localStorage.getItem('token')
      if (!token) return
      const res = await axios.get(`${baseURL}/api/fare/rent`, { headers: { Authorization: `Bearer ${token}` } })
      const data = res.data
      setRentFareConfig(data)
      setRentFareForm({
        baseRatePerHour: data?.baseRatePerHour ?? rentFareForm.baseRatePerHour,
        surgeMultiplier: data?.surgeMultiplier ?? rentFareForm.surgeMultiplier,
        minimumFare: data?.minimumFare ?? rentFareForm.minimumFare,
        vehicleMultipliers: { ...(data?.vehicleMultipliers || {}) },
      })
      setRentFareDirty(false)
    } catch (err: any) {
      console.error('Error fetching rent-a-car config', err)
      toast({ title: 'Error', description: err.response?.data?.message || 'Failed to fetch rent-a-car config', variant: 'destructive' })
    } finally {
      setRentFareLoading(false)
    }
  }

  const handleSaveRentFareConfig = async () => {
    if (!(rentFareForm.baseRatePerHour > 0)) {
      toast({ title: 'Error', description: 'Base rate per hour must be a positive number', variant: 'destructive' })
      return
    }
    if (rentFareForm.minimumFare !== undefined && rentFareForm.minimumFare < 0) {
      toast({ title: 'Error', description: 'Minimum fare must be non-negative', variant: 'destructive' })
      return
    }

    setRentFareSaving(true)
    try {
      const token = localStorage.getItem('token')
      if (!token) return
      const payload = {
        baseRatePerHour: Number(rentFareForm.baseRatePerHour),
        surgeMultiplier: Number(rentFareForm.surgeMultiplier),
        minimumFare: Number(rentFareForm.minimumFare),
        vehicleMultipliers: rentFareForm.vehicleMultipliers,
      }
      const res = await axios.put(`${baseURL}/api/fare/rent`, payload, { headers: { Authorization: `Bearer ${token}` } })
      setRentFareConfig(res.data.config || res.data)
      setRentFareForm({
        baseRatePerHour: res.data.config?.baseRatePerHour ?? payload.baseRatePerHour,
        surgeMultiplier: res.data.config?.surgeMultiplier ?? payload.surgeMultiplier,
        minimumFare: res.data.config?.minimumFare ?? payload.minimumFare,
        vehicleMultipliers: res.data.config?.vehicleMultipliers ?? payload.vehicleMultipliers,
      })
      setRentFareDirty(false)
      toast({ title: 'Success', description: res?.data?.message || 'Rent-a-car fare configuration saved' })
    } catch (err: any) {
      console.error('Error saving rent-a-car config', err)
      toast({ title: 'Error', description: err.response?.data?.message || 'Failed to save rent-a-car config', variant: 'destructive' })
    } finally {
      setRentFareSaving(false)
    }
  }

  useEffect(() => {
    // fetch fare config on mount
    fetchFareConfig()
    fetchRentFareConfig()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseURL])

  const handleVehicleMultiplierChange = (type: string, val: number) => {
    setFareForm((prev) => ({ ...prev, vehicleMultipliers: { ...prev.vehicleMultipliers, [type]: Number(val) } }))
    setFareDirty(true)
  }

  // Note: Adding new vehicle types via the admin Fare UI is intentionally disabled.
  // Vehicle types are derived from the registered vehicles in the system.
  // If you need to support a new vehicle type, add a vehicle of that type to the fleet or update the backend allowedVehicleTypes.

  const handleRemoveVehicleType = (type: string) => {
    // Removal of allowed vehicle types is not permitted -- frontend should only edit multipliers for allowed types.
    if (allowedVehicleTypes.includes(type)) {
      toast({ title: 'Error', description: "Cannot remove multiplier for vehicle types defined by the backend", variant: 'destructive' })
      return
    }
    const { [type]: _, ...rest } = fareForm.vehicleMultipliers
    setFareForm((prev) => ({ ...prev, vehicleMultipliers: rest }))
    setFareDirty(true)
  }

  const handleSaveFareConfig = async () => {
    // basic validation
    if (!(fareForm.basePerKm > 0)) {
      toast({ title: 'Error', description: 'Base per km must be a positive number', variant: 'destructive' })
      return
    }
    setFareSaving(true)
    try {
      const token = localStorage.getItem('token')
      if (!token) return
      // Only include multiplier keys for backend-defined allowed vehicle types
      const filteredMultipliers: Record<string, number> = {};
      (allowedVehicleTypes || []).forEach((t: string) => {
        filteredMultipliers[t] = Number(fareForm.vehicleMultipliers?.[t] ?? 1)
      })

      const payload = {
        basePerKm: Number(fareForm.basePerKm),
        vehicleMultipliers: filteredMultipliers,
        surgeMultiplier: Number(fareForm.surgeMultiplier),
      }

      const res = await axios.put(`${baseURL}/api/fare`, payload, { headers: { Authorization: `Bearer ${token}` } })
      setFareConfig(res.data.config || res.data)
      setFareForm({
        basePerKm: res.data.config?.basePerKm ?? payload.basePerKm,
        surgeMultiplier: res.data.config?.surgeMultiplier ?? payload.surgeMultiplier,
        vehicleMultipliers: res.data.config?.vehicleMultipliers ?? payload.vehicleMultipliers,
      })
      setFareDirty(false)
      toast({ title: 'Success', description: res?.data?.message || 'Fare configuration saved' })
    } catch (err: any) {
      console.error('Error saving fare config', err)
      toast({ title: 'Error', description: err.response?.data?.message || 'Failed to save fare config', variant: 'destructive' })
    } finally {
      setFareSaving(false)
    }
  }

  const handleCancelFareEdit = () => {
    if (fareConfig) {
      setFareForm({
        basePerKm: fareConfig.basePerKm ?? 4,
        surgeMultiplier: fareConfig.surgeMultiplier ?? 1,
        vehicleMultipliers: { ...(fareConfig.vehicleMultipliers || {}) },
      })
    } else {
      setFareForm({ basePerKm: 4, surgeMultiplier: 1, vehicleMultipliers: {} })
    }
    setFareDirty(false)
  }

  // Vehicle types present in DB (unique, non-empty)
  const vehicleTypesFromDB = useMemo(() => {
    try {
      const types = vehicles
        .map((v) => (v?.type || "").toString().trim())
        .filter((t) => t && t.length > 0)
      return Array.from(new Set(types))
    } catch (e) {
      return []
    }
  }, [vehicles])

  /** Subset of allowed types that are enabled for customer booking (Reports → Vehicle Types). */
  const bookingOfferedVehicleTypes = useMemo(
    () => (allowedVehicleTypes || []).filter((t) => isVehicleTypeEnabledForBooking(t, fareConfig?.vehicleTypes)),
    [allowedVehicleTypes, fareConfig?.vehicleTypes]
  )

  const rentUiVehicleTypes = useMemo(
    () => filterEnabledVehicleTypeKeys(Object.keys(rentFareForm.vehicleMultipliers || {}), fareConfig?.vehicleTypes),
    [rentFareForm.vehicleMultipliers, fareConfig?.vehicleTypes]
  )

  // Derived vehicle metrics
  const totalVehicles = vehicles.length
  const approvedVehicles = vehicles.filter((v) => v.status === 'approved').length
  const pendingVehicles = vehicles.filter((v) => v.status === 'pending').length

  // Approve driver application
  const handleApproveDriver = async (driverId: string) => {
    try {
      setLoading(true)
      const token = localStorage.getItem("token")
      if (!token) {
        toast({
          title: "Error",
          description: "Authentication token not found",
          variant: "destructive",
        })
        return
      }

      const response = await axios.post(
        `${baseURL}/api/admin/applications/${driverId}/approve`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      if (response.data.success) {
        toast({
          title: "Success",
          description: "Driver application approved successfully",
        })
        // Refresh the applications list
        fetchPendingApplications()
        // Refresh drivers list
        fetchDrivers()
      } else {
        toast({
          title: "Error",
          description: response.data.message || "Failed to approve driver",
          variant: "destructive",
        })
      }
    } catch (error: any) {
      console.error("Error approving driver:", error)
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to approve driver",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Reject driver application
  const handleRejectDriver = async (driverId: string) => {
    const reason = prompt("Please enter the reason for rejection:")
    if (!reason || reason.trim() === "") {
      return
    }

    try {
      setLoading(true)
      const token = localStorage.getItem("token")
      if (!token) {
        toast({
          title: "Error",
          description: "Authentication token not found",
          variant: "destructive",
        })
        return
      }

      const response = await axios.post(
        `${baseURL}/api/admin/applications/${driverId}/reject`,
        { reason },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      if (response.data.success) {
        toast({
          title: "Success",
          description: "Driver application rejected successfully",
        })
        // Refresh the applications list
        fetchPendingApplications()
      } else {
        toast({
          title: "Error",
          description: response.data.message || "Failed to reject driver",
          variant: "destructive",
        })
      }
    } catch (error: any) {
      console.error("Error rejecting driver:", error)
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to reject driver",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const customers = [
    {
      id: "CU001",

      name: "Elisa Johnson",

      avatar: "/diverse-woman-portrait.png",

      email: "elisa.j@email.com",

      phone: "+92 300 1111222",

      totalRides: 45,

      totalSpent: "$1,250.75",

      joinDate: "Dec 2023",

      rating: 4.9,

      status: "Active",
    },

    {
      id: "CU002",

      name: "Namya Patel",

      avatar: "/indian-woman.jpg",

      email: "namya.p@email.com",

      phone: "+92 301 3333444",

      totalRides: 32,

      totalSpent: "$890.50",

      joinDate: "Jan 2024",

      rating: 4.7,

      status: "Active",
    },

    {
      id: "CU003",

      name: "Jhon Smith",

      avatar: "/young-man.jpg",

      email: "jhon.s@email.com",

      phone: "+92 302 5555666",

      totalRides: 18,

      totalSpent: "$425.25",

      joinDate: "Mar 2024",

      rating: 4.8,

      status: "Inactive",
    },
  ]

  const inboxMessages = [
    {
      id: "MSG001",

      from: "John Cooper",

      subject: "Vehicle maintenance request",

      preview: "Hi, I need to schedule maintenance for my vehicle...",

      time: "2 hours ago",

      unread: true,

      avatar: "/thoughtful-man.png",
    },

    {
      id: "MSG002",

      from: "Sarah Chen",

      subject: "Customer complaint resolution",

      preview: "The customer issue has been resolved successfully...",

      time: "5 hours ago",

      unread: false,

      avatar: "/asian-woman.jpg",
    },
  ]

  const reports = [
    {
      id: "RPT001",

      title: "Weekly Revenue Report",

      description: "Detailed breakdown of weekly earnings and performance",

      generatedDate: "Jan 15, 2025",

      type: "Revenue",

      status: "Ready",
    },

    {
      id: "RPT002",

      title: "Driver Performance Analysis",

      description: "Monthly analysis of driver ratings and efficiency",

      generatedDate: "Jan 10, 2025",

      type: "Performance",

      status: "Processing",
    },
  ]

  const notifications = [
    {
      id: "NOT001",

      title: "New driver application received",

      message: "Ahmed Hassan has submitted a new driver application",

      time: "30 minutes ago",

      type: "info",

      unread: true,
    },

    {
      id: "NOT002",

      title: "Vehicle maintenance due",

      message: "Toyota Camry (ABC-123) is due for scheduled maintenance",

      time: "2 hours ago",

      type: "warning",

      unread: true,
    },

    {
      id: "NOT003",

      title: "Revenue milestone reached",

      message: "Congratulations! You've reached $25,000 in monthly revenue",

      time: "1 day ago",

      type: "success",

      unread: false,
    },
  ]

  const renderSidebarContent = () => {
    switch (activeSidebarTab) {
      case "Inbox":
        return (
          <div className="space-y-4">
            {inboxMessages.map((message) => (
              <div
                key={message.id}
                className={`p-4 border border-gray-200 ${message.unread ? "bg-blue-50" : "bg-white"}`}
              >
                <div className="flex items-start gap-3">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={message.avatar || "/placeholder.svg"} className="rounded-full" />

                    <AvatarFallback className="rounded-full">{message.from[0]}</AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-gray-900 truncate">{message.from}</span>

                      <span className="text-sm text-gray-500 whitespace-nowrap ml-2">{message.time}</span>
                    </div>

                    <h4 className="font-medium text-gray-800 mb-1 truncate">{message.subject}</h4>

                    <p className="text-sm text-gray-600 line-clamp-2">{message.preview}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )

      case "Reports":
        return <ReportsAnalyticsPanel baseURL={baseURL} toast={toast} />

      // case "Notifications":
      //   return (
      //     <div className="space-y-4">
      //       {notifications.map((notification) => (
      //         <div
      //           key={notification.id}
      //           className={`p-4 border border-gray-200 ${notification.unread ? "bg-blue-50" : "bg-white"}`}
      //         >
      //           <div className="flex items-start gap-3">
      //             <div
      //               className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
      //                 notification.type === "info"
      //                   ? "bg-blue-100"
      //                   : notification.type === "warning"
      //                     ? "bg-orange-100"
      //                     : "bg-green-100"
      //               }`}
      //             >
      //               {notification.type === "info" && <Bell className="w-4 h-4 text-blue-600" />}

      //               {notification.type === "warning" && <AlertTriangle className="w-4 h-4 text-orange-600" />}

      //               {notification.type === "success" && <CheckCircle className="w-4 h-4 text-green-600" />}
      //             </div>

      //             <div className="flex-1 min-w-0">
      //               <div className="flex items-center justify-between mb-1">
      //                 <h4 className="font-medium text-gray-900 truncate pr-2">{notification.title}</h4>

      //                 <span className="text-sm text-gray-500 whitespace-nowrap">{notification.time}</span>
      //               </div>

      //               <p className="text-sm text-gray-600">{notification.message}</p>
      //             </div>
      //           </div>
      //         </div>
      //       ))}
      //     </div>
      //   )
      case "Issues":
        return <AdminIssuesList baseURL={baseURL} toast={toast} navigateTo={navigateTo} />;

      case "ReassignmentRequests":
        return <AdminReassignmentRequests baseURL={baseURL} toast={toast} navigateTo={navigateTo} />;

      case "Profile":
        return (
          <div className="space-y-6">
            {/* Admin Profile Information */}
            <Card>
              <CardHeader>
                <CardTitle>Admin Profile</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="admin-name">Name</Label>
                    <Input
                      id="admin-name"
                      value={profile.name}
                      onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                      className="mt-1"
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <Label htmlFor="admin-email">Email</Label>
                    <Input
                      id="admin-email"
                      type="email"
                      value={profile.email}
                      onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                      className="mt-1"
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <Label htmlFor="admin-phone">Phone</Label>
                    <Input
                      id="admin-phone"
                      type="tel"
                      value={profile.phone}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                      className="mt-1"
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <Label htmlFor="notification-pref">Notification Preference</Label>
                    <select
                      id="notification-pref"
                      value={profile.notificationPreference}
                      onChange={(e) => setProfile({ ...profile, notificationPreference: e.target.value })}
                      className="mt-1 w-full border border-gray-300 rounded px-2 py-2"
                      disabled={loading}
                    >
                      <option value="email">Email</option>
                      <option value="phone">Phone</option>
                    </select>
                  </div>
                </div>
                <div className="mt-4 flex justify-end">
                  <Button onClick={handleProfileSave} disabled={loading} className="rounded-none bg-orange-600 hover:bg-orange-700">
                    {loading ? "Saving..." : "Save Profile Changes"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Password Management */}
            <Card>
              <CardHeader>
                <CardTitle>Change Password</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* STEP 1: Validate Current Password */}
                {passwordChangeStep === 1 && (
                  <div className="space-y-4">
                    <p className="text-sm text-gray-600">Enter your current password to proceed with changing your password.</p>
                    <div>
                      <Label htmlFor="current-password">Current Password</Label>
                      <Input
                        id="current-password"
                        type="password"
                        placeholder="Enter your current password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="mt-1"
                        disabled={loading}
                      />
                    </div>
                    <Button
                      onClick={handleValidateCurrentPassword}
                      disabled={loading || !currentPassword}
                      className="w-full rounded-none bg-blue-600 hover:bg-blue-700"
                    >
                      {loading ? "Validating..." : "Validate & Send OTP"}
                    </Button>
                  </div>
                )}

                {/* STEP 2: Verify OTP */}
                {passwordChangeStep === 2 && (
                  <div className="space-y-4">
                    <div className="p-4 border border-green-200 bg-green-50 rounded">
                      <p className="text-sm text-green-800 font-medium mb-3">✓ Current password verified!</p>
                      <p className="text-sm text-gray-700 mb-3">
                        An OTP has been sent to your registered {profile.notificationPreference}. Enter it below to proceed.
                      </p>
                      <div>
                        <Label htmlFor="password-otp">Enter 6-Digit OTP</Label>
                        <Input
                          id="password-otp"
                          type="text"
                          placeholder="000000"
                          value={passwordResetOtp}
                          onChange={(e) => setPasswordResetOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                          className="mt-1 text-center text-lg tracking-widest font-mono"
                          maxLength={6}
                          disabled={loading}
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => {
                          setPasswordChangeStep(1)
                          setPasswordResetOtp("")
                          setCurrentPassword("")
                        }}
                        variant="outline"
                        disabled={loading}
                        className="rounded-none flex-1 bg-transparent"
                      >
                        Back
                      </Button>
                      <Button
                        onClick={handleVerifyOTPAndProceed}
                        disabled={loading || passwordResetOtp.length !== 6}
                        className="rounded-none flex-1 bg-blue-600 hover:bg-blue-700"
                      >
                        {loading ? "Verifying..." : "Verify OTP"}
                      </Button>
                    </div>
                  </div>
                )}

                {/* STEP 3: Set New Password */}
                {passwordChangeStep === 3 && (
                  <div className="space-y-4">
                    <div className="p-4 border border-blue-200 bg-blue-50 rounded">
                      <p className="text-sm text-blue-800 font-medium">✓ OTP verified successfully!</p>
                      <p className="text-sm text-gray-600 mt-2">Now enter your new password.</p>
                    </div>
                    <div>
                      <Label htmlFor="new-password">New Password</Label>
                      <Input
                        id="new-password"
                        type="password"
                        placeholder="Min 8 characters, mixed case & numbers"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="mt-1"
                        disabled={loading}
                      />
                      <p className="text-xs text-gray-500 mt-1">Password must be at least 8 characters with mixed types</p>
                    </div>
                    <div>
                      <Label htmlFor="confirm-password">Confirm Password</Label>
                      <Input
                        id="confirm-password"
                        type="password"
                        placeholder="Re-enter your new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="mt-1"
                        disabled={loading}
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => {
                          setPasswordChangeStep(2)
                          setNewPassword("")
                          setConfirmPassword("")
                        }}
                        variant="outline"
                        disabled={loading}
                        className="rounded-none flex-1 bg-transparent"
                      >
                        Back
                      </Button>
                      <Button
                        onClick={handleUpdatePassword}
                        disabled={loading || !newPassword || !confirmPassword}
                        className="rounded-none flex-1 bg-green-600 hover:bg-green-700"
                      >
                        {loading ? "Updating..." : "Update Password"}
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Security Settings */}
            <Card>
              <CardHeader>
                <CardTitle>Security Settings</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="font-medium">Two-Factor Authentication</Label>
                      <p className="text-xs text-gray-500 mt-1">Enable 2FA for enhanced security</p>
                    </div>
                    <Switch
                      id="two-factor-auth"
                      checked={twoFAEnabled}
                      onCheckedChange={handleToggle2FA}
                      disabled={loading}
                    />
                  </div>
                  {otpSent && twoFAEnabled === true && (
                    <div className="space-y-3 p-4 border border-blue-200 bg-blue-50 rounded">
                      <p className="text-sm text-gray-700">Enter the 6-digit verification code sent to your phone:</p>
                      <Input
                        placeholder="000000"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        className="text-center text-lg"
                        maxLength={6}
                        disabled={loading}
                      />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => {
                            setOtpSent(false)
                            setOtpCode("")
                            setTwoFAEnabled(false)
                          }}
                          variant="outline"
                          disabled={loading}
                          className="rounded-none flex-1 bg-transparent"
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          onClick={handleVerify2FA}
                          disabled={loading}
                          className="rounded-none flex-1 bg-green-600 hover:bg-green-700"
                        >
                          {loading ? "Verifying..." : "Verify 2FA"}
                        </Button>
                      </div>
                    </div>
                  )}
                  {!twoFAEnabled && (
                    <p className="text-xs text-gray-500 mt-2">
                      Two-Factor Authentication is disabled. Enable it for enhanced security.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Contact & Payment */}
            <Card>
              <CardHeader>
                <CardTitle>Contact & Payment</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <Label className="font-medium">Stripe Account Connection</Label>
                    <p className="text-xs text-gray-500 mt-1">Connect your Stripe account for payment processing</p>
                  </div>
                  <div className="p-4 border border-gray-200 bg-gray-50 rounded space-y-3">
                    <div>
                      <Label htmlFor="stripe-email">Stripe Account Email</Label>
                      <Input
                        id="stripe-email"
                        type="email"
                        placeholder="your@email.com"
                        value={profile.email}
                        onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                        className="mt-1"
                        disabled={loading}
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={handleConnectStripe}
                        disabled={loading || !profile.email}
                        className="rounded-none bg-blue-600 hover:bg-blue-700 flex-1"
                      >
                        {loading ? "Connecting..." : "Connect Stripe Account"}
                      </Button>
                      <Button
                        onClick={handleVerifyStripeStatus}
                        disabled={loading}
                        variant="outline"
                        className="rounded-none bg-transparent flex-1"
                      >
                        {loading ? "Checking..." : "Verify Status"}
                      </Button>
                    </div>
                    <p className="text-xs text-gray-600">
                      You will be redirected to Stripe to complete the connection and enable payment processing.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )

      default:
        return (
          <div>
            <p className="text-gray-600">
              Welcome to your ride booking admin panel. Use the navigation to access different sections.
            </p>
          </div>
        )
    }
  }

  return (
    <div className={adminDashboardRoot}>
      {isMobile && sidebarOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-40" onClick={() => setSidebarOpen(false)} />
      )}

      <div
        className={`${
          isMobile
            ? `fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 ease-in-out ${
                sidebarOpen ? "translate-x-0" : "-translate-x-full"
              }`
            : "w-64"
        } ${adminSidebarBase}`}
      >
        <div className="border-b border-gray-100 px-6 pb-5 pt-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#f97015] to-orange-600 shadow-md shadow-orange-500/20">
            <Car className="h-5 w-5 text-white" aria-hidden />
          </div>
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Admin</p>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 pb-6 pt-2">
          <button
            onClick={() => {
              setActiveSidebarTab("Home")

              if (isMobile) setSidebarOpen(false)
            }}
            className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${activeSidebarTab === "Home" ? "font-medium text-orange-600 bg-orange-50 ring-1 ring-orange-200/50 shadow-sm" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
          >
            <Home className="w-5 h-5" />

            <span className={activeSidebarTab === "Home" ? "font-medium" : ""}>Home</span>
          </button>

          <button
            onClick={() => {
              setActiveSidebarTab("Inbox")

              if (isMobile) setSidebarOpen(false)
            }}
            className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${activeSidebarTab === "Inbox" ? "font-medium text-orange-600 bg-orange-50 ring-1 ring-orange-200/50 shadow-sm" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
          >
            <Inbox className="w-5 h-5" />

            <span className={activeSidebarTab === "Inbox" ? "font-medium" : ""}>Inbox</span>
          </button>

          <button
            onClick={() => {
              setActiveSidebarTab("Reports")

              if (isMobile) setSidebarOpen(false)
            }}
            className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${activeSidebarTab === "Reports" ? "font-medium text-orange-600 bg-orange-50 ring-1 ring-orange-200/50 shadow-sm" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
          >
            <BarChart3 className="w-5 h-5" />

            <span className={activeSidebarTab === "Reports" ? "font-medium" : ""}>Reports</span>
          </button>

          {/* <button
            onClick={() => {
              setActiveSidebarTab("Notifications")

              if (isMobile) setSidebarOpen(false)
            }}
            className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${activeSidebarTab === "Notifications" ? "font-medium text-orange-600 bg-orange-50 ring-1 ring-orange-200/50 shadow-sm" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
          >
            <Bell className="w-5 h-5" />

            <span className={activeSidebarTab === "Notifications" ? "font-medium" : ""}>Notifications</span>
          </button> */}
          <button
            onClick={() => {
              setActiveSidebarTab("Issues")
              if (isMobile) setSidebarOpen(false)
            }}
            className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${activeSidebarTab === "Issues" ? "font-medium text-orange-600 bg-orange-50 ring-1 ring-orange-200/50 shadow-sm" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
          >
            <AlertTriangle className="w-5 h-5" />
            <span className={activeSidebarTab === "Issues" ? "font-medium" : ""}>Issues</span>
          </button>

          <button
            onClick={() => {
              setActiveSidebarTab("ReassignmentRequests")
              if (isMobile) setSidebarOpen(false)
            }}
            className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${activeSidebarTab === "ReassignmentRequests" ? "font-medium text-orange-600 bg-orange-50 ring-1 ring-orange-200/50 shadow-sm" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
          >
            <Car className="w-5 h-5" />
            <span className={activeSidebarTab === "ReassignmentRequests" ? "font-medium" : ""}>Reassign Requests</span>
          </button>

          <button
            onClick={() => {
              setActiveSidebarTab("Profile")
              if (isMobile) setSidebarOpen(false)
            }}
            className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${activeSidebarTab === "Profile" ? "font-medium text-orange-600 bg-orange-50 ring-1 ring-orange-200/50 shadow-sm" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
          >
            <UserPlus className="w-5 h-5" />
            <span className={activeSidebarTab === "Profile" ? "font-medium" : ""}>Profile</span>
          </button>

          <button
            onClick={() => logoutUser("/")}
            className="w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-red-600 transition-colors hover:bg-red-50"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </nav>

        {/* Bonus Card */}

        <div className="absolute bottom-6 left-4 right-4"></div>
      </div>

      <div className={adminMainColumn}>
        <div className={adminMainInner}>
        <div className="flex items-center justify-between mb-6 md:mb-8">
          <div className="flex items-center gap-4">
            {isMobile && (
              <Button variant="ghost" size="sm" onClick={() => setSidebarOpen(true)} className="p-2">
                <Menu className="w-5 h-5 text-gray-600" />
              </Button>
            )}

            <div>
              <h1 className="text-xl md:text-2xl font-bold text-gray-900">
                {activeSidebarTab === "Home"
                  ? "Ride Dashboard"
                  : activeSidebarTab === "Inbox"
                    ? "Inbox"
                    : activeSidebarTab === "Reports"
                      ? "Reports"
                      : activeSidebarTab === "Notifications"
                        ? "Notifications"
                        // : activeSidebarTab === "Profile"
                        //   ? "Admin Profile"
                        //   : "Dashboard"}
                        : activeSidebarTab === "ReassignmentRequests"
                        ? "Reassignment Requests"
                        : activeSidebarTab === "Profile"
                          ? "Admin Profile"
                          : "Dashboard"}
              </h1>
              <p className="text-sm md:text-base text-gray-600 hidden sm:block">
                {activeSidebarTab === "Home"
                  ? "Monitor real-time fleet performance and trip statistics"
                  : activeSidebarTab === "Inbox"
                    ? "Manage your messages and communications"
                    : activeSidebarTab === "Reports"
                      ? "View and download system reports"
                      : activeSidebarTab === "Notifications"
                        ? "Stay updated with system notifications"
                        // : activeSidebarTab === "Profile"
                        //   ? "Manage personal details, password, and security settings"
                        //   : ""}
                        : activeSidebarTab === "ReassignmentRequests"
                          ? "Review and act on driver-requested ride reassignments"
                          : activeSidebarTab === "Profile"
                            ? "Manage personal details, password, and security settings"
                            : ""}
              </p>
            </div>
          </div>

          {activeSidebarTab === "Home" && (
            <div className="flex gap-2 md:gap-3">
              <Button
                onClick={() => setShowDriverApplications(true)}
                className="bg-orange-600 hover:bg-orange-700 text-white text-xs md:text-sm px-3 md:px-4"
              >
                <span className="hidden sm:inline">Driver Applications</span>

                <span className="sm:hidden">Applications</span>
              </Button>

              <Button
                variant="outline"
                className="text-gray-600 bg-transparent text-xs md:text-sm px-3 md:px-4 hidden sm:flex"
                onClick={() => navigateTo("add-driver")}
              >
                + Add Driver
              </Button>

              <Button
                variant="outline"
                className="text-gray-600 bg-transparent text-xs md:text-sm px-3 md:px-4 hidden sm:flex"
                onClick={() => navigateTo("car-registration")}
              >
                + Add Vehicle
              </Button>
            </div>
          )}
        </div>

        {activeSidebarTab === "Home" ? (
          <>
            {/* Tabs */}

            <div className="flex gap-4 md:gap-8 mb-6 md:mb-8 border-b border-gray-200 overflow-x-auto">
              <button
                onClick={() => setActiveTab("Overview")}
                className={`pb-3 font-medium whitespace-nowrap ${activeTab === "Overview" ? "text-orange-600 border-b-2 border-orange-600" : "text-gray-500 hover:text-gray-700"}`}
              >
                Overview
              </button>

              <button
                onClick={() => setActiveTab("Drivers")}
                className={`pb-3 font-medium whitespace-nowrap ${activeTab === "Drivers" ? "text-orange-600 border-b-2 border-orange-600" : "text-gray-500 hover:text-gray-700"}`}
              >
                Drivers
              </button>

              <button
                onClick={() => setActiveTab("Fleet")}
                className={`pb-3 font-medium whitespace-nowrap ${activeTab === "Fleet" ? "text-orange-600 border-b-2 border-orange-600" : "text-gray-500 hover:text-gray-700"}`}
              >
                Fleet
              </button>

              <button
                onClick={() => setActiveTab("Customers")}
                className={`pb-3 font-medium whitespace-nowrap ${activeTab === "Customers" ? "text-orange-600 border-b-2 border-orange-600" : "text-gray-500 hover:text-gray-700"}`}
              >
                Customers
              </button>

              <button
                onClick={() => setActiveTab("Fare")}
                className={`pb-3 font-medium whitespace-nowrap ${activeTab === "Fare" ? "text-orange-600 border-b-2 border-orange-600" : "text-gray-500 hover:text-gray-700"}`}
              >
                Fare
              </button>
              <button
                onClick={() => setActiveTab("RecreationalTrips")}
                className={`pb-3 font-medium whitespace-nowrap ${activeTab === "RecreationalTrips" ? "text-orange-600 border-b-2 border-orange-600" : "text-gray-500 hover:text-gray-700"}`}
              >
                Recreational Trips
              </button>
            </div>

            {activeTab === "Overview" && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 mb-6 md:mb-8">
                  <Card className="rounded-none shadow-none">
                    <CardContent className="p-4 md:p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Total Rides</p>

                          <p className="text-2xl md:text-3xl font-bold text-gray-900">{dashboardStats.totalRides}</p>

                          <div className="flex items-center gap-1 mt-2">
                            <TrendingUp className="w-4 h-4 text-green-600" />

                            <span className="text-sm text-green-600">All time</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-none shadow-none">
                    <CardContent className="p-4 md:p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Active Drivers</p>

                          <p className="text-2xl md:text-3xl font-bold text-gray-900">{dashboardStats.activeDrivers}</p>

                          <div className="flex items-center gap-1 mt-2">
                            <Users className="w-4 h-4 text-gray-500" />

                            <span className="text-sm text-gray-500">Online now</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-none shadow-none">
                    <CardContent className="p-4 md:p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Revenue</p>

                          <p className="text-2xl md:text-3xl font-bold text-gray-900">${dashboardStats.totalRevenue.toLocaleString("en-US", { maximumFractionDigits: 2 })}</p>

                          <div className="flex items-center gap-1 mt-2">
                            <DollarSign className="w-4 h-4 text-green-600" />

                            <span className="text-sm text-green-600">Completed rides</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {dashboardStats.pendingDrivers > 0 && (
                  <Card className="rounded-none shadow-none mb-6 md:mb-8 bg-blue-50 border-blue-200">
                    <CardContent className="p-4 md:p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                            <UserPlus className="w-6 h-6 text-blue-600" />
                          </div>

                          <div>
                            <h3 className="font-semibold text-gray-900">New Driver Requests</h3>

                            <p className="text-sm text-gray-600">
                              {dashboardStats.pendingDrivers} pending applications need your review
                            </p>
                          </div>
                        </div>

                        <Button
                          onClick={() => setShowDriverApplications(true)}
                          className="bg-blue-600 hover:bg-blue-700 text-white rounded-none"
                        >
                          Review Applications
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                <Card className="rounded-none shadow-none border-0">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>Rides</CardTitle>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm" className="rounded-none bg-transparent">
                            <span className="hidden sm:inline">
                              {rideStatusFilter === "all"
                                ? "All trips"
                                : rideStatusFilter === "completed"
                                  ? "Completed"
                                  : "In progress"}
                            </span>

                            <span className="sm:hidden">{rideStatusFilter === "all" ? "All" : rideStatusFilter === "completed" ? "Done" : "Live"}</span>

                            <ChevronDown className="w-4 h-4 ml-2" />
                          </Button>
                        </DropdownMenuTrigger>

                        <DropdownMenuContent className="rounded-none" align="end">
                          <DropdownMenuItem onSelect={() => setRideStatusFilter("all")}>All trips</DropdownMenuItem>

                          <DropdownMenuItem onSelect={() => setRideStatusFilter("completed")}>Completed</DropdownMenuItem>

                          <DropdownMenuItem onSelect={() => setRideStatusFilter("in-progress")}>In progress</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardHeader>

                  <CardContent>
                    {ridesLoading ? (
                      <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                        <SkyMoveLogoLoader variant="compact" showWordmark={false} message="Loading rides…" />
                      </div>
                    ) : filteredRides.length === 0 ? (
                      <div className="text-center py-14 text-gray-500">
                        <Navigation className="w-10 h-10 mx-auto mb-3 text-gray-300" />
                        <p className="font-medium text-gray-700">
                          {rides.length === 0 ? "No rides yet" : "No rides match this filter"}
                        </p>
                        {rides.length > 0 && rideStatusFilter !== "all" && (
                          <Button variant="link" className="mt-2 text-orange-600" onClick={() => setRideStatusFilter("all")}>
                            Clear filter
                          </Button>
                        )}
                      </div>
                    ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[600px]">
                        <thead>
                          <tr className="border-b border-gray-200">
                            <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Driver</th>

                            <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Customer</th>

                            <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Booking</th>

                            <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Route</th>

                            <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Status</th>

                            <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Amount</th>

                            <th className="w-12"></th>
                          </tr>
                        </thead>

                        <tbody>
                          {filteredRides.map((ride, index) => (
                            <tr
                              key={ride.id ?? index}
                              className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer"
                              onClick={() => navigateTo("ride-detail", ride)}
                            >
                              <td className="py-4 px-2 md:px-4">
                                <div
                                  className="flex items-center gap-2 md:gap-3"
                                  onClick={(e) => {
                                    e.stopPropagation()

                                    const did = ride.driverId || ride._originalDriver?._id || ride.assignedDriver?._id
                                    if (!did) {
                                      toast({
                                        title: "No driver assigned",
                                        description: "This ride does not have an assigned driver to open.",
                                        variant: "destructive",
                                      })
                                      return
                                    }
                                    navigateTo("driver-detail", {
                                      id: did,
                                      _id: did,
                                      name: ride.driver.name,
                                      avatar: ride.driver.avatar,
                                    })
                                  }}
                                >
                                  <Avatar className="w-6 h-6 md:w-8 md:h-8">
                                    <AvatarImage
                                      src={ride.driver.avatar || "/placeholder.svg"}
                                      className="rounded-full"
                                    />

                                    <AvatarFallback className="rounded-full text-xs">
                                      {ride.driver.name

                                        .split(" ")

                                        .map((n: string) => n[0])

                                        .join("")}
                                    </AvatarFallback>
                                  </Avatar>

                                  <span className="font-medium text-gray-900 text-sm md:text-base truncate hover:text-orange-600">
                                    {ride.driver.name}
                                  </span>
                                </div>
                              </td>

                              <td className="py-4 px-2 md:px-4">
                                <div
                                  className="flex items-center gap-2 md:gap-3"
                                  onClick={(e) => {
                                    e.stopPropagation()

                                    navigateTo("customer-detail", { name: ride.customer.name })
                                  }}
                                >
                                  <Avatar className="w-6 h-6 md:w-8 md:h-8">
                                    <AvatarImage
                                      src={ride.customer.avatar || "/placeholder.svg"}
                                      className="rounded-full"
                                    />

                                    <AvatarFallback className="rounded-full text-xs">
                                      {ride.customer.name[0]}
                                    </AvatarFallback>
                                  </Avatar>

                                  <span className="text-gray-900 text-sm md:text-base truncate hover:text-orange-600">
                                    {ride.customer.name}
                                  </span>
                                </div>
                              </td>

                              <td className="py-4 px-2 md:px-4 text-gray-600 text-sm md:text-base max-w-[200px] md:max-w-[240px]">
                                <span className="line-clamp-2" title={ride.route || undefined}>
                                  {rideTableSummary(ride)}
                                </span>
                              </td>

                              <td className="py-4 px-2 md:px-4 text-gray-600 text-sm md:text-base">{ride.route}</td>

                              <td className="py-4 px-2 md:px-4">
                                <Badge
                                  variant={ride.status === "Completed" ? "default" : "secondary"}
                                  className={
                                    ride.status === "Completed"
                                      ? "bg-green-100 text-green-800 hover:bg-green-100 rounded-none text-xs"
                                      : "bg-orange-100 text-orange-800 hover:bg-orange-100 rounded-none text-xs"
                                  }
                                >
                                  {ride.status}
                                </Badge>
                              </td>

                              <td className="py-4 px-2 md:px-4 font-medium text-gray-900 text-sm md:text-base">
                                {ride.isRecreationalTrip ? (
                                  <div className="flex flex-col">
                                    <span className="text-xs text-gray-500">
                                      {ride.confirmedSeats}/{ride.totalSeats} seats
                                    </span>
                                    {ride.isPrivate && (
                                      <span className="text-green-600 font-bold">Private</span>
                                    )}
                                  </div>
                                ) : (
                                  ride.amount
                                )}
                              </td>

                              <td className="py-4 px-2 md:px-4">
                                <Button variant="ghost" size="sm" className="rounded-none">
                                  <MoreHorizontal className="w-4 h-4" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    )}
                  </CardContent>
                </Card>
              </>
            )}

            {activeTab === "Drivers" && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 mb-6 md:mb-8">
                  <Card className="rounded-none shadow-none">
                    <CardContent className="p-4 md:p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Total drivers</p>

                          <p className="text-2xl md:text-3xl font-bold text-gray-900">
                            {driversLoading ? "…" : driverStatsSummary.total}
                          </p>

                          <div className="flex items-center gap-1 mt-2">
                            <Users className="w-4 h-4 text-green-600" />

                            <span className="text-sm text-green-600">In directory</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-none shadow-none">
                    <CardContent className="p-4 md:p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Approved</p>

                          <p className="text-2xl md:text-3xl font-bold text-gray-900">
                            {driversLoading ? "…" : driverStatsSummary.approved}
                          </p>

                          <div className="flex items-center gap-1 mt-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>

                            <span className="text-sm text-gray-500">Ready to assign</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-none shadow-none">
                    <CardContent className="p-4 md:p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Avg. rating</p>

                          <p className="text-2xl md:text-3xl font-bold text-gray-900">
                            {driversLoading ? "…" : driverStatsSummary.avgRating}
                          </p>

                          <div className="flex items-center gap-1 mt-2">
                            <Star className="w-4 h-4 text-yellow-500 fill-current" />

                            <span className="text-sm text-gray-500">Out of 5.0</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Card className="rounded-none shadow-none border-0">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>Drivers</CardTitle>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm" className="rounded-none bg-transparent">
                            <span className="hidden sm:inline">
                              {driverStatusFilter === "all" ? "All drivers" : driverStatusFilter}
                            </span>

                            <span className="sm:hidden">{driverStatusFilter === "all" ? "All" : driverStatusFilter.slice(0, 4)}</span>

                            <ChevronDown className="w-4 h-4 ml-2" />
                          </Button>
                        </DropdownMenuTrigger>

                        <DropdownMenuContent className="rounded-none" align="end">
                          <DropdownMenuItem onSelect={() => setDriverStatusFilter("all")}>All drivers</DropdownMenuItem>

                          <DropdownMenuItem onSelect={() => setDriverStatusFilter("Approved")}>Approved</DropdownMenuItem>

                          <DropdownMenuItem onSelect={() => setDriverStatusFilter("Pending")}>Pending</DropdownMenuItem>

                          <DropdownMenuItem onSelect={() => setDriverStatusFilter("Suspended")}>Suspended</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardHeader>

                  <CardContent>
                    {driversLoading ? (
                      <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                        <SkyMoveLogoLoader variant="compact" showWordmark={false} message="Loading drivers…" />
                      </div>
                    ) : filteredDrivers.length === 0 ? (
                      <div className="text-center py-14 text-gray-500">
                        <Users className="w-10 h-10 mx-auto mb-3 text-gray-300" />
                        <p className="font-medium text-gray-700">
                          {drivers.length === 0 ? "No drivers found" : "No drivers match this filter"}
                        </p>
                        {drivers.length > 0 && driverStatusFilter !== "all" && (
                          <Button variant="link" className="mt-2 text-orange-600" onClick={() => setDriverStatusFilter("all")}>
                            Clear filter
                          </Button>
                        )}
                      </div>
                    ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[700px]">
                        <thead>
                          <tr className="border-b border-gray-200">
                            <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Driver</th>

                            <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Status</th>

                            <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Rating</th>

                            <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Total Rides</th>

                            <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Location</th>

                            <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Earnings</th>

                            <th className="w-12"></th>
                          </tr>
                        </thead>

                        <tbody>
                          {filteredDrivers.map((driver) => (
                            <tr
                              key={driver.id}
                              className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer"
                              onClick={() => navigateTo("driver-detail", driver)}
                            >
                              <td className="py-4 px-2 md:px-4">
                                <div className="flex items-center gap-2 md:gap-3">
                                  <Avatar className="w-6 h-6 md:w-8 md:h-8">
                                    <AvatarImage src={driver.avatar || "/placeholder.svg"} className="rounded-full" />

                                    <AvatarFallback className="rounded-full text-xs">
                                      {driver.name

                                        .split(" ")

                                        .map((n: string) => n[0])

                                        .join("")}
                                    </AvatarFallback>
                                  </Avatar>

                                  <div className="min-w-0">
                                    <span className="font-medium text-gray-900 text-sm md:text-base block truncate hover:text-orange-600">
                                      {driver.name}
                                    </span>

                                    <p className="text-xs md:text-sm text-gray-500">Joined {driver.joinDate}</p>
                                  </div>
                                </div>
                              </td>

                              <td className="py-4 px-2 md:px-4">
                                <Badge
                                  variant="secondary"
                                  className={
                                    driver.status === "Approved"
                                      ? "bg-green-100 text-green-800 hover:bg-green-100 rounded-none text-xs"
                                      : driver.status === "Pending"
                                        ? "bg-orange-100 text-orange-800 hover:bg-orange-100 rounded-none text-xs"
                                        : driver.status === "Suspended"
                                          ? "bg-red-100 text-red-800 hover:bg-red-100 rounded-none text-xs"
                                          : "bg-gray-100 text-gray-800 hover:bg-gray-100 rounded-none text-xs"
                                  }
                                >
                                  {driver.status}
                                </Badge>
                              </td>

                              <td className="py-4 px-2 md:px-4">
                                <div className="flex items-center gap-1">
                                  <Star className="w-4 h-4 text-yellow-500 fill-current" />

                                  <span className="text-gray-900 text-sm md:text-base">{driver.rating}</span>
                                </div>
                              </td>

                              <td className="py-4 px-2 md:px-4 text-gray-600 text-sm md:text-base">
                                {driver.totalRides}
                              </td>

                              <td className="py-4 px-2 md:px-4">
                                <div className="flex items-center gap-1">
                                  <MapPin className="w-4 h-4 text-gray-400" />

                                  <span className="text-gray-600 text-sm md:text-base truncate">{driver.location}</span>
                                </div>
                              </td>

                              <td className="py-4 px-2 md:px-4 font-medium text-gray-900 text-sm md:text-base">
                                {driver.earnings}
                              </td>

                              <td className="py-4 px-2 md:px-4">
                                <Button variant="ghost" size="sm" className="rounded-none">
                                  <MoreHorizontal className="w-4 h-4" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    )}
                  </CardContent>
                </Card>
              </>
            )}

            {activeTab === "Fleet" && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 mb-6 md:mb-8">
                  <Card className="rounded-none shadow-none">
                    <CardContent className="p-4 md:p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Total Vehicles</p>

                          <p className="text-2xl md:text-3xl font-bold text-gray-900">{vehiclesLoading ? 'Loading...' : totalVehicles}</p>

                          <div className="flex items-center gap-1 mt-2">
                            <Car className="w-4 h-4 text-blue-600" />

                            <span className="text-sm text-blue-600">+3 this month</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-none shadow-none">
                    <CardContent className="p-4 md:p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Active Vehicles</p>

                          <p className="text-2xl md:text-3xl font-bold text-gray-900">{vehiclesLoading ? 'Loading...' : approvedVehicles}</p>

                          <div className="flex items-center gap-1 mt-2">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>

                            <span className="text-sm text-gray-500">On the road</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-none shadow-none">
                    <CardContent className="p-4 md:p-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Pending review</p>

                          <p className="text-2xl md:text-3xl font-bold text-gray-900">{vehiclesLoading ? 'Loading...' : pendingVehicles}</p>

                          <div className="flex items-center gap-1 mt-2">
                            <Calendar className="w-4 h-4 text-orange-600" />

                            <span className="text-sm text-orange-600">Awaiting approval</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Card className="rounded-none shadow-none border-0">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle>Fleet</CardTitle>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm" className="rounded-none bg-transparent">
                            <span className="hidden sm:inline">
                              {vehicleStatusFilter === "all"
                                ? "All vehicles"
                                : vehicleStatusFilter === "approved"
                                  ? "Approved"
                                  : vehicleStatusFilter === "pending"
                                    ? "Pending"
                                    : "Rejected"}
                            </span>

                            <span className="sm:hidden">{vehicleStatusFilter === "all" ? "All" : vehicleStatusFilter.slice(0, 4)}</span>

                            <ChevronDown className="w-4 h-4 ml-2" />
                          </Button>
                        </DropdownMenuTrigger>

                        <DropdownMenuContent className="rounded-none" align="end">
                          <DropdownMenuItem onSelect={() => setVehicleStatusFilter("all")}>All vehicles</DropdownMenuItem>

                          <DropdownMenuItem onSelect={() => setVehicleStatusFilter("approved")}>Approved</DropdownMenuItem>

                          <DropdownMenuItem onSelect={() => setVehicleStatusFilter("pending")}>Pending</DropdownMenuItem>

                          <DropdownMenuItem onSelect={() => setVehicleStatusFilter("rejected")}>Rejected</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardHeader>

                  <CardContent>
                    {vehiclesLoading ? (
                      <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                        <SkyMoveLogoLoader variant="compact" showWordmark={false} message="Loading fleet…" />
                      </div>
                    ) : filteredVehicles.length === 0 ? (
                      <div className="text-center py-14 text-gray-500">
                        <Car className="w-10 h-10 mx-auto mb-3 text-gray-300" />
                        <p className="font-medium text-gray-700">
                          {vehicles.length === 0 ? "No vehicles registered" : "No vehicles match this filter"}
                        </p>
                        {vehicles.length > 0 && vehicleStatusFilter !== "all" && (
                          <Button variant="link" className="mt-2 text-orange-600" onClick={() => setVehicleStatusFilter("all")}>
                            Clear filter
                          </Button>
                        )}
                      </div>
                    ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[700px]">
                        <thead>
                          <tr className="border-b border-gray-200">
                            <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Vehicle</th>

                            <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Driver</th>

                            <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Status</th>

                            <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Type</th>

                            <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Color</th>

                            <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Documents</th>

                            <th className="w-12"></th>
                          </tr>
                        </thead>

                        <tbody>
                          {filteredVehicles.map((vehicle) => (
                            <tr
                              key={vehicle._id || vehicle.id}
                              className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer"
                              onClick={() => navigateTo("vehicle-detail", vehicle)}
                            >
                              <td className="py-4 px-2 md:px-4">
                                <div>
                                  <span className="font-medium text-gray-900 text-sm md:text-base block hover:text-orange-600">
                                    {vehicle.make} {vehicle.model} {vehicle.year}
                                  </span>

                                  <p className="text-xs md:text-sm text-gray-500">{vehicle.licensePlate}</p>
                                </div>
                              </td>

                              <td className="py-4 px-2 md:px-4 text-gray-600 text-sm md:text-base">
                                {vehicle.assignedDriver?.fullName || vehicle.assignedDriver?.email || "Unassigned"}
                              </td>

                              <td className="py-4 px-2 md:px-4">
                                <Badge
                                  variant="secondary"
                                  className={
                                    vehicle.status === "approved"
                                      ? "bg-green-100 text-green-800 hover:bg-green-100 rounded-none text-xs"
                                      : vehicle.status === "rejected"
                                        ? "bg-red-100 text-red-800 hover:bg-red-100 rounded-none text-xs"
                                        : "bg-orange-100 text-orange-800 hover:bg-orange-100 rounded-none text-xs"
                                  }
                                >
                                  {vehicle.status}
                                </Badge>
                              </td>

                              <td className="py-4 px-2 md:px-4 text-gray-600 text-sm md:text-base">{vehicle.type || "-"}</td>

                              <td className="py-4 px-2 md:px-4 text-gray-600 text-sm md:text-base">{vehicle.color || "-"}</td>

                              <td className="py-4 px-2 md:px-4 text-gray-600 text-sm md:text-base">{vehicle.documents?.length || 0}</td>

                              <td className="py-4 px-2 md:px-4">
                                <Button variant="ghost" size="sm" className="rounded-none">
                                  <MoreHorizontal className="w-4 h-4" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    )}
                  </CardContent>
                </Card>
              </>
            )}

            {activeTab === "Customers" && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 mb-6 md:mb-8">
                  <Card className="rounded-none shadow-none">
                    <CardContent className="p-4 md:p-6">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Total Customers</p>
                        <p className="text-2xl md:text-3xl font-bold text-gray-900">
                          {customersLoading ? "..." : customersState.length}
                        </p>
                        <div className="flex items-center gap-1 mt-2">
                          <UserPlus className="w-4 h-4 text-green-600" />
                          <span className="text-sm text-green-600">All time</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-none shadow-none">
                    <CardContent className="p-4 md:p-6">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Active Customers</p>
                        <p className="text-2xl md:text-3xl font-bold text-gray-900">
                          {customersLoading ? "..." : customersState.filter((c) => c.isActive !== false).length}
                        </p>
                        <div className="flex items-center gap-1 mt-2">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          <span className="text-sm text-gray-500">Last 30 days</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-none shadow-none">
                    <CardContent className="p-4 md:p-6">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Total from DB</p>
                        <p className="text-2xl md:text-3xl font-bold text-gray-900">
                          {customersLoading ? "..." : dashboardStats.totalCustomers || customersState.length}
                        </p>
                        <div className="flex items-center gap-1 mt-2">
                          <Users className="w-4 h-4 text-blue-600" />
                          <span className="text-sm text-blue-600">Registered</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Card className="rounded-none shadow-none border-0">
                  <CardHeader>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <CardTitle>Customers</CardTitle>
                        {!customersLoading && customersState.length > 0 && (
                          <p className="text-sm text-gray-500 mt-1">
                            {customerSearchQuery.trim()
                              ? `Showing ${filteredCustomers.length} of ${customersState.length}`
                              : `${customersState.length} registered`}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2 sm:items-center w-full sm:w-auto">
                        <div className="relative w-full sm:w-56">
                          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                          <Input
                            type="search"
                            aria-label="Search customers"
                            placeholder="Search name, email, phone…"
                            value={customerSearchQuery}
                            onChange={(e) => setCustomerSearchQuery(e.target.value)}
                            className="pl-9 rounded-none h-9"
                            disabled={customersLoading}
                          />
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-none bg-transparent shrink-0"
                          onClick={fetchCustomers}
                          disabled={customersLoading}
                        >
                          {customersLoading ? "Refreshing..." : "↻ Refresh"}
                        </Button>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent>
                    {customersLoading ? (
                      <div className="text-center py-8">
                        <SkyMoveLogoLoader variant="compact" showWordmark={false} />
                      </div>
                    ) : customersState.length === 0 ? (
                      <div className="text-center py-12">
                        <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500">No customers found</p>
                      </div>
                    ) : filteredCustomers.length === 0 ? (
                      <div className="text-center py-12">
                        <Search className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-600 font-medium">{`No matches for "${customerSearchQuery.trim()}"`}</p>
                        <Button variant="link" className="text-orange-600 mt-1" onClick={() => setCustomerSearchQuery("")}>
                          Clear search
                        </Button>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[800px]">
                          <thead>
                            <tr className="border-b border-gray-200">
                              <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Customer</th>
                              <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Contact</th>
                              <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Total Rides</th>
                              <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Joined</th>
                              <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Status</th>
                              <th className="w-12"></th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredCustomers.map((customer: any) => {
                              const name = customer.fullName || customer.name || "Unknown"
                              const avatar = customer.picture?.url || customer.avatar || "/placeholder.svg"
                              const email = customer.email || "-"
                              const phone = customer.phoneNumber || customer.phone || "-"
                              const totalRides = customer.totalRides ?? "-"
                              const joinDate = customer.createdAt
                                ? new Date(customer.createdAt).toLocaleDateString()
                                : "-"
                              const isActive = customer.isActive !== false

                              return (
                                <tr
                                  key={customer._id || customer.id}
                                  className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer"
                                  onClick={() => navigateTo("customer-detail", customer)}
                                >
                                  <td className="py-4 px-2 md:px-4">
                                    <div className="flex items-center gap-2 md:gap-3">
                                      <Avatar className="w-6 h-6 md:w-8 md:h-8">
                                        <AvatarImage src={avatar} className="rounded-full" />
                                        <AvatarFallback className="rounded-full text-xs">
                                          {name.split(" ").map((n: string) => n[0]).join("")}
                                        </AvatarFallback>
                                      </Avatar>
                                      <div className="min-w-0">
                                        <span className="font-medium text-gray-900 text-sm md:text-base block truncate hover:text-orange-600">
                                          {name}
                                        </span>
                                        <p className="text-xs text-gray-500">Joined {joinDate}</p>
                                      </div>
                                    </div>
                                  </td>

                                  <td className="py-4 px-2 md:px-4">
                                    <div className="space-y-1">
                                      <div className="flex items-center gap-1">
                                        <Mail className="w-3 h-3 md:w-4 md:h-4 text-gray-400" />
                                        <span className="text-xs md:text-sm text-gray-600 truncate">{email}</span>
                                      </div>
                                      <div className="flex items-center gap-1">
                                        <Phone className="w-3 h-3 md:w-4 md:h-4 text-gray-400" />
                                        <span className="text-xs md:text-sm text-gray-600">{phone}</span>
                                      </div>
                                    </div>
                                  </td>

                                  <td className="py-4 px-2 md:px-4 text-gray-600 text-sm md:text-base">
                                    {totalRides}
                                  </td>

                                  <td className="py-4 px-2 md:px-4 text-gray-600 text-sm md:text-base">
                                    {joinDate}
                                  </td>

                                  <td className="py-4 px-2 md:px-4">
                                    <Badge
                                      variant="secondary"
                                      className={
                                        isActive
                                          ? "bg-green-100 text-green-800 hover:bg-green-100 rounded-none text-xs"
                                          : "bg-gray-100 text-gray-800 hover:bg-gray-100 rounded-none text-xs"
                                      }
                                    >
                                      {isActive ? "Active" : "Inactive"}
                                    </Badge>
                                  </td>

                                  <td className="py-4 px-2 md:px-4">
                                    <Button variant="ghost" size="sm" className="rounded-none">
                                      <MoreHorizontal className="w-4 h-4" />
                                    </Button>
                                  </td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </>
            )}

            {activeTab === "Fare" && (
              <Card className="rounded-none shadow-none border-0">
                <CardHeader>
                  <CardTitle>Fare Configuration</CardTitle>
                </CardHeader>

                <div className="px-6 pt-4">
                  <div className="inline-flex rounded-md bg-gray-100 p-1">
                    <button
                      onClick={() => setSelectedFareTab('airport')}
                      className={`px-3 py-1 rounded-md ${selectedFareTab === 'airport' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-600'}`}
                    >
                      Airport Services
                    </button>
                    <button
                      onClick={() => setSelectedFareTab('rentacar')}
                      className={`ml-2 px-3 py-1 rounded-md ${selectedFareTab === 'rentacar' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-600'}`}
                    >
                      Rent A Car
                    </button>
                  </div>
                </div>

                <CardContent className="space-y-5">
                  <div className="rounded-md border bg-gray-50 px-4 py-3">
                    <p className="text-sm font-medium text-gray-900">
                      {selectedFareTab === 'airport' ? 'Airport Services Pricing' : 'Rent-a-Car Pricing'}
                    </p>
                    <p className="text-xs text-gray-600 mt-1">
                      {selectedFareTab === 'airport'
                        ? 'Configure base fare, surge multiplier, and vehicle-wise multipliers used for airport/city distance pricing.'
                        : 'Configure hourly base fare, surge multiplier, minimum charge, and vehicle multipliers for rent-a-car.'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                    <div className="rounded-lg border bg-white p-4 space-y-4">
                      <p className="text-sm font-semibold text-gray-900">Core Settings</p>
                      {selectedFareTab === 'airport' ? (
                        <>
                          <div>
                            <Label className="text-sm">Base fare (per km)</Label>
                            <Input
                              type="number"
                              step={0.1}
                              min={0.01}
                              value={fareForm.basePerKm}
                              onChange={(e) => {
                                setFareForm((p) => ({ ...p, basePerKm: Number(e.target.value) }))
                                setFareDirty(true)
                              }}
                              className="mt-2"
                            />
                          </div>
                          <div>
                            <Label className="text-sm">Surge multiplier</Label>
                            <Input
                              type="number"
                              step={0.1}
                              min={0.1}
                              value={fareForm.surgeMultiplier}
                              onChange={(e) => {
                                setFareForm((p) => ({ ...p, surgeMultiplier: Number(e.target.value) }))
                                setFareDirty(true)
                              }}
                              className="mt-2"
                            />
                          </div>
                          <div className="pt-1 flex flex-wrap gap-2">
                            <Button onClick={fetchFareConfig} disabled={fareLoading} variant="outline">
                              {fareLoading ? 'Refreshing...' : 'Refresh'}
                            </Button>
                            <Button onClick={handleSaveFareConfig} disabled={!fareDirty || fareSaving}>
                              {fareSaving ? 'Saving...' : 'Save Changes'}
                            </Button>
                            <Button variant="ghost" onClick={handleCancelFareEdit} disabled={fareSaving}>
                              Cancel
                            </Button>
                          </div>
                        </>
                      ) : (
                        <>
                          <div>
                            <Label className="text-sm">Base rate (per hour)</Label>
                            <Input
                              type="number"
                              step={1}
                              min={0}
                              value={rentFareForm.baseRatePerHour}
                              onChange={(e) => {
                                setRentFareForm((p) => ({ ...p, baseRatePerHour: Number(e.target.value) }))
                                setRentFareDirty(true)
                              }}
                              className="mt-2"
                            />
                          </div>
                          <div>
                            <Label className="text-sm">Surge multiplier</Label>
                            <Input
                              type="number"
                              step={0.1}
                              min={0.1}
                              value={rentFareForm.surgeMultiplier}
                              onChange={(e) => {
                                setRentFareForm((p) => ({ ...p, surgeMultiplier: Number(e.target.value) }))
                                setRentFareDirty(true)
                              }}
                              className="mt-2"
                            />
                          </div>
                          <div>
                            <Label className="text-sm">Minimum fare</Label>
                            <Input
                              type="number"
                              step={1}
                              min={0}
                              value={rentFareForm.minimumFare}
                              onChange={(e) => {
                                setRentFareForm((p) => ({ ...p, minimumFare: Number(e.target.value) }))
                                setRentFareDirty(true)
                              }}
                              className="mt-2"
                            />
                          </div>
                          <div className="pt-1 flex flex-wrap gap-2">
                            <Button onClick={fetchRentFareConfig} disabled={rentFareLoading} variant="outline">
                              {rentFareLoading ? 'Refreshing...' : 'Refresh'}
                            </Button>
                            <Button onClick={handleSaveRentFareConfig} disabled={!rentFareDirty || rentFareSaving}>
                              {rentFareSaving ? 'Saving...' : 'Save Changes'}
                            </Button>
                            <Button
                              variant="ghost"
                              onClick={() => {
                                if (rentFareConfig) {
                                  setRentFareForm({
                                    baseRatePerHour: rentFareConfig.baseRatePerHour ?? 500,
                                    surgeMultiplier: rentFareConfig.surgeMultiplier ?? 1,
                                    minimumFare: rentFareConfig.minimumFare ?? 1000,
                                    vehicleMultipliers: { ...(rentFareConfig.vehicleMultipliers || {}) },
                                  })
                                }
                                setRentFareDirty(false)
                              }}
                              disabled={rentFareSaving}
                            >
                              Cancel
                            </Button>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="rounded-lg border bg-white p-4 space-y-3">
                      <p className="text-sm font-semibold text-gray-900">Vehicle Multipliers</p>
                      {selectedFareTab === 'airport' ? (
                        allowedVehicleTypes.length === 0 ? (
                          <p className="text-sm text-gray-500">No allowed vehicle types configured in backend.</p>
                        ) : bookingOfferedVehicleTypes.length === 0 ? (
                          <p className="text-sm text-gray-500">
                            No vehicle types are enabled for customer booking. Enable them under{" "}
                            <span className="font-medium">Reports</span> → Booking configuration → Vehicle Types.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {bookingOfferedVehicleTypes.map((type) => {
                              const mult = fareForm.vehicleMultipliers?.[type] ?? 1
                              return (
                                <div key={type} className="grid grid-cols-[1fr_130px] gap-2 items-center rounded-md border px-3 py-2">
                                  <p className="text-sm font-medium text-gray-800">{type}</p>
                                  <Input
                                    type="number"
                                    step="0.05"
                                    min={0.1}
                                    value={mult}
                                    onChange={(e) => handleVehicleMultiplierChange(type, Number(e.target.value))}
                                    className="h-9"
                                  />
                                </div>
                              )
                            })}
                          </div>
                        )
                      ) : (
                        Object.keys(rentFareForm.vehicleMultipliers).length === 0 ? (
                          <p className="text-sm text-gray-500">No vehicle multipliers configured for rent-a-car yet.</p>
                        ) : rentUiVehicleTypes.length === 0 ? (
                          <p className="text-sm text-gray-500">
                            No vehicle types are enabled for customer booking. Enable them under{" "}
                            <span className="font-medium">Reports</span> → Booking configuration → Vehicle Types.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {rentUiVehicleTypes.map((type: string) => {
                              const mult = rentFareForm.vehicleMultipliers[type] ?? 1
                              return (
                                <div key={type} className="grid grid-cols-[1fr_130px] gap-2 items-center rounded-md border px-3 py-2">
                                  <p className="text-sm font-medium text-gray-800">{type}</p>
                                  <Input
                                    type="number"
                                    step="0.05"
                                    min={0.1}
                                    value={mult}
                                    onChange={(e) => {
                                      setRentFareForm((prev) => ({ ...prev, vehicleMultipliers: { ...prev.vehicleMultipliers, [type]: Number(e.target.value) } }))
                                      setRentFareDirty(true)
                                    }}
                                    className="h-9"
                                  />
                                </div>
                              )
                            })}
                          </div>
                        )
                      )}
                    </div>

                    <div className="rounded-lg border bg-white p-4 space-y-3">
                      <p className="text-sm font-semibold text-gray-900">Live Preview</p>
                      {selectedFareTab === 'airport' ? (
                        [1, 5, 10].map((km) => (
                          <div key={km} className="rounded-md border px-3 py-2">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">{km} km</p>
                            {allowedVehicleTypes.length === 0 ? (
                              <div className="text-xs text-gray-500">No allowed vehicle types configured.</div>
                            ) : bookingOfferedVehicleTypes.length === 0 ? (
                              <div className="text-xs text-gray-500">No types enabled for customers (see Reports → Vehicle Types).</div>
                            ) : (
                              <div className="space-y-1.5">
                                {bookingOfferedVehicleTypes.map((type) => {
                                  const mult = fareForm.vehicleMultipliers?.[type] ?? 1
                                  const price = (fareForm.basePerKm * km * mult * fareForm.surgeMultiplier).toFixed(2)
                                  return (
                                    <div key={type} className="flex items-center justify-between text-sm">
                                      <span className="text-gray-600">{type}</span>
                                      <span className="font-medium text-gray-900">${price}</span>
                                    </div>
                                  )
                                })}
                              </div>
                            )}
                          </div>
                        ))
                      ) : (
                        [1, 2, 4].map((hours) => (
                          <div key={hours} className="rounded-md border px-3 py-2">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">{hours} hour(s)</p>
                            {Object.entries(rentFareForm.vehicleMultipliers).length === 0 ? (
                              <div className="text-xs text-gray-500">Configure vehicle multipliers to see price previews.</div>
                            ) : rentUiVehicleTypes.length === 0 ? (
                              <div className="text-xs text-gray-500">No types enabled for customers (see Reports → Vehicle Types).</div>
                            ) : (
                              <div className="space-y-1.5">
                                {rentUiVehicleTypes.map((type: string) => {
                                  const mult = rentFareForm.vehicleMultipliers[type] ?? 1
                                  const price = Math.max(rentFareForm.minimumFare, (rentFareForm.baseRatePerHour * hours * mult * rentFareForm.surgeMultiplier))
                                  return (
                                    <div key={type} className="flex items-center justify-between text-sm">
                                      <span className="text-gray-600">{type}</span>
                                      <span className="font-medium text-gray-900">${price.toFixed(2)}</span>
                                    </div>
                                  )
                                })}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {activeTab === "RecreationalTrips" && (
              <Card className="rounded-none shadow-none border-0">
                <CardHeader>
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-3 min-w-0 flex-1">
                      <CardTitle>Recreational Trips</CardTitle>
                      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter trips by status">
                        {(
                          [
                            { id: "all" as const, label: "All" },
                            { id: "upcoming" as const, label: "Upcoming" },
                            { id: "ongoing" as const, label: "Ongoing" },
                            { id: "completed" as const, label: "Completed" },
                            { id: "cancelled" as const, label: "Cancelled" },
                          ] as const
                        ).map(({ id, label }) => (
                          <button
                            key={id}
                            type="button"
                            role="tab"
                            aria-selected={tripStatusFilter === id}
                            onClick={() => setTripStatusFilter(id)}
                            className={`px-3 py-1.5 text-sm font-medium rounded-md border transition-colors ${
                              tripStatusFilter === id
                                ? "border-orange-500 bg-orange-50 text-orange-900"
                                : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <Button onClick={openCreateTripModal} className="rounded-none">+ New Trip</Button>
                      <Button variant="outline" className="rounded-none" onClick={fetchTrips} disabled={tripsLoading}>
                        {tripsLoading ? "Refreshing..." : "Refresh"}
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {tripsLoading ? (
                    <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                      <SkyMoveLogoLoader variant="compact" showWordmark={false} message="Loading trips…" />
                    </div>
                  ) : filteredTrips.length === 0 ? (
                    <div className="text-center py-14 text-gray-500">
                      <Calendar className="w-10 h-10 mx-auto mb-3 text-gray-300" />
                      <p className="font-medium text-gray-700">
                        {trips.length === 0 ? "No recreational trips yet" : "No trips in this status"}
                      </p>
                      {trips.length > 0 && tripStatusFilter !== "all" && (
                        <Button variant="link" className="mt-2 text-orange-600" onClick={() => setTripStatusFilter("all")}>
                          Show all trips
                        </Button>
                      )}
                    </div>
                  ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[800px]">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Trip</th>
                          <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Start</th>
                          <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Status</th>
                          <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Price</th>
                          <th className="text-left py-3 px-2 md:px-4 font-medium text-gray-600">Seats</th>
                          <th className="w-32"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredTrips.map((t: any) => (
                          <tr key={t._id} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="py-4 px-2 md:px-4">
                              <div className="font-medium text-gray-900">{t.tripName}</div>
                              <div className="text-xs text-gray-500">{t.startLocation} → {t.endLocation}</div>
                            </td>
                            <td className="py-4 px-2 md:px-4 text-gray-600 text-sm">{t.startDateTime ? new Date(t.startDateTime).toLocaleString() : '-'}</td>
                            <td className="py-4 px-2 md:px-4">
                              <Badge className={`rounded-none ${t.status === 'upcoming' ? 'bg-blue-100 text-blue-800' : t.status === 'ongoing' ? 'bg-orange-100 text-orange-800' : t.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{t.status}</Badge>
                            </td>
                            <td className="py-4 px-2 md:px-4 font-medium text-gray-900">${t.pricePerSeat?.toFixed?.(2) ?? t.pricePerSeat}</td>
                            <td className="py-4 px-2 md:px-4 text-gray-600 text-sm">{t.bookedSeats}/{t.totalSeats}</td>
                            <td className="py-4 px-2 md:px-4">
                              <div className="flex gap-2 justify-end">
                                <Button size="sm" variant="ghost" onClick={() => handleCancelTrip(t._id)} disabled={t.status !== 'upcoming'}>Cancel</Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  )}
                </CardContent>
              </Card>
            )}

            </>
        ) : activeSidebarTab === "Profile" ? (
          <div className="mt-4">{renderSidebarContent()}</div>
        ) : (
          <div className="mt-4">{renderSidebarContent()}</div>
        )}
        </div>
      </div>

      {showDriverApplications && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50">
          <div
            className={`absolute right-0 top-0 h-full ${isMobile ? "w-full" : "w-96"} bg-white shadow-lg overflow-y-auto`}
          >
            <div className="p-4 md:p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-lg md:text-xl font-bold text-gray-900">Driver Applications</h2>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowDriverApplications(false)}
                  className="rounded-none"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            <div className="p-4 md:p-6 space-y-4 md:space-y-6">
              {driverApplications.map((application) => (
                <div key={application.id} className="border border-gray-200 p-4 bg-white">
                  <div className="flex items-start gap-3 md:gap-4 mb-4">
                    <div className="shrink-0 flex flex-col items-center gap-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">Photo</span>
                      {application.avatar ? (
                        <img
                          src={application.avatar}
                          alt=""
                          className="w-14 h-14 md:w-16 md:h-16 rounded-full object-cover border border-gray-200 bg-gray-50"
                        />
                      ) : (
                        <Avatar className="w-14 h-14 md:w-16 md:h-16">
                          <AvatarFallback className="rounded-full text-sm">
                            {application.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")}
                          </AvatarFallback>
                        </Avatar>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 text-sm md:text-base">{application.name}</h3>

                      <div className="flex items-center gap-1 mt-1">
                        <Phone className="w-3 h-3 md:w-4 md:h-4 text-gray-400" />

                        <span className="text-xs md:text-sm text-gray-600">{application.phone}</span>
                      </div>

                      <div className="flex items-center gap-1 mt-1">
                        <CreditCard className="w-3 h-3 md:w-4 md:h-4 text-gray-400" />

                        <span className="text-xs md:text-sm text-gray-600">{application.cnic}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mb-4">
                    <h4 className="font-medium text-gray-900 mb-2 text-sm md:text-base">Application Documents</h4>

                    <div className="space-y-2">
                      {application.documents.map((doc, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <FileText className="w-3 h-3 md:w-4 md:h-4 text-gray-400" />

                          <span className="text-xs md:text-sm text-gray-600">{doc.type}</span>

                          <CheckCircle className={`w-3 h-3 md:w-4 md:h-4 ml-auto ${doc.isApproved ? "text-green-500" : "text-gray-300"}`} />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs md:text-sm text-gray-500">Applied: {application.applicationDate}</span>

                    <Badge className="bg-orange-100 text-orange-800 rounded-none text-xs">{application.status}</Badge>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1 rounded-none bg-gray-600 text-xs text-white hover:bg-gray-700 md:text-sm"
                      onClick={() => {
                        setShowDriverApplications(false)
                        setSelectedDriverId(application.id)
                      }}
                      disabled={loading}
                    >
                      {loading ? "Processing..." : "View details"}
                    </Button>
                    {/* <Button
                      size="sm"
                      className="bg-green-600 hover:bg-green-700 text-white rounded-none flex-1 text-xs md:text-sm"
                      onClick={() => handleApproveDriver(application.id)}
                      disabled={loading}
                    >
                      <CheckCircle className="w-3 h-3 md:w-4 md:h-4 mr-2" />
                      {loading ? "Processing..." : "Approve"}
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      className="rounded-none flex-1 bg-transparent text-xs md:text-sm"
                      onClick={() => handleRejectDriver(application.id)}
                      disabled={loading}
                    >
                      <XCircle className="w-3 h-3 md:w-4 md:h-4 mr-2" />
                      {loading ? "Processing..." : "Reject"}
                    </Button> */}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Map picker for selecting start/end */}
      <MapLocationPicker open={showMapPicker} onClose={() =>{setShowTripModal(true), setShowMapPicker(false)}} onSelect={handleMapSelect} initialAddress={mapPickerField === 'start' ? tripForm.startLocation : tripForm.endLocation} />

      {/* Driver Documents Detail View */}
      {selectedDriverId && (
        <DriverDocumentsDetail
          driverId={selectedDriverId}
          onBack={() => {
            setSelectedDriverId(null)
            setShowDriverApplications(true)
            fetchPendingApplications()
          }}
        />
      )}

      {/* Trip Create Modal */}
      {showTripModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-40">
          <div className={`absolute right-0 top-0 h-full ${isMobile ? "w-full" : "w-[34rem]"} bg-white shadow-lg overflow-y-auto`}>
            <div className="p-4 md:p-6 border-b border-gray-200 bg-gradient-to-r from-orange-50 to-white">
              <div className="flex items-center justify-between">
                <h2 className="text-lg md:text-xl font-bold text-gray-900">Create Trip</h2>
                <Button variant="ghost" size="sm" onClick={() => setShowTripModal(false)} className="rounded-none">
                  <X className="w-5 h-5" />
                </Button>
              </div>
              <p className="mt-1 text-sm text-gray-600">
                Set route, schedule, and pricing for the new trip
              </p>
            </div>

            <div className="p-4 md:p-6 space-y-5">
              <div className="rounded-md border bg-gray-50 px-3 py-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Trip Overview</p>
                <p className="text-xs text-gray-600 mt-1">Create reusable trip templates with clear route, timing, and pricing details.</p>
              </div>

              <div className="space-y-2 rounded-lg border border-gray-200 p-3">
                <Label className="text-sm font-semibold text-gray-800">Trip Name</Label>
                <Input
                  placeholder="e.g. Northern Escape Weekend"
                  value={tripForm.tripName}
                  onChange={(e) => setTripForm((p: any) => ({ ...p, tripName: e.target.value }))}
                />
              </div>

              <div className="space-y-2 rounded-lg border border-gray-200 p-3">
                <Label className="text-sm font-semibold text-gray-800">Description</Label>
                <Textarea
                  placeholder="Add trip highlights, included stops, and any guidance for travelers"
                  value={tripForm.description}
                  onChange={(e) => setTripForm((p: any) => ({ ...p, description: e.target.value }))}
                />
              </div>

              <div className="rounded-lg border border-gray-200 p-3 space-y-3 bg-white">
                <p className="text-sm font-semibold text-gray-900">Route</p>
                <p className="text-xs text-gray-500 -mt-1">You can type addresses manually or use map picker for accurate coordinates.</p>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1">
                    <Label className="mt-1 text-sm">Start Location</Label>
                    <Input placeholder="Enter start point" value={tripForm.startLocation} onChange={(e) => setTripForm((p:any) => ({ ...p, startLocation: e.target.value }))} />
                    {tripForm.startCoordinates && (<div className="text-xs text-gray-500 mt-1">Lat {tripForm.startCoordinates.lat.toFixed(5)}, Lng {tripForm.startCoordinates.lng.toFixed(5)}</div>)}
                  </div>
                  <div className="w-28 flex-shrink-0 mt-5">
                    <Button onClick={() => openMapPicker('start')} className="w-full" variant="outline">Pick on Map</Button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1">
                    <Label className="mt-1 text-sm">End Location</Label>
                    <Input placeholder="Enter destination" value={tripForm.endLocation} onChange={(e) => setTripForm((p:any) => ({ ...p, endLocation: e.target.value }))} />
                    {tripForm.endCoordinates && (<div className="text-xs text-gray-500 mt-1">Lat {tripForm.endCoordinates.lat.toFixed(5)}, Lng {tripForm.endCoordinates.lng.toFixed(5)}</div>)}
                  </div>
                  <div className="w-28 flex-shrink-0 mt-5">
                    <Button onClick={() => openMapPicker('end')} className="w-full" variant="outline">Pick on Map</Button>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-gray-200 p-3 space-y-3">
                <p className="text-sm font-semibold text-gray-900">Schedule & Capacity</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label className="text-sm">Start Date & Time</Label>
                  <Input type="datetime-local" value={tripForm.startDateTime} onChange={(e)=> setTripForm((p:any)=>({...p, startDateTime: e.target.value}))} />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm">End Date & Time (optional)</Label>
                  <Input type="datetime-local" value={tripForm.endDateTime} onChange={(e)=> setTripForm((p:any)=>({...p, endDateTime: e.target.value}))} />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm">Price per Seat</Label>
                  <Input type="number" min={0} value={tripForm.pricePerSeat} onChange={(e)=> setTripForm((p:any)=>({...p, pricePerSeat: Number(e.target.value)}))} />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm">Total Seats</Label>
                  <Input type="number" min={1} value={tripForm.totalSeats} onChange={(e)=> setTripForm((p:any)=>({...p, totalSeats: Number(e.target.value)}))} />
                </div>
              </div>
                <div className="rounded-md bg-orange-50 border border-orange-100 px-3 py-2 text-xs text-orange-900">
                  Estimated full capacity revenue: <span className="font-semibold">${(Number(tripForm.pricePerSeat || 0) * Number(tripForm.totalSeats || 0)).toFixed(2)}</span>
                </div>
              </div>

              <div className="sticky bottom-0 bg-white/95 backdrop-blur border-t border-gray-100 pt-3 -mx-4 md:-mx-6 px-4 md:px-6">
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" onClick={() => setShowTripModal(false)} className="rounded-none">Cancel</Button>
                  <Button onClick={handleSaveTrip} className="rounded-none">{tripsLoading ? 'Saving...' : 'Create Trip'}</Button>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  )
}