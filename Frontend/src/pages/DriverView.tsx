"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import axios from 'axios'
import { useToast } from '@/hooks/use-toast'
import { Badge } from "@/components/ui/badge"
import {
  Home,
  History,
  Navigation,
  Calendar,
  BarChart3,
  MessageCircle,
  CreditCard,
  DollarSign,
  Bell,
  FileText,
  Settings,
  MapPin,
  Clock,
  Star,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Eye,
  Menu,
  Phone,
  Car,
  TrendingUp,
  Users,
  Upload,
  Download,
  RefreshCw,
  Play,
  CheckSquare,
  Wifi,
  WifiOff,
  LogOut,
  User,
} from "lucide-react"
import { useState, useEffect, useRef, useMemo } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { useMobile } from "../hooks/use-mobile"
import io, { Socket } from "socket.io-client"
import { SkyMoveLogoLoader, SkyMoveLogoMark } from "@/components/SkyMoveLogoLoader"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  appDashboardRoot,
  appMainColumn,
  appMainInner,
  appSidebarBase,
} from "@/lib/app-shell"
import { logoutUser } from "@/lib/authSession"
import {
  getDriverProfilePictureUrlFromPicture,
  getDriverPictureRejectionReason,
} from "@/lib/driverPictureCompliance"

const API_BASE = 'http://localhost:5000'

const REQUIRED_DRIVER_DOC_TYPES = ["license", "insurance", "id_card"] as const

/** Full ride/dashboard access only when all three exist, are approved, and not rejected. */
function areAllRequiredDriverDocsApproved(documents: unknown): boolean {
  if (!Array.isArray(documents)) return false
  return REQUIRED_DRIVER_DOC_TYPES.every((type) => {
    const d = documents.find((x: any) => x?.type === type)
    if (!d || !d.url) return false
    if (d.rejectionReason != null && String(d.rejectionReason).trim() !== "") return false
    return d.isApproved === true
  })
}

/** Matches backend `syncDriverComplianceFromDocumentsAndProfile`: if a photo exists, it must not be rejected and not left at isApproved === false. */
function isDriverProfilePhotoCompliantForRides(picture: unknown): boolean {
  const picUrl = getDriverProfilePictureUrlFromPicture(picture)
  if (!picUrl) return true
  if (getDriverPictureRejectionReason(picture)) return false
  const pic = typeof picture === "object" && picture !== null ? (picture as Record<string, unknown>) : null
  if (pic && pic.isApproved === false) return false
  return true
}

function areDriverComplianceDocsAndProfileApproved(documents: unknown, picture: unknown): boolean {
  return areAllRequiredDriverDocsApproved(documents) && isDriverProfilePhotoCompliantForRides(picture)
}

// Helper function to check if ride status requires location tracking
const shouldTrackLocation = (status: string) => {
  return ['driver-assigned', 'confirmed', 'in-progress', 'ongoing', 'enroute'].includes(status?.toLowerCase())
}

// Helper function to calculate time until ride starts
const getTimeUntilRide = (currentRide: any) => {
  if (!currentRide?.pickupTime) return null
  const pickupTime = new Date(currentRide.pickupTime).getTime()
  const now = Date.now()
  return pickupTime - now
}

interface IssuesListProps {
  toast: any;
  getAuthHeaders: () => any;
}

const IssuesList = ({ toast, getAuthHeaders }: IssuesListProps) => {
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<any>(null);
  const [showDetail, setShowDetail] = useState(false);

  useEffect(() => {
    fetchIssues();
  }, []);

  const fetchIssues = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/api/issue/my`, {
        headers: getAuthHeaders(),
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case "open":
        return "bg-blue-100 text-blue-800";
      case "in-progress":
        return "bg-yellow-100 text-yellow-800";
      case "resolved":
        return "bg-green-100 text-green-800";
      case "closed":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "open":
        return <Clock className="w-4 h-4" />;
      case "in-progress":
        return <RefreshCw className="w-4 h-4 animate-spin" />;
      case "resolved":
        return <CheckCircle className="w-4 h-4" />;
      case "closed":
        return <XCircle className="w-4 h-4" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const getIssueTypeIcon = (type: string) => {
    switch (type) {
      case "support":
        return <MessageCircle className="w-5 h-5 text-blue-600" />;
      case "safety":
        return <AlertTriangle className="w-5 h-5 text-red-600" />;
      case "vehicle":
        return <Car className="w-5 h-5 text-orange-600" />;
      default:
        return <MessageCircle className="w-5 h-5" />;
    }
  };

  if (loading) {
    return (
      <Card className="rounded-none shadow-none">
        <CardContent className="p-6">
          <div className="flex items-center justify-center py-8">
            <SkyMoveLogoLoader variant="compact" showWordmark={false} />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (issues.length === 0) {
    return (
      <Card className="rounded-none shadow-none">
        <CardContent className="p-6">
          <div className="text-center py-8">
            <MessageCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No issues found</h3>
            <p className="text-gray-500">Your reported issues will appear here</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">My Issues</h2>
          <Button
            variant="outline"
            size="sm"
            onClick={fetchIssues}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        {issues.map((issue: any) => (
          <Card key={issue._id} className="rounded-none shadow-none hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  {getIssueTypeIcon(issue.issueType)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="font-medium text-gray-900">
                      {issue.subject || `${issue.issueType} Issue`}
                    </h3>
                    <Badge className={getStatusColor(issue.status)}>
                      <div className="flex items-center gap-1">
                        {getStatusIcon(issue.status)}
                        <span className="capitalize">{issue.status}</span>
                      </div>
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600 line-clamp-2 mb-2">
                    {issue.description}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <span>Type: {issue.issueType}</span>
                    <span>Service: {issue.serviceType}</span>
                    <span>{new Date(issue.createdAt).toLocaleDateString()}</span>
                  </div>
                  {issue.adminResponse && (
                    <div className="mt-3 p-3 bg-blue-50 border-l-4 border-blue-500 rounded">
                      <p className="text-sm font-medium text-blue-900 mb-1">Admin Response:</p>
                      <p className="text-sm text-blue-800">{issue.adminResponse}</p>
                    </div>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSelectedIssue(issue);
                    setShowDetail(true);
                  }}
                >
                  <Eye className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Issue Detail Modal */}
      {showDetail && selectedIssue && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  {getIssueTypeIcon(selectedIssue.issueType)}
                  <div>
                    <h2 className="text-xl font-semibold">
                      {selectedIssue.subject || `${selectedIssue.issueType} Issue`}
                    </h2>
                    <p className="text-sm text-gray-500">
                      Issue ID: {selectedIssue._id.slice(-8)}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowDetail(false);
                    setSelectedIssue(null);
                  }}
                >
                  <XCircle className="w-5 h-5" />
                </Button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Status</p>
                    <Badge className={getStatusColor(selectedIssue.status)}>
                      <div className="flex items-center gap-1">
                        {getStatusIcon(selectedIssue.status)}
                        <span className="capitalize">{selectedIssue.status}</span>
                      </div>
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Type</p>
                    <p className="text-sm capitalize">{selectedIssue.issueType}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Service</p>
                    <p className="text-sm capitalize">{selectedIssue.serviceType}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Submitted</p>
                    <p className="text-sm">
                      {new Date(selectedIssue.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                {selectedIssue.incidentType && (
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">Incident Type</p>
                    <p className="text-sm capitalize">{selectedIssue.incidentType}</p>
                  </div>
                )}

                <div>
                  <p className="text-sm font-medium text-gray-500 mb-1">Description</p>
                  <p className="text-sm text-gray-900 whitespace-pre-wrap">
                    {selectedIssue.description}
                  </p>
                </div>

                {selectedIssue.adminResponse && (
                  <div className="p-4 bg-blue-50 border border-blue-200 rounded">
                    <p className="text-sm font-medium text-blue-900 mb-2">Admin Response</p>
                    <p className="text-sm text-blue-800 whitespace-pre-wrap">
                      {selectedIssue.adminResponse}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
};

// Driver Issue Form Component
interface DriverIssueFormProps {
  toast: any;
  getAuthHeaders: () => any;
}

const DriverIssueForm = ({ toast, getAuthHeaders }: DriverIssueFormProps) => {
  const [loading, setLoading] = useState(false);
  const [rides, setRides] = useState([]);
  // const [vehicles, setVehicles] = useState([]);
  const [vehicle, setVehicle] = useState<any>(null);
  const [loadingData, setLoadingData] = useState(false);

  const [formData, setFormData] = useState({
    issueType: "",
    serviceType: "",
    rideId: "",
    vehicleId: "",
    subject: "",
    incidentType: "",
    description: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoadingData(true);
      
      // Fetch rides
      const ridesRes = await axios.get(`${API_BASE}/api/driver-assignment/history`, {
        headers: getAuthHeaders(),
      });
      setRides(ridesRes.data.rides || []);

      // Fetch vehicles
      const vehicleRes = await axios.get(`${API_BASE}/api/driver/my-vehicle`, {
        headers: getAuthHeaders(),
      });
      // setVehicles(vehiclesRes.data || []);
      setVehicle(vehicleRes.data.vehicle || null);
    } catch (err) {
      console.error("Error fetching data:", err);
    } finally {
      setLoadingData(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.issueType || !formData.serviceType || !formData.description) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    if (formData.serviceType === "vehicle" && !formData.vehicleId) {
      toast({
        title: "Error",
        description: "Please select a vehicle",
        variant: "destructive",
      });
      return;
    }

    if (formData.serviceType !== "vehicle" && !formData.rideId) {
      toast({
        title: "Error",
        description: "Please select a ride",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);

      const serviceTypeRefMap = {
        "rent-a-car": "RentACarBooking",
        "trip": "RecreationalTrip",
        "city-to-city": "CityToCityBooking",
        "airport-transfer": "Booking",
        "vehicle": "Vehicle",
      };

      const mappedType = serviceTypeRefMap[formData.serviceType];

      if (!mappedType) {
        throw new Error("Invalid service type");
      }

      const payload: any = {
        issueType: formData.issueType,
        serviceType: mappedType,
        subject: formData.subject,
        incidentType: formData.incidentType || null,
        description: formData.description,
      };

      // ✅ FIXED: Check against lowercase "vehicle" from formData
      if (formData.serviceType !== "vehicle") {
        payload.rideId = formData.rideId;
        payload.serviceTypeRef = mappedType;
      } else {
        payload.vehicleId = formData.vehicleId;
        // Don't send rideId or serviceTypeRef for vehicle issues
      }

      await axios.post(`${API_BASE}/api/issue`, payload, {
        headers: getAuthHeaders(),
      });

      toast({
        title: "Success",
        description: "Your issue has been submitted successfully",
      });

      // Reset form
      setFormData({
        issueType: "",
        serviceType: "",
        rideId: "",
        vehicleId: "",
        subject: "",
        incidentType: "",
        description: "",
      });
    } catch (err: any) {
      console.error("Error submitting issue:", err);
      toast({
        title: "Error",
        description: err.response?.data?.error || "Failed to submit issue",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };
  return (
    <Card className="rounded-none shadow-none">
      <CardHeader>
        <CardTitle>Report an Issue</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Issue Type */}
          <div className="space-y-2">
            <Label>Issue Type *</Label>
            <select
              value={formData.issueType}
              onChange={(e) => setFormData({ ...formData, issueType: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
              required
            >
              <option value="">Select issue type</option>
              <option value="support">General Support</option>
              <option value="safety">Safety Concern</option>
              <option value="vehicle">Vehicle Issue</option>
            </select>
          </div>

          {/* Service Type */}
          <div className="space-y-2">
            <Label>Service Type *</Label>
            <select
              value={formData.serviceType}
              onChange={(e) => setFormData({ ...formData, serviceType: e.target.value, rideId: "", vehicleId: "" })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
              required
            >
              <option value="">Select service type</option>
              <option value="airport-transfer">Airport Transfer</option>
              <option value="rent-a-car">Rent a Car</option>
              <option value="city-to-city">City to City</option>
              <option value="trip">Recreational Trip</option>
              <option value="vehicle">Vehicle Related</option>
            </select>
          </div>

          {/* Ride Selection */}
          {formData.serviceType && formData.serviceType !== "vehicle" && (
            <div className="space-y-2">
              <Label>Select Ride *</Label>
              {loadingData ? (
                <div className="text-center py-4">
                  <SkyMoveLogoMark variant="minimal" className="mx-auto" />
                </div>
              ) : (
                <select
                  value={formData.rideId}
                  onChange={(e) => setFormData({ ...formData, rideId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  required
                >
                  <option value="">Select a ride</option>
                  {rides
                    .filter((ride: any) => ride.serviceType === formData.serviceType)
                    .map((ride: any) => (
                      <option key={ride.id} value={ride.id}>
                        {ride.from} → {ride.to} ({new Date(ride.date).toLocaleDateString()})
                      </option>
                    ))}
                </select>
              )}
            </div>
          )}

          {/* Vehicle Selection */}
          {/* {formData.serviceType === "vehicle" && (
            <div className="space-y-2">
              <Label>Select Vehicle *</Label>
              {loadingData ? (
                <div className="text-center py-4">
                  <SkyMoveLogoMark variant="minimal" className="mx-auto" />
                </div>
              ) : (
                <select
                  value={formData.vehicleId}
                  onChange={(e) => setFormData({ ...formData, vehicleId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  required
                >
                  <option value="">Select a vehicle</option>
                  {vehicles.map((vehicle: any) => (
                    <option key={vehicle._id} value={vehicle._id}>
                      {vehicle.make} {vehicle.model} ({vehicle.licensePlate})
                    </option>
                  ))}
                </select>
              )}
            </div>
          )} */}

          {/* Vehicle Selection */}
          {formData.serviceType === "vehicle" && (
            <div className="space-y-2">
              <Label>Select Vehicle *</Label>
              {loadingData ? (
                <div className="text-center py-4">
                  <SkyMoveLogoMark variant="minimal" className="mx-auto" />
                </div>
              ) : !vehicle ? (
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                  <p className="text-sm text-yellow-800">
                    No vehicle assigned to you. Please contact admin.
                  </p>
                </div>
              ) : (
                <select
                  value={formData.vehicleId}
                  onChange={(e) => setFormData({ ...formData, vehicleId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  required
                >
                  <option value="">Select a vehicle</option>
                  <option value={vehicle._id}>
                    {vehicle.make} {vehicle.model} ({vehicle.licensePlate})
                  </option>
                </select>
              )}
            </div>
          )}

          {/* Incident Type */}
          {formData.issueType === "safety" && (
            <div className="space-y-2">
              <Label>Incident Type</Label>
              <select
                value={formData.incidentType}
                onChange={(e) => setFormData({ ...formData, incidentType: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              >
                <option value="">Select incident type</option>
                <option value="harassment">Harassment</option>
                <option value="theft">Theft</option>
                <option value="accident">Accident</option>
                <option value="unsafe-driving">Unsafe Driving</option>
                <option value="other">Other</option>
              </select>
            </div>
          )}

          {/* Subject */}
          <div className="space-y-2">
            <Label>Subject</Label>
            <input
              type="text"
              placeholder="Brief summary"
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label>Description *</Label>
            <Textarea
              placeholder="Provide detailed information..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={4}
              className="resize-none"
              required
            />
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Submitting..." : "Submit Issue"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default function DriverView() {
  const { toast } = useToast()
  const location = useLocation()
  const navState = (location.state || {}) as {
    complianceStatus?: string
    rejectionReason?: string | null
    activeSidebarTab?: string
    disableTabsUntilPayment?: boolean
    bankAccount?: unknown
  }
  const complianceStatusNav = navState.complianceStatus
  const rejectionReasonNav = (navState.rejectionReason ?? null) as string | null
  const initialSidebarTab = navState.activeSidebarTab
  const isRejectedFromNav = complianceStatusNav === "rejected"

  const [activeTab, setActiveTab] = useState(isRejectedFromNav ? "Documents" : "Current Ride")
  const [activeSidebarTab, setActiveSidebarTab] = useState(
    initialSidebarTab || (isRejectedFromNav ? "Documents" : "Home")
  )
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [showDocumentModal, setShowDocumentModal] = useState(false)
  const [paymentSetupPending, setPaymentSetupPending] = useState(Boolean(navState.disableTabsUntilPayment))
  
  // Ride data from backend
  const [currentRide, setCurrentRide] = useState(null)
  const [rideHistory, setRideHistory] = useState([])
  const [futureRides, setFutureRides] = useState([])
  const [driverStats, setDriverStats] = useState(null)
  const [loadingCurrent, setLoadingCurrent] = useState(false)
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [loadingFuture, setLoadingFuture] = useState(false)
  const [loadingStats, setLoadingStats] = useState(false)
  
  // OTP for starting ride
  const [otpInput, setOtpInput] = useState("")
  const [showOtpDialog, setShowOtpDialog] = useState(false)

  // Reassignment request modal state
  const [showReassignRequestModal, setShowReassignRequestModal] = useState(false)
  const [reassignRequestReason, setReassignRequestReason]       = useState("")
  const [submittingReassignRequest, setSubmittingReassignRequest] = useState(false)
  
  // Socket.io state
  const [socketConnected, setSocketConnected] = useState(false)
  const [locationTrackingActive, setLocationTrackingActive] = useState(false)
  const socketRef = useRef<Socket | null>(null)
  const locationIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const watchIdRef = useRef<number | null>(null)
  const lastLocationRef = useRef<{ lat: number, lng: number } | null>(null)
  
  // payment form state
  const [bankAccount, setBankAccount] = useState((navState.bankAccount as any) || null)
  const [accountHolderName, setAccountHolderName] = useState(bankAccount?.accountHolderName || "")
  const [bankName, setBankName] = useState(bankAccount?.bankName || "")
  const [accountNumber, setAccountNumber] = useState(bankAccount?.accountNumber || "")
  const [iban, setIban] = useState(bankAccount?.iban || "")
  const [swiftCode, setSwiftCode] = useState(bankAccount?.swiftCode || "")
  const [isEditingPayment, setIsEditingPayment] = useState(bankAccount ? false : true)
  const [selectedDocument, setSelectedDocument] = useState<any>(null)
  const [driverProfile, setDriverProfile] = useState<any>(null)
  const isMobile = useMobile()
  const navigate = useNavigate()
  const [driverDocumentsState, setDriverDocumentsState] = useState<any[] | null>(null)
  const [loadingDocuments, setLoadingDocuments] = useState(true)

  const allDocsApproved = useMemo(
    () =>
      areDriverComplianceDocsAndProfileApproved(
        driverProfile?.documents,
        driverProfile?.picture
      ),
    [driverProfile]
  )
  /** Documents missing, under review, or rejected — ride features locked; Documents + Settings (view profile) stay available. */
  const docGateLocked = !loadingDocuments && (!driverProfile || !allDocsApproved)
  const rideUiLocked = loadingDocuments || docGateLocked || paymentSetupPending
  const isRejected =
    driverProfile?.complianceStatus === "rejected" || isRejectedFromNav
  const applicationRejectionReason =
    (driverProfile?.rejectionReason as string | undefined) || rejectionReasonNav || ""

  const getAuthHeaders = () => {
    const token = localStorage.getItem('token')
    return token ? { 'Authorization': `Bearer ${token}` } : {}
  }

  // ==================== SOCKET.IO SETUP ====================
  
  /**
   * Initialize Socket.IO connection
   */
  const initializeSocket = () => {
    if (socketRef.current?.connected) {
      console.log('✅ Socket already connected')
      return
    }

    console.log('🔌 Initializing socket connection...')
    const token = localStorage.getItem('token')
    
    const socket = io(API_BASE, {
      auth: token ? { token: `Bearer ${token}` } : {},
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: Infinity,
      timeout: 20000,
    })

    socket.on('connect', () => {
      console.log('✅ Socket connected:', socket.id)
      setSocketConnected(true)
      toast({
        title: "Connected",
        description: "Real-time tracking is now active",
      })
    })

    socket.on('disconnect', (reason) => {
      console.log('❌ Socket disconnected:', reason)
      setSocketConnected(false)
    })

    socket.on('connect_error', (error) => {
      console.error('❌ Socket connection error:', error)
      setSocketConnected(false)
    })

    socket.on('reconnect', (attemptNumber) => {
      console.log(`✅ Socket reconnected after ${attemptNumber} attempts`)
      setSocketConnected(true)
      toast({
        title: "Reconnected",
        description: "Real-time tracking resumed",
      })
    })

    socket.on('error', (error) => {
      console.error('❌ Socket error:', error)
      toast({
        title: "Connection Error",
        description: error.message || "An error occurred",
        variant: "destructive",
      })
    })

    socketRef.current = socket
  }

  /**
   * Start tracking driver location
   */
  const startLocationTracking = () => {
    if (locationTrackingActive) {
      console.log('⚠️ Location tracking already active')
      return
    }

    if (!currentRide) {
      console.log('⚠️ No current ride - cannot start tracking')
      return
    }

    console.log('📍 Starting location tracking for ride:', currentRide.id)
    setLocationTrackingActive(true)

    // Use Geolocation API for continuous tracking
    if (navigator.geolocation) {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude } = position.coords
          
          // Only send update if location changed significantly (>10 meters)
          const lastLoc = lastLocationRef.current
          if (lastLoc) {
            const distance = calculateDistance(
              lastLoc.lat, lastLoc.lng,
              latitude, longitude
            )
            if (distance < 0.01) { // ~10 meters
              return
            }
          }

          lastLocationRef.current = { lat: latitude, lng: longitude }
          
          console.log(`📍 Location update: ${latitude}, ${longitude}`)
          sendLocationUpdate(latitude, longitude)
        },
        (error) => {
          console.error('❌ Geolocation error:', error)
          toast({
            title: "Location Error",
            description: "Unable to access your location. Please enable location services.",
            variant: "destructive",
          })
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        }
      )

      // Fallback: Also send updates every 15 seconds
      locationIntervalRef.current = setInterval(() => {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords
            lastLocationRef.current = { lat: latitude, lng: longitude }
            sendLocationUpdate(latitude, longitude)
          },
          (error) => console.error('Fallback geolocation error:', error),
          { enableHighAccuracy: true, timeout: 5000, maximumAge: 10000 }
        )
      }, 15000)

      toast({
        title: "Location Tracking Active",
        description: "Your location is being shared with the customer",
      })
    } else {
      toast({
        title: "Location Not Supported",
        description: "Your browser doesn't support location tracking",
        variant: "destructive",
      })
    }
  }

  /**
   * Stop tracking driver location
   */
  const stopLocationTracking = () => {
    console.log('🛑 Stopping location tracking')
    setLocationTrackingActive(false)

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }

    if (locationIntervalRef.current) {
      clearInterval(locationIntervalRef.current)
      locationIntervalRef.current = null
    }

    lastLocationRef.current = null

    toast({
      title: "Location Tracking Stopped",
      description: "Your location is no longer being shared",
    })
  }

  /**
   * Send location update via socket
   */
  const sendLocationUpdate = (lat: number, lng: number) => {
    if (!socketRef.current?.connected) {
      console.warn('⚠️ Socket not connected - cannot send location')
      return
    }

    if (!currentRide) {
      console.warn('⚠️ No current ride - cannot send location')
      return
    }

    const payload = {
      bookingId: currentRide.id,
      lat,
      lng,
      serviceType: currentRide.serviceType || 'airport',
    }

    console.log('📡 Sending location update:', payload)
    socketRef.current.emit('driverLocationUpdate', payload)
  }

  /**
   * Calculate distance between two coordinates (in km)
   */
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371 // Earth's radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180
    const dLon = ((lon2 - lon1) * Math.PI) / 180
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  // ==================== RIDE MANAGEMENT ====================

  // Fetch current ride
  const fetchCurrentRide = async () => {
    if (rideUiLocked) return
    
    setLoadingCurrent(true)
    try {
      const res = await axios.get(`${API_BASE}/api/driver-assignment/current`, {
        headers: getAuthHeaders()
      })
      setCurrentRide(res.data.currentRide)
    } catch (err) {
      console.error('[DriverView] fetch current ride error', err)
      if (err.response?.status !== 404) {
        toast({
          title: 'Error',
          description: 'Failed to load current ride',
          variant: 'destructive'
        })
      }
    } finally {
      setLoadingCurrent(false)
    }
  }

  // Fetch ride history
  const fetchRideHistory = async () => {
    if (rideUiLocked) return
    
    setLoadingHistory(true)
    try {
      const res = await axios.get(`${API_BASE}/api/driver-assignment/history`, {
        headers: getAuthHeaders(),
        params: { page: 1, limit: 20 }
      })
      setRideHistory(res.data.rides || [])
    } catch (err) {
      console.error('[DriverView] fetch ride history error', err)
      toast({
        title: 'Error',
        description: 'Failed to load ride history',
        variant: 'destructive'
      })
    } finally {
      setLoadingHistory(false)
    }
  }

  // Fetch future rides
  const fetchFutureRides = async () => {
    if (rideUiLocked) return
    
    setLoadingFuture(true)
    try {
      const res = await axios.get(`${API_BASE}/api/driver-assignment/future`, {
        headers: getAuthHeaders()
      })
      setFutureRides(res.data.futureRides || [])
    } catch (err) {
      console.error('[DriverView] fetch future rides error', err)
      toast({
        title: 'Error',
        description: 'Failed to load future rides',
        variant: 'destructive'
      })
    } finally {
      setLoadingFuture(false)
    }
  }

  // Fetch driver statistics
  const fetchDriverStats = async (period = 'today') => {
    if (rideUiLocked) return
    
    setLoadingStats(true)
    try {
      const res = await axios.get(`${API_BASE}/api/driver-assignment/stats`, {
        headers: getAuthHeaders(),
        params: { period }
      })
      setDriverStats(res.data.stats)
    } catch (err) {
      console.error('[DriverView] fetch driver stats error', err)
    } finally {
      setLoadingStats(false)
    }
  }

  // Start ride with OTP
  const handleStartRide = async () => {
    if (!otpInput || !currentRide) return
    
    try {
      const res = await axios.post(
        `${API_BASE}/api/ride/driver/start/${currentRide.serviceType}/${currentRide.id}`,
        {
          otp: otpInput
        },
        { headers: getAuthHeaders() }
      )
      
      toast({
        title: 'Success',
        description: 'Ride started successfully'
      })
      
      setShowOtpDialog(false)
      setOtpInput("")
      fetchCurrentRide() // Refresh current ride
      fetchDriverStats() // Refresh stats
    } catch (err) {
      console.error('[DriverView] start ride error', err)
      toast({
        title: 'Error',
        description: err.response?.data?.error || 'Failed to start ride',
        variant: 'destructive'
      })
    }
  }

  // Complete ride
  const handleCompleteRide = async () => {
    if (!currentRide) return
    
    try {
      const res = await axios.post(
        `${API_BASE}/api/ride/driver/complete/${currentRide.serviceType}/${currentRide.id}`,
        {},
        { headers: getAuthHeaders() }
      )
      
      toast({
        title: 'Success',
        description: 'Ride completed successfully'
      })
      
      fetchCurrentRide() // Refresh current ride
      fetchRideHistory() // Refresh history
      fetchDriverStats() // Refresh stats
    } catch (err) {
      console.error('[DriverView] complete ride error', err)
      toast({
        title: 'Error',
        description: err.response?.data?.error || 'Failed to complete ride',
        variant: 'destructive'
      })
    }
  }

  // ==================== EFFECTS ====================

  useEffect(() => {
    // populate fields when bankAccount state changes
    if (bankAccount) {
      setAccountHolderName(bankAccount.accountHolderName || "")
      setBankName(bankAccount.bankName || "")
      setAccountNumber(bankAccount.accountNumber || "")
      setIban(bankAccount.iban || "")
      setSwiftCode(bankAccount.swiftCode || "")
      setPaymentSetupPending(false)
      setIsEditingPayment(false)
    }
  }, [bankAccount])

  useEffect(() => {
    // Fetch bank account from backend on mount
    const fetchBank = async () => {
      try {
        const res = await axios.get(`${API_BASE}/api/bank/driver`, { 
          headers: getAuthHeaders() 
        })
        if (res?.data?.bankAccount && Object.keys(res.data.bankAccount).length) {
          setBankAccount(res.data.bankAccount)
          setPaymentSetupPending(false)
          if (activeSidebarTab === 'Payments') setActiveSidebarTab('Home')
        }
      } catch (err) {
        // ignore — no bank account found or unauthorized
      }
    }
    fetchBank()
    
    // Fetch driver profile and documents
    const fetchProfile = async () => {
      try {
        setLoadingDocuments(true)
        const res = await axios.get(`${API_BASE}/api/driver/profile`, { 
          headers: getAuthHeaders() 
        })
        setDriverProfile(res?.data)
        const docs = res?.data?.documents || []
        
        // normalize docs to expected shape
        const normalized = docs.map((d: any) => {
          let status = 'reviewed'
          if (d.isApproved) status = 'success'
          else if (d.rejectionReason) status = 'rejected'
          else if (d.expiryDate && new Date(d.expiryDate) <= new Date()) status = 'expired'
          
          return {
            id: d._id,
            type: d.type ? d.type.charAt(0).toUpperCase() + d.type.slice(1) : 'Unknown',
            name: d.type ? (d.type === 'id_card' ? 'CNIC' : (d.type === 'registration' ? 'Vehicle Registration' : d.type.charAt(0).toUpperCase() + d.type.slice(1))) : 'Document',
            status,
            uploadDate: d.createdAt ? new Date(d.createdAt).toLocaleDateString() : null,
            expiryDate: d.expiryDate ? new Date(d.expiryDate).toLocaleDateString() : null,
            fileUrl: d.url,
            raw: d,
          }
        })
        setDriverDocumentsState(normalized)
      } catch (err) {
        console.error('[DriverView] fetch profile docs error', err?.response || err)
      } finally {
        setLoadingDocuments(false)
      }
    }
    fetchProfile()
  }, [])

  useEffect(() => {
    if (rideUiLocked) return
    fetchCurrentRide()
    fetchRideHistory()
    fetchFutureRides()
    fetchDriverStats("today")
    // rideUiLocked gates access; fetch helpers intentionally omitted from deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rideUiLocked])

  useEffect(() => {
    if (!docGateLocked || paymentSetupPending) return
    const blocked = new Set(["Home", "History", "Reports", "Chat", "Issues", "Payments"])
    setActiveSidebarTab((tab) => (blocked.has(tab) ? "Documents" : tab))
    setActiveTab("Documents")
  }, [docGateLocked, paymentSetupPending])

  /**
   * 🔌 Auto-initialize socket when component mounts
   */
  useEffect(() => {
    initializeSocket()

    return () => {
      // Cleanup on unmount
      if (socketRef.current) {
        console.log('🔌 Disconnecting socket on unmount')
        socketRef.current.disconnect()
        socketRef.current = null
      }
      stopLocationTracking()
    }
  }, [])

  /**
   * 📍 Auto-start/stop location tracking based on current ride
   */
  useEffect(() => {
    if (!currentRide) {
      // No ride - stop tracking
      if (locationTrackingActive) {
        stopLocationTracking()
      }
      return
    }

    const rideStatus = currentRide.status
    const timeUntilRide = getTimeUntilRide(currentRide)

    // Determine if we should track
    const shouldTrack = shouldTrackLocation(rideStatus)
    
    // Start tracking if:
    // 1. Ride is in a trackable status
    // 2. Either ride has already started OR will start within 35 minutes
    const shouldStartTracking = shouldTrack && (
      ['in-progress', 'ongoing', 'enroute'].includes(rideStatus?.toLowerCase()) ||
      (timeUntilRide !== null && timeUntilRide <= 35 * 60 * 1000) // 35 minutes in ms
    )

    if (shouldStartTracking && !locationTrackingActive) {
      console.log('🚀 Auto-starting location tracking')
      console.log('   Ride status:', rideStatus)
      console.log('   Time until ride:', timeUntilRide ? `${Math.floor(timeUntilRide / 60000)} minutes` : 'N/A')
      startLocationTracking()
    } else if (!shouldTrack && locationTrackingActive) {
      console.log('🛑 Auto-stopping location tracking')
      stopLocationTracking()
    }
  }, [currentRide?.status, currentRide?.pickupTime])

  /**
   * 📍 Join booking room when current ride changes
   */
  useEffect(() => {
    if (currentRide && socketRef.current?.connected) {
      const bookingId = currentRide.id
      console.log(`📦 Joining booking room: booking_${bookingId}`)
      socketRef.current.emit('joinBooking', { bookingId })
    }
  }, [currentRide?.id, socketConnected])

  const driverDocuments = [
    {
      id: 1,
      type: "CNIC",
      name: "National Identity Card",
      status: "success",
      uploadDate: "2024-01-15",
      expiryDate: "2029-01-15",
      fileUrl: "#",
    },
    {
      id: 2,
      type: "License",
      name: "Driving License",
      status: "reviewed",
      uploadDate: "2024-01-10",
      expiryDate: "2026-01-10",
      fileUrl: "#",
    },
  ]

  const docsToShow = driverDocumentsState || driverDocuments

  const rejectedProfileReason = getDriverPictureRejectionReason(driverProfile?.picture)
  const rejectedProfilePreviewUrl = rejectedProfileReason
    ? getDriverProfilePictureUrlFromPicture(driverProfile?.picture)
    : null

  const profilePictureRejectedCard =
    rejectedProfileReason && rejectedProfilePreviewUrl ? (
      <Card className="rounded-none shadow-none border-red-200 md:col-span-2">
        <CardContent className="p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex shrink-0 justify-center sm:w-28">
              <div className="relative h-28 w-28 overflow-hidden rounded-lg border border-red-200 bg-gray-50">
                <img
                  src={rejectedProfilePreviewUrl}
                  alt="Rejected profile"
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src = "/placeholder.svg"
                  }}
                />
              </div>
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <User className="h-5 w-5 text-gray-500" />
                  <div>
                    <h3 className="font-medium text-gray-900">Profile picture</h3>
                    <p className="text-sm text-gray-500">Rejected — upload a new photo</p>
                  </div>
                </div>
                <Badge className="bg-red-100 text-red-800">
                  <div className="flex items-center gap-1">
                    <XCircle className="h-4 w-4" />
                    <span>Rejected</span>
                  </div>
                </Badge>
              </div>
              <div className="rounded border border-red-200 bg-red-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-red-800">Reason</p>
                <p className="mt-1 text-sm text-red-900">{rejectedProfileReason}</p>
              </div>
              <p className="text-sm text-gray-700">
                Open the upload page to replace your profile photo. It will be sent for admin review again.
              </p>
              <Button
                size="sm"
                className="w-full bg-orange-600 hover:bg-orange-700 text-white sm:w-auto"
                onClick={() =>
                  navigate("/driver-dashboard", {
                    state: {
                      reuploadProfilePicture: true,
                      profilePictureRejectionReason: rejectedProfileReason,
                    },
                  })
                }
              >
                <Upload className="mr-2 h-4 w-4" />
                Re-upload profile picture
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    ) : null

  const getStatusColor = (status: string) => {
    switch (status) {
      case "success":
        return "bg-green-100 text-green-800"
      case "reviewed":
        return "bg-blue-100 text-blue-800"
      case "rejected":
        return "bg-red-100 text-red-800"
      case "expired":
        return "bg-orange-100 text-orange-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle className="w-4 h-4" />
      case "reviewed":
        return <Eye className="w-4 h-4" />
      case "rejected":
        return <XCircle className="w-4 h-4" />
      case "expired":
        return <AlertTriangle className="w-4 h-4" />
      default:
        return <Clock className="w-4 h-4" />
    }
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case "Ride History":
        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">Ride History</h2>
              <Button 
                variant="outline" 
                className="text-gray-600 bg-transparent"
                onClick={fetchRideHistory}
                disabled={loadingHistory}
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${loadingHistory ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
            
            {loadingHistory ? (
              <div className="text-center py-8">
                <SkyMoveLogoLoader variant="compact" showWordmark={false} message="Loading ride history…" />
              </div>
            ) : rideHistory.length === 0 ? (
              <Card className="rounded-none shadow-none">
                <CardContent className="p-6">
                  <div className="text-center py-8">
                    <History className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No ride history</h3>
                    <p className="text-gray-500">Your completed rides will appear here</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {rideHistory.map((ride) => (
                  <Card key={ride.id} className="rounded-none shadow-none">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className="bg-gray-100 text-gray-800 text-xs">
                              {ride.serviceType}
                            </Badge>
                            <span className="text-sm text-gray-500">
                              {ride.date} • {ride.time}
                            </span>
                            <Badge className={ride.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                              {ride.fare}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                            <MapPin className="w-4 h-4" />
                            <span>
                              {ride.from} → {ride.to}
                            </span>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-500">
                            <span>{ride.distance}</span>
                            <span>{ride.duration}</span>
                            <span>Customer: {ride.customer}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <Badge className={getStatusColor(ride.status === 'completed' ? 'success' : 'rejected')}>
                            {ride.status}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )

      case "Current Ride":
        return (
          <div className="space-y-6">
            {/* Location Tracking Status Indicator */}
            {currentRide && (
              <Card className={`rounded-none shadow-none border-2 ${
                locationTrackingActive 
                  ? 'border-green-200 bg-green-50' 
                  : 'border-yellow-200 bg-yellow-50'
              }`}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {socketConnected ? (
                        <Wifi className="w-5 h-5 text-green-600" />
                      ) : (
                        <WifiOff className="w-5 h-5 text-red-600" />
                      )}
                      <div>
                        <p className="font-medium text-gray-900">
                          {locationTrackingActive ? '📍 Location Sharing Active' : '⏸️ Location Sharing Paused'}
                        </p>
                        <p className="text-sm text-gray-600">
                          {socketConnected ? 'Connected' : 'Disconnected'} • 
                          {locationTrackingActive 
                            ? ' Customer can see your location' 
                            : ' Will auto-start 35 min before pickup'}
                        </p>
                      </div>
                    </div>
                    {locationTrackingActive && (
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                        <span className="text-sm font-medium text-green-700">Live</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {loadingCurrent ? (
              <Card className="rounded-none shadow-none">
                <CardContent className="p-6">
                  <div className="text-center py-8">
                    <SkyMoveLogoLoader variant="compact" showWordmark={false} message="Loading current ride…" />
                  </div>
                </CardContent>
              </Card>
            ) : !currentRide ? (
              <Card className="rounded-none shadow-none">
                <CardContent className="p-6">
                  <div className="text-center py-8">
                    <Car className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No active ride</h3>
                    <p className="text-gray-500">Your current ride will appear here</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <>
                <Card className="rounded-none shadow-none border-orange-200 bg-orange-50">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="text-xl font-semibold text-gray-900">Current Live Ride</h2>
                        <Badge className="mt-1 bg-gray-100 text-gray-800 text-xs">
                          {currentRide.serviceType}
                        </Badge>
                      </div>
                      <Badge className="bg-orange-600 text-white">
                        {currentRide.status}
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <div className="space-y-3">
                          {/* ADD THIS BLOCK - Pickup Date & Time */}
                            {currentRide.pickupTime && (
                              <div className="flex items-center gap-2">
                                <Calendar className="w-5 h-5 text-orange-600" />
                                <div>
                                  <p className="text-sm text-gray-500">Pickup Date & Time</p>
                                  <p className="font-medium">
                                    {new Date(currentRide.pickupTime).toLocaleDateString('en-US', {
                                      month: 'short',
                                      day: 'numeric',
                                      year: 'numeric'
                                    })} • {new Date(currentRide.pickupTime).toLocaleTimeString('en-US', {
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })}
                                  </p>
                                </div>
                              </div>
                            )}
                            {/* END OF NEW BLOCK */}
                          <div className="flex items-center gap-2">
                            <MapPin className="w-5 h-5 text-orange-600" />
                            <div>
                              <p className="text-sm text-gray-500">Pickup</p>
                              <p className="font-medium">{currentRide.from}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Navigation className="w-5 h-5 text-orange-600" />
                            <div>
                              <p className="text-sm text-gray-500">Destination</p>
                              <p className="font-medium">{currentRide.to}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="w-5 h-5 text-orange-600" />
                            <div>
                              <p className="text-sm text-gray-500">Duration</p>
                              <p className="font-medium">{currentRide.duration}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div>
                        <div className="space-y-3">
                          <div className="flex items-center gap-2">
                            <Users className="w-5 h-5 text-orange-600" />
                            <div>
                              <p className="text-sm text-gray-500">Customer</p>
                              <p className="font-medium">{currentRide.customer}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Phone className="w-5 h-5 text-orange-600" />
                            <div>
                              <p className="text-sm text-gray-500">Contact</p>
                              <p className="font-medium">{currentRide.customerPhone}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <DollarSign className="w-5 h-5 text-orange-600" />
                            <div>
                              <p className="text-sm text-gray-500">Fare</p>
                              <p className="font-medium text-lg">{currentRide.fare}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {currentRide.otpCode && (
                      <div className="mt-4 p-3 bg-white rounded border border-orange-200">
                        <p className="text-sm font-medium text-gray-700">OTP Code:</p>
                        <p className="text-2xl font-bold text-orange-600">{currentRide.otpCode}</p>
                      </div>
                    )}
                    
                    <div className="flex gap-3 mt-6">
                      {/* {currentRide.status === 'driver-assigned' && (
                        <Button 
                          className="bg-green-600 hover:bg-green-700 text-white flex-1"
                          onClick={() => setShowOtpDialog(true)}
                        >
                          <Play className="w-4 h-4 mr-2" />
                          Start Ride
                        </Button>
                      )} */}
                      {currentRide.status === 'driver-assigned' && (() => {
                        // ── inline helper: can this driver still request reassignment? ──
                        const pickupMs = currentRide.pickupTime ? new Date(currentRide.pickupTime).getTime() : null;
                        const minutesLeft = pickupMs ? (pickupMs - Date.now()) / (1000 * 60) : null;
                        const canRequestReassignment = minutesLeft !== null && minutesLeft >= 50;

                        return (
                          <>
                            <Button
                              className="bg-green-600 hover:bg-green-700 text-white flex-1"
                              onClick={() => setShowOtpDialog(true)}
                            >
                              <Play className="w-4 h-4 mr-2" />
                              Start Ride
                            </Button>

                            {/* Request Reassignment button — visible only while >= 50 min to pickup */}
                            <Button
                              variant="outline"
                              className={`flex-1 ${canRequestReassignment ? 'text-orange-700 border-orange-300 hover:bg-orange-50' : 'opacity-40 cursor-not-allowed'}`}
                              onClick={() => canRequestReassignment && setShowReassignRequestModal(true)}
                              disabled={!canRequestReassignment}
                              title={canRequestReassignment ? 'Request the admin to reassign this ride' : `Cannot request reassignment: less than 50 min until pickup (${minutesLeft !== null ? Math.max(0, Math.floor(minutesLeft)) : '?'} min left)`}
                            >
                              <AlertTriangle className="w-4 h-4 mr-2" />
                              Request Reassignment
                            </Button>
                          </>
                        );
                      })()}
                      
                      {currentRide.status === 'in-progress' && (
                        <Button 
                          className="flex-1 bg-[#f97015] text-white hover:bg-orange-600"
                          onClick={handleCompleteRide}
                        >
                          <CheckSquare className="w-4 h-4 mr-2" />
                          Complete Ride
                        </Button>
                      )}
                      
                      {currentRide.navigationLink && (
                        <Button 
                          variant="outline" 
                          className="text-gray-600 bg-transparent"
                          onClick={() => window.open(currentRide.navigationLink, '_blank')}
                        >
                          <Navigation className="w-4 h-4 mr-2" />
                          Navigate
                        </Button>
                      )}
                      
                      <Button 
                        variant="outline" 
                        className="text-gray-600 bg-transparent"
                        onClick={() => window.open(`tel:${currentRide.customerPhone}`)}
                      >
                        <Phone className="w-4 h-4 mr-2" />
                        Call
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="rounded-none shadow-none">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Today's Rides</p>
                          <p className="text-2xl font-bold text-gray-900">
                            {driverStats?.totalRides || 0}
                          </p>
                          <div className="flex items-center gap-1 mt-2">
                            <TrendingUp className="w-4 h-4 text-green-600" />
                            <span className="text-sm text-green-600">
                              {driverStats?.ridesChange || '+0%'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-none shadow-none">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Today's Earnings</p>
                          <p className="text-2xl font-bold text-gray-900">
                            ${driverStats?.totalEarnings || '0.00'}
                          </p>
                          <div className="flex items-center gap-1 mt-2">
                            <DollarSign className="w-4 h-4 text-green-600" />
                            <span className="text-sm text-green-600">From {driverStats?.totalRides || 0} rides</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="rounded-none shadow-none">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Rating</p>
                          <p className="text-2xl font-bold text-gray-900">
                            {driverStats?.averageRating || '4.8'}
                          </p>
                          <div className="flex items-center gap-1 mt-2">
                            <Star className="w-4 h-4 text-yellow-500 fill-current" />
                            <span className="text-sm text-gray-500">
                              Based on {driverStats?.totalRatings || 0} rides
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </>
            )}
          </div>
        )

      case "Future Rides":
        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">Scheduled Rides</h2>
              <Button 
                variant="outline" 
                className="text-gray-600 bg-transparent"
                onClick={fetchFutureRides}
                disabled={loadingFuture}
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${loadingFuture ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
            
            {loadingFuture ? (
              <div className="text-center py-8">
                <SkyMoveLogoLoader variant="compact" showWordmark={false} message="Loading future rides…" />
              </div>
            ) : futureRides.length === 0 ? (
              <Card className="rounded-none shadow-none">
                <CardContent className="p-6">
                  <div className="text-center py-8">
                    <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No scheduled rides</h3>
                    <p className="text-gray-500">Your upcoming rides will appear here</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {futureRides.map((ride) => (
                  <Card key={ride.id} className="rounded-none shadow-none">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Calendar className="w-4 h-4 text-orange-600" />
                            <Badge className="bg-gray-100 text-gray-800 text-xs">
                              {ride.serviceType}
                            </Badge>
                            <span className="font-medium">
                              {ride.date} • {ride.time}
                            </span>
                            <Badge className="bg-blue-100 text-blue-800">Scheduled</Badge>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                            <MapPin className="w-4 h-4" />
                            <span>
                              {ride.from} → {ride.to}
                            </span>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-500">
                            <span>Customer: {ride.customer}</span>
                            <span>{ride.customerPhone}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-semibold text-gray-900">{ride.fare}</p>
                          <p className="text-sm text-gray-500">Estimated</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )

      case "Documents":
        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">Driver Documents</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {profilePictureRejectedCard}
              {docsToShow.map((doc) => (
                <Card key={doc.id} className="rounded-none shadow-none">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <FileText className="w-5 h-5 text-gray-500" />
                        <div>
                          <h3 className="font-medium text-gray-900">{doc.name}</h3>
                          <p className="text-sm text-gray-500">{doc.type}</p>
                        </div>
                      </div>
                      <Badge className={getStatusColor(doc.status)}>
                        <div className="flex items-center gap-1">
                          {getStatusIcon(doc.status)}
                          <span className="capitalize">{doc.status}</span>
                        </div>
                      </Badge>
                    </div>
                    <div className="space-y-2 text-sm text-gray-600">
                      <div className="flex justify-between">
                        <span>Uploaded:</span>
                        <span>{doc.uploadDate}</span>
                      </div>
                      {doc.expiryDate && (
                        <div className="flex justify-between">
                          <span>Expires:</span>
                          <span>{doc.expiryDate}</span>
                        </div>
                      )}
                      {doc.status === "rejected" && doc.raw?.rejectionReason && (
                        <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded">
                          <p className="text-sm text-red-800">{doc.raw.rejectionReason}</p>
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2 mt-3">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="text-gray-600 flex-1 bg-transparent" 
                        onClick={() => { 
                          setSelectedDocument(doc); 
                          setShowDocumentModal(true); 
                        }}
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        View
                      </Button>
                      {(doc.status === "rejected" || doc.status === "expired") && (
                        <Button 
                          size="sm" 
                          className="bg-orange-600 hover:bg-orange-700 text-white flex-1" 
                          onClick={() => navigate('/driver-dashboard', { state: { reuploadDocument: doc } })}
                        >
                          <Upload className="w-4 h-4 mr-1" />
                          Reupload
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )

      default:
        return (
          <div className="text-center py-8">
            <p className="text-gray-500">Select a tab to view content</p>
          </div>
        )
    }
  }

  return (
    <div className={appDashboardRoot}>
      {/* OTP Dialog */}
      {showOtpDialog && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded shadow-lg max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-medium mb-4">Enter OTP to Start Ride</h3>
            <p className="text-sm text-gray-600 mb-4">
              Please ask the customer for the OTP code to verify and start the ride.
            </p>
            <input
              type="text"
              placeholder="Enter 6-digit OTP"
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value)}
              maxLength={6}
              className="w-full px-3 py-2 border border-gray-300 rounded-md mb-4"
            />
            <div className="flex gap-3">
              <Button 
                onClick={handleStartRide}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                disabled={otpInput.length !== 6}
              >
                Start Ride
              </Button>
              <Button 
                onClick={() => {
                  setShowOtpDialog(false)
                  setOtpInput("")
                }}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Reassignment Request Modal (driver side) ──────────────────── */}
      {showReassignRequestModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded shadow-lg max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold mb-1">Request Ride Reassignment</h3>
            <p className="text-sm text-gray-500 mb-4">
              Explain why you need this ride reassigned. The admin will review your request.
            </p>

            <Textarea
              placeholder="e.g. Vehicle breakdown, personal emergency…"
              value={reassignRequestReason}
              onChange={(e) => setReassignRequestReason(e.target.value)}
              rows={3}
              className="resize-none mb-4"
              disabled={submittingReassignRequest}
            />

            <div className="flex gap-3">
              <Button
                onClick={async () => {
                  if (!reassignRequestReason.trim()) {
                    toast({ title: "Error", description: "Please provide a reason.", variant: "destructive" });
                    return;
                  }
                  setSubmittingReassignRequest(true);
                  try {
                    // Determine serviceType from currentRide
                    const serviceTypeMap: Record<string, string> = {
                      airport: "airport",
                      "city-to-city": "city-to-city",
                      "rent-a-car": "rent-a-car",
                      recreational: "recreational",
                    };
                    const svcType = serviceTypeMap[currentRide.serviceType] || currentRide.serviceType;

                    await axios.post(
                      `${API_BASE}/api/reassignment-request`,
                      {
                        bookingId: currentRide.id,
                        serviceType: svcType,
                        reason: reassignRequestReason.trim(),
                      },
                      { headers: getAuthHeaders() }
                    );

                    toast({ title: "Request Submitted", description: "The admin will review your reassignment request shortly." });
                    setShowReassignRequestModal(false);
                    setReassignRequestReason("");
                  } catch (err: any) {
                    toast({
                      title: "Error",
                      description: err.response?.data?.error || "Failed to submit request.",
                      variant: "destructive",
                    });
                  } finally {
                    setSubmittingReassignRequest(false);
                  }
                }}
                className="flex-1 bg-orange-600 hover:bg-orange-700 text-white"
                disabled={submittingReassignRequest || !reassignRequestReason.trim()}
              >
                {submittingReassignRequest ? "Submitting…" : "Submit Request"}
              </Button>

              <Button
                onClick={() => {
                  setShowReassignRequestModal(false);
                  setReassignRequestReason("");
                }}
                variant="outline"
                className="flex-1"
                disabled={submittingReassignRequest}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {isMobile && sidebarOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-40" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar - keeping same as before */}
      <div
        className={`${
          isMobile
            ? `fixed inset-y-0 left-0 z-50 w-64 transform transition-transform duration-300 ease-in-out ${
                sidebarOpen ? "translate-x-0" : "-translate-x-full"
              }`
            : "w-64"
        } ${appSidebarBase}`}
      >
        <div className="border-b border-gray-100 px-6 pb-5 pt-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#f97015] to-orange-600 shadow-md shadow-orange-500/20">
            <Car className="h-5 w-5 text-white" aria-hidden />
          </div>
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400">Driver</p>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 pb-6 pt-2">
          <button
            onClick={() => {
              if (!rideUiLocked) {
                setActiveSidebarTab("Home")
                if (isMobile) setSidebarOpen(false)
              }
            }}
            disabled={rideUiLocked}
            className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${rideUiLocked ? 'opacity-50 cursor-not-allowed' : ''} ${activeSidebarTab === "Home" ? "font-medium text-orange-600 bg-orange-50 ring-1 ring-orange-200/50 shadow-sm" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
          >
            <Home className="w-5 h-5" />
            <span className={activeSidebarTab === "Home" ? "font-medium" : ""}>Dashboard</span>
          </button>
          
          <button
            onClick={() => {
              if (!rideUiLocked) {
                setActiveSidebarTab("History")
                if (isMobile) setSidebarOpen(false)
              }
            }}
            disabled={rideUiLocked}
            className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${rideUiLocked ? 'opacity-50 cursor-not-allowed' : ''} ${activeSidebarTab === "History" ? "font-medium text-orange-600 bg-orange-50 ring-1 ring-orange-200/50 shadow-sm" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
          >
            <History className="w-5 h-5" />
            <span className={activeSidebarTab === "History" ? "font-medium" : ""}>Ride History</span>
          </button>
          
          <button
            onClick={() => {
              if (!rideUiLocked) {
                setActiveSidebarTab("Reports")
                if (isMobile) setSidebarOpen(false)
              }
            }}
            disabled={rideUiLocked}
            className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${rideUiLocked ? 'opacity-50 cursor-not-allowed' : ''} ${activeSidebarTab === "Reports" ? "font-medium text-orange-600 bg-orange-50 ring-1 ring-orange-200/50 shadow-sm" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
          >
            <BarChart3 className="w-5 h-5" />
            <span className={activeSidebarTab === "Reports" ? "font-medium" : ""}>Reports</span>
          </button>
          
          <button
            onClick={() => {
              if (!rideUiLocked) {
                setActiveSidebarTab("Chat")
                if (isMobile) setSidebarOpen(false)
              }
            }}
            disabled={rideUiLocked}
            className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${rideUiLocked ? 'opacity-50 cursor-not-allowed' : ''} ${activeSidebarTab === "Chat" ? "font-medium text-orange-600 bg-orange-50 ring-1 ring-orange-200/50 shadow-sm" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
          >
            <MessageCircle className="w-5 h-5" />
            <span className={activeSidebarTab === "Chat" ? "font-medium" : ""}>Chat</span>
          </button>
          
          <button
            onClick={() => {
              if (!docGateLocked) {
                setActiveSidebarTab("Payments")
                if (isMobile) setSidebarOpen(false)
              }
            }}
            disabled={docGateLocked}
            className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${docGateLocked ? 'opacity-50 cursor-not-allowed' : ''} ${activeSidebarTab === "Payments" ? "font-medium text-orange-600 bg-orange-50 ring-1 ring-orange-200/50 shadow-sm" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
          >
            <CreditCard className="w-5 h-5" />
            <span className={activeSidebarTab === "Payments" ? "font-medium" : ""}>Payments</span>
          </button>
          
          {/* <button
            onClick={() => {
              if (!rideUiLocked) {
                setActiveSidebarTab("Notifications")
                if (isMobile) setSidebarOpen(false)
              }
            }}
            disabled={rideUiLocked}
            className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${rideUiLocked ? 'opacity-50 cursor-not-allowed' : ''} ${activeSidebarTab === "Notifications" ? "font-medium text-orange-600 bg-orange-50 ring-1 ring-orange-200/50 shadow-sm" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
          >
            <Bell className="w-5 h-5" />
            <span className={activeSidebarTab === "Notifications" ? "font-medium" : ""}>Notifications</span>
          </button> */}
          <button
          onClick={() => {
            if (!rideUiLocked) {
              setActiveSidebarTab("Issues")
              if (isMobile) setSidebarOpen(false)
            }
          }}
          disabled={rideUiLocked}
          className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${rideUiLocked ? 'opacity-50 cursor-not-allowed' : ''} ${activeSidebarTab === "Issues" ? "font-medium text-orange-600 bg-orange-50 ring-1 ring-orange-200/50 shadow-sm" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
        >
          <AlertTriangle className="w-5 h-5" />
          <span className={activeSidebarTab === "Issues" ? "font-medium" : ""}>Issues</span>
        </button>          
          <button
            onClick={() => {
              if (!paymentSetupPending) setActiveSidebarTab("Documents")
              if (isMobile) setSidebarOpen(false)
            }}
            className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${activeSidebarTab === "Documents" ? "font-medium text-orange-600 bg-orange-50 ring-1 ring-orange-200/50 shadow-sm" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
            disabled={paymentSetupPending}
          >
            <FileText className="w-5 h-5" />
            <span className={activeSidebarTab === "Documents" ? "font-medium" : ""}>Documents</span>
          </button>
          
          <button
            onClick={() => {
              if (!paymentSetupPending) {
                setActiveSidebarTab("Settings")
                if (isMobile) setSidebarOpen(false)
              }
            }}
            disabled={paymentSetupPending}
            className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${paymentSetupPending ? 'opacity-50 cursor-not-allowed' : ''} ${activeSidebarTab === "Settings" ? "font-medium text-orange-600 bg-orange-50 ring-1 ring-orange-200/50 shadow-sm" : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
          >
            <Settings className="w-5 h-5" />
            <span className={activeSidebarTab === "Settings" ? "font-medium" : ""}>Settings</span>
          </button>
          <button
            onClick={() => logoutUser("/")}
            className="w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-red-600 transition-colors hover:bg-red-50"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </nav>
      </div>

      {/* Document Modal */}
      {showDocumentModal && selectedDocument && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center" onClick={() => { setShowDocumentModal(false); setSelectedDocument(null); }}>
          <div className="bg-white p-6 rounded shadow-lg max-w-3xl w-full" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-medium">{selectedDocument.name}</h3>
                <p className="text-sm text-muted-foreground">{selectedDocument.type}</p>
              </div>
              <div className="text-right">
                <button onClick={() => { setShowDocumentModal(false); setSelectedDocument(null); }} className="text-gray-500">Close</button>
              </div>
            </div>
            {selectedDocument.fileUrl && (
              <div className="mt-4">
                <img src={selectedDocument.fileUrl} alt={selectedDocument.name} className="mx-auto max-h-[60vh] object-contain" />
              </div>
            )}
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600">Status: <span className="font-medium capitalize">{selectedDocument.status}</span></p>
                {selectedDocument.raw?.rejectionReason && (
                  <p className="text-sm text-red-600 mt-2">Rejection: {selectedDocument.raw.rejectionReason}</p>
                )}
              </div>
              <div className="text-right">
                {selectedDocument.expiryDate && <p className="text-sm text-gray-600">Expires: <span className="font-medium">{selectedDocument.expiryDate}</span></p>}
              </div>
            </div>
            <div className="mt-6 flex gap-3 justify-end">
              <a href={selectedDocument.fileUrl} target="_blank" rel="noreferrer" className="px-4 py-2 bg-gray-100 rounded">Open</a>
              <Button onClick={() => { setShowDocumentModal(false); navigate('/driver-dashboard', { state: { reuploadDocument: selectedDocument } }); }}>Reupload</Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content - keeping rest of the component same */}
      <div className={appMainColumn}>
        <div className={appMainInner}>
        {paymentSetupPending && (
          <div className="mb-4 p-3 bg-yellow-50 border-l-4 border-yellow-400 rounded text-yellow-800">
            <div className="font-medium">Payment Setup Required</div>
            <div className="text-sm">Please add your payment method to access the dashboard features.</div>
          </div>
        )}
        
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
                  ? "Driver Dashboard"
                  : activeSidebarTab === "History"
                    ? "Ride History"
                    : activeSidebarTab === "Reports"
                      ? "Reports"
                      : activeSidebarTab === "Chat"
                        ? "Chat"
                        : activeSidebarTab === "Payments"
                          ? "Payments"
                          : activeSidebarTab === "Notifications"
                            ? "Notifications"
                            : activeSidebarTab === "Documents"
                              ? "Driver Documents"
                              : activeSidebarTab === "Settings"
                                ? "Account Settings"
                                : "Dashboard"}
              </h1>
              <p className="text-sm md:text-base text-gray-600 hidden sm:block">
                {activeSidebarTab === "Home"
                  ? "Manage your rides and track your earnings"
                  : activeSidebarTab === "History"
                    ? "View your completed rides and earnings history"
                    : activeSidebarTab === "Reports"
                      ? "Access your performance reports and analytics"
                      : activeSidebarTab === "Chat"
                        ? "Communicate with customers and support"
                        : activeSidebarTab === "Payments"
                          ? "Manage your payments and fare details"
                          : activeSidebarTab === "Notifications"
                            ? "Stay updated with important notifications"
                            : activeSidebarTab === "Documents"
                              ? "Manage your driver documents and verification status"
                              : activeSidebarTab === "Settings"
                                ? "Update your account settings and preferences"
                                : ""}
              </p>
            </div>
          </div>
        </div>

        {activeSidebarTab === "Home" && (
          <>
            <div className="flex gap-4 md:gap-8 mb-6 md:mb-8 border-b border-gray-200 overflow-x-auto">
              <button
                onClick={() => !rideUiLocked && setActiveTab("Current Ride")}
                disabled={rideUiLocked}
                className={`pb-3 font-medium whitespace-nowrap transition-opacity ${rideUiLocked ? 'opacity-50 cursor-not-allowed' : ''} ${activeTab === "Current Ride" ? "text-orange-600 border-b-2 border-orange-600" : "text-gray-500 hover:text-gray-700"}`}
              >
                Current Ride
              </button>
              <button
                onClick={() => !rideUiLocked && setActiveTab("Ride History")}
                disabled={rideUiLocked}
                className={`pb-3 font-medium whitespace-nowrap transition-opacity ${rideUiLocked ? 'opacity-50 cursor-not-allowed' : ''} ${activeTab === "Ride History" ? "text-orange-600 border-b-2 border-orange-600" : "text-gray-500 hover:text-gray-700"}`}
              >
                Ride History
              </button>
              <button
                onClick={() => !rideUiLocked && setActiveTab("Future Rides")}
                disabled={rideUiLocked}
                className={`pb-3 font-medium whitespace-nowrap transition-opacity ${rideUiLocked ? 'opacity-50 cursor-not-allowed' : ''} ${activeTab === "Future Rides" ? "text-orange-600 border-b-2 border-orange-600" : "text-gray-500 hover:text-gray-700"}`}
              >
                Future Rides
              </button>
              <button
                onClick={() => setActiveTab("Documents")}
                className={`pb-3 font-medium whitespace-nowrap ${activeTab === "Documents" ? "text-orange-600 border-b-2 border-orange-600" : "text-gray-500 hover:text-gray-700"}`}
                disabled={paymentSetupPending}
              >
                Documents
              </button>
            </div>
            
            {docGateLocked && !paymentSetupPending ? (
              <div className="space-y-4">
                {isRejected ? (
                  <Card className="rounded-none shadow-none border-red-200 bg-red-50">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <AlertTriangle className="w-6 h-6 text-red-600 mt-1 flex-shrink-0" />
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-red-900 mb-2">Application Rejected</h3>
                          <p className="text-red-800 mb-4">
                            Your driver application has been rejected. Please review the reason below and resubmit your documents.
                          </p>
                          {applicationRejectionReason ? (
                            <div className="bg-white p-4 rounded border border-red-200">
                              <p className="text-sm font-medium text-gray-700 mb-1">Rejection Reason:</p>
                              <p className="text-gray-900">{applicationRejectionReason}</p>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <Card className="rounded-none shadow-none border-amber-200 bg-amber-50">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <AlertTriangle className="w-6 h-6 text-amber-600 mt-1 flex-shrink-0" />
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-amber-900 mb-2">Documents Required</h3>
                          <p className="text-amber-900 text-sm">
                            Complete document verification before you can use the driver dashboard. Open{" "}
                            <span className="font-medium">Documents</span> to upload or replace files, or wait until all
                            documents are approved.
                            {rejectedProfileReason ? (
                              <span className="mt-2 block font-medium text-amber-950">
                                Your profile photo was rejected — open{" "}
                                <span className="font-semibold">Documents</span> to see the reason and upload a new
                                picture.
                              </span>
                            ) : null}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
                {renderTabContent()}
              </div>
            ) : (
              renderTabContent()
            )}
          </>
        )}

        {activeSidebarTab === "History" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">Complete Ride History</h2>
              <div className="flex gap-2">
                <Button variant="outline" className="text-gray-600 bg-transparent">
                  Filter
                </Button>
                <Button 
                  variant="outline" 
                  className="text-gray-600 bg-transparent"
                  onClick={fetchRideHistory}
                  disabled={loadingHistory}
                >
                  <RefreshCw className={`w-4 h-4 mr-2 ${loadingHistory ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
              </div>
            </div>
            
            {loadingHistory ? (
              <div className="text-center py-8">
                <SkyMoveLogoLoader variant="compact" showWordmark={false} message="Loading ride history…" />
              </div>
            ) : rideHistory.length === 0 ? (
              <Card className="rounded-none shadow-none">
                <CardContent className="p-6">
                  <div className="text-center py-8">
                    <History className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No ride history</h3>
                    <p className="text-gray-500">Your completed rides will appear here</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {rideHistory.map((ride) => (
                  <Card key={ride.id} className="rounded-none shadow-none">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className="bg-gray-100 text-gray-800 text-xs">
                              {ride.serviceType}
                            </Badge>
                            <span className="text-sm text-gray-500">
                              {ride.date} • {ride.time}
                            </span>
                            <Badge className={ride.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                              {ride.fare}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                            <MapPin className="w-4 h-4" />
                            <span>
                              {ride.from} → {ride.to}
                            </span>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-500">
                            <span>{ride.distance}</span>
                            <span>{ride.duration}</span>
                            <span>Customer: {ride.customer}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 text-yellow-500 fill-current" />
                          <span className="text-sm font-medium">4.8</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {activeSidebarTab === "Reports" && (
          <div className="space-y-6">
            <div className="flex gap-2 mb-4">
              <Button
                variant={driverStats?.period === 'today' ? 'default' : 'outline'}
                onClick={() => fetchDriverStats('today')}
                disabled={loadingStats}
              >
                Today
              </Button>
              <Button
                variant={driverStats?.period === 'week' ? 'default' : 'outline'}
                onClick={() => fetchDriverStats('week')}
                disabled={loadingStats}
              >
                This Week
              </Button>
              <Button
                variant={driverStats?.period === 'month' ? 'default' : 'outline'}
                onClick={() => fetchDriverStats('month')}
                disabled={loadingStats}
              >
                This Month
              </Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="rounded-none shadow-none">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Total Earnings</p>
                      <p className="text-2xl font-bold text-gray-900">
                        ${driverStats?.totalEarnings || '0.00'}
                      </p>
                      <div className="flex items-center gap-1 mt-2">
                        <TrendingUp className="w-4 h-4 text-green-600" />
                        <span className="text-sm text-green-600">
                          {driverStats?.ridesChange || '+0%'}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="rounded-none shadow-none">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Total Rides</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {driverStats?.totalRides || 0}
                      </p>
                      <div className="flex items-center gap-1 mt-2">
                        <Car className="w-4 h-4 text-blue-600" />
                        <span className="text-sm text-gray-500">
                          {driverStats?.period || 'today'}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="rounded-none shadow-none">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Average Rating</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {driverStats?.averageRating || '4.8'}
                      </p>
                      <div className="flex items-center gap-1 mt-2">
                        <Star className="w-4 h-4 text-yellow-500 fill-current" />
                        <span className="text-sm text-gray-500">
                          Based on {driverStats?.totalRatings || 0} rides
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {activeSidebarTab === "Chat" && (
          <div className="space-y-4">
            <Card className="rounded-none shadow-none">
              <CardContent className="p-6">
                <div className="text-center py-8">
                  <MessageCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No active chats</h3>
                  <p className="text-gray-500">Your customer conversations will appear here</p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeSidebarTab === "Payments" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="rounded-none shadow-none">
                <CardHeader>
                  <CardTitle className="text-lg">Fare Payments</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Today's Earnings</span>
                      <span className="font-medium">${driverStats?.totalEarnings || '0.00'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">This Week</span>
                      <span className="font-medium">-</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Pending Payments</span>
                      <span className="font-medium text-orange-600">$0.00</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="rounded-none shadow-none">
                <CardHeader>
                  <CardTitle className="text-lg">Payment Method</CardTitle>
                </CardHeader>
                <CardContent>
                  {bankAccount && !isEditingPayment ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <CreditCard className="w-8 h-8 text-gray-400" />
                        <div>
                          <p className="font-medium">Bank Account</p>
                          <p className="text-sm text-gray-500">
                            {bankAccount.bankName} • ****{(bankAccount.accountNumber || '').slice(-4)}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-3">
                        <Button className="w-full" onClick={() => setIsEditingPayment(true)}>
                          Update Payment Method
                        </Button>
                        <Button 
                          variant="outline" 
                          className="w-full bg-transparent" 
                          onClick={() => { 
                            setPaymentSetupPending(false); 
                            setActiveSidebarTab('Home') 
                          }}
                        >
                          Continue
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={async (e) => {
                      e.preventDefault();
                      try {
                        const payload = { accountHolderName, bankName, accountNumber, iban, swiftCode };
                        const res = await axios.put(
                          `${API_BASE}/api/bank/driver/update`, 
                          payload, 
                          { headers: { 'Content-Type': 'application/json', ...getAuthHeaders() } }
                        );
                        
                        if (res?.data?.bankAccount) {
                          setBankAccount(res.data.bankAccount)
                        }
                        
                        toast({ 
                          title: 'Payment Method Updated', 
                          description: 'Your bank details have been saved' 
                        });
                        
                        setPaymentSetupPending(false);
                        setActiveSidebarTab('Home');
                      } catch (err: any) {
                        console.error('[DriverView] update bank error', err?.response || err);
                        const resp = err?.response?.data;
                        toast({ 
                          title: 'Update Failed', 
                          description: resp?.message || err.message || 'Failed to save bank details', 
                          variant: 'destructive' 
                        });
                      }
                    }}>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Account Holder Name
                          </label>
                          <input 
                            type="text" 
                            value={accountHolderName} 
                            onChange={(e) => setAccountHolderName(e.target.value)} 
                            className="w-full px-3 py-2 border border-gray-300 rounded-md" 
                            required 
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Bank Name
                          </label>
                          <input 
                            type="text" 
                            value={bankName} 
                            onChange={(e) => setBankName(e.target.value)} 
                            className="w-full px-3 py-2 border border-gray-300 rounded-md" 
                            required 
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Account Number
                          </label>
                          <input 
                            type="text" 
                            value={accountNumber} 
                            onChange={(e) => setAccountNumber(e.target.value)} 
                            className="w-full px-3 py-2 border border-gray-300 rounded-md" 
                            required 
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            IBAN
                          </label>
                          <input 
                            type="text" 
                            value={iban} 
                            onChange={(e) => setIban(e.target.value)} 
                            className="w-full px-3 py-2 border border-gray-300 rounded-md" 
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Swift Code
                          </label>
                          <input 
                            type="text" 
                            value={swiftCode} 
                            onChange={(e) => setSwiftCode(e.target.value)} 
                            className="w-full px-3 py-2 border border-gray-300 rounded-md" 
                          />
                        </div>
                        <Button type="submit" className="w-full mt-4 bg-primary hover:bg-primary/90">
                          Save Payment Method
                        </Button>
                      </div>
                    </form>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* {activeSidebarTab === "Notifications" && (
          <div className="space-y-4">
            <Card className="rounded-none shadow-none">
              <CardContent className="p-6">
                <div className="text-center py-8">
                  <Bell className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No new notifications</h3>
                  <p className="text-gray-500">You're all caught up!</p>
                </div>
              </CardContent>
            </Card>
          </div>
        )} */}
        {activeSidebarTab === "Issues" && (
          <div className="space-y-6">
            <DriverIssueForm toast={toast} getAuthHeaders={getAuthHeaders} />
            <IssuesList toast={toast} getAuthHeaders={getAuthHeaders} />
          </div>
        )}

        {activeSidebarTab === "Documents" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">Driver Documents</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {profilePictureRejectedCard}
              {docsToShow && docsToShow.length > 0 ? docsToShow.map((doc) => (
                <Card key={doc.id} className="rounded-none shadow-none">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <FileText className="w-5 h-5 text-gray-500" />
                        <div>
                          <h3 className="font-medium text-gray-900">{doc.name}</h3>
                          <p className="text-sm text-gray-500">{doc.type}</p>
                        </div>
                      </div>
                      <Badge className={getStatusColor(doc.status)}>
                        <div className="flex items-center gap-1">
                          {getStatusIcon(doc.status)}
                          <span className="capitalize">{doc.status}</span>
                        </div>
                      </Badge>
                    </div>
                    <div className="space-y-2 text-sm text-gray-600">
                      <div className="flex justify-between">
                        <span>Uploaded:</span>
                        <span>{doc.uploadDate}</span>
                      </div>
                      {doc.expiryDate && (
                        <div className="flex justify-between">
                          <span>Expires:</span>
                          <span>{doc.expiryDate}</span>
                        </div>
                      )}
                      {doc.status === "rejected" && doc.raw?.rejectionReason && (
                        <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded">
                          <p className="text-sm text-red-800">{doc.raw.rejectionReason}</p>
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2 mt-3">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="text-gray-600 flex-1 bg-transparent" 
                        onClick={() => { 
                          setSelectedDocument(doc); 
                          setShowDocumentModal(true); 
                        }}
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        View
                      </Button>
                      {(doc.status === "rejected" || doc.status === "expired") && (
                        <Button 
                          size="sm" 
                          className="bg-orange-600 hover:bg-orange-700 text-white flex-1" 
                          onClick={() => navigate('/driver-dashboard', { state: { reuploadDocument: doc } })}
                        >
                          <Upload className="w-4 h-4 mr-1" />
                          Reupload
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )) : (
                <div className="col-span-1 md:col-span-2 text-center py-10 text-gray-500">
                  No documents uploaded yet. Use the dashboard to upload documents.
                </div>
              )}
            </div>
          </div>
        )}

        {activeSidebarTab === "Settings" && (
          <SettingsTab 
            toast={toast} 
            driverProfile={driverProfile}
            setDriverProfile={setDriverProfile}
          />
        )}
        </div>
      </div>
    </div>
  )
}

interface SettingsTabProps {
  toast: any
  driverProfile: any
  setDriverProfile: any
}

function getDriverProfilePictureUrl(profile: any): string | null {
  const p = profile?.picture
  if (!p) return null
  if (typeof p === "string") return p
  if (typeof p === "object" && p.url) return String(p.url)
  return null
}

function SettingsTab({ toast, driverProfile, setDriverProfile }: SettingsTabProps) {
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [newEmail, setNewEmail] = useState("")
  const [currentPhoneNumber, setCurrentPhoneNumber] = useState("")
  const [newPhoneNumber, setNewPhoneNumber] = useState("")
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  
  const [showOTPInput, setShowOTPInput] = useState(false)
  const [otpCode, setOtpCode] = useState("")
  const [loading, setLoading] = useState(false)
  const [sendingOTP, setSendingOTP] = useState(false)
  const [verifyingOTP, setVerifyingOTP] = useState(false)
  const [updatingPassword, setUpdatingPassword] = useState(false)
  const [updatingEmail, setUpdatingEmail] = useState(false)

  useEffect(() => {
    if (driverProfile) {
      setFullName(driverProfile.fullName || "")
      setEmail(driverProfile.email || "")
      setNewEmail(driverProfile.email || "")
      setCurrentPhoneNumber(driverProfile.phoneNumber || "")
      setNewPhoneNumber(driverProfile.phoneNumber || "")
    }
  }, [driverProfile])

  const handleSendOTP = async () => {
    if (!newPhoneNumber) {
      toast({
        title: "Error",
        description: "Please enter a phone number",
        variant: "destructive"
      })
      return
    }

    setSendingOTP(true)
    try {
      const token = localStorage.getItem('token')
      await axios.post(`${API_BASE}/api/verify/phone/send`, 
        { phoneNumber: newPhoneNumber, role: 'Driver' },
        { headers: { 'Authorization': `Bearer ${token}` } }
      )
      setShowOTPInput(true)
      toast({
        title: "Success",
        description: "OTP sent to your phone number"
      })
    } catch (err: any) {
      toast({
        title: "Error",
        description: err?.response?.data?.error || "Failed to send OTP",
        variant: "destructive"
      })
    } finally {
      setSendingOTP(false)
    }
  }

  const handleVerifyOTP = async () => {
    if (!otpCode) {
      toast({
        title: "Error",
        description: "Please enter the OTP",
        variant: "destructive"
      })
      return
    }

    setVerifyingOTP(true)
    try {
      const token = localStorage.getItem('token')
      await axios.post(`${API_BASE}/api/verify/phone/verify`,
        { phoneNumber: newPhoneNumber, phoneVerificationOTP: otpCode, role: 'Driver' },
        { headers: { 'Authorization': `Bearer ${token}` } }
      )
      
      await axios.put(`${API_BASE}/api/driver/update-phone`,
        { newPhoneNumber },
        { headers: { 'Authorization': `Bearer ${token}` } }
      )

      setCurrentPhoneNumber(newPhoneNumber)
      setDriverProfile(prev => ({...prev, phoneNumber: newPhoneNumber}))
      setShowOTPInput(false)
      setOtpCode("")
      
      toast({
        title: "Success",
        description: "Phone number updated successfully"
      })
    } catch (err: any) {
      toast({
        title: "Error",
        description: err?.response?.data?.error || "Failed to verify OTP",
        variant: "destructive"
      })
    } finally {
      setVerifyingOTP(false)
    }
  }

  const handleUpdatePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast({
        title: "Error",
        description: "Please fill in all password fields",
        variant: "destructive"
      })
      return
    }

    if (newPassword !== confirmPassword) {
      toast({
        title: "Error",
        description: "New passwords do not match",
        variant: "destructive"
      })
      return
    }

    if (newPassword.length < 6) {
      toast({
        title: "Error",
        description: "Password must be at least 6 characters",
        variant: "destructive"
      })
      return
    }

    setUpdatingPassword(true)
    try {
      const token = localStorage.getItem('token')
      await axios.put(`${API_BASE}/api/driver/update-password`,
        { currentPassword, newPassword },
        { headers: { 'Authorization': `Bearer ${token}` } }
      )

      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
      
      toast({
        title: "Success",
        description: "Password updated successfully"
      })
    } catch (err: any) {
      toast({
        title: "Error",
        description: err?.response?.data?.error || "Failed to update password",
        variant: "destructive"
      })
    } finally {
      setUpdatingPassword(false)
    }
  }

  const profilePhotoUrl = getDriverProfilePictureUrl(driverProfile)

  const handleUpdateEmail = async () => {
    if (!newEmail) {
      toast({
        title: "Error",
        description: "Please enter an email address",
        variant: "destructive"
      })
      return
    }

    if (newEmail === email) {
      toast({
        title: "Error",
        description: "New email is the same as current email",
        variant: "destructive"
      })
      return
    }

    setUpdatingEmail(true)
    try {
      const token = localStorage.getItem('token')
      await axios.put(`${API_BASE}/api/driver/update-email`,
        { newEmail },
        { headers: { 'Authorization': `Bearer ${token}` } }
      )

      setEmail(newEmail)
      setDriverProfile(prev => ({...prev, email: newEmail}))
      
      toast({
        title: "Success",
        description: "Email updated successfully"
      })
    } catch (err: any) {
      toast({
        title: "Error",
        description: err?.response?.data?.error || "Failed to update email",
        variant: "destructive"
      })
    } finally {
      setUpdatingEmail(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Profile Information Section */}
      <Card className="rounded-none shadow-none">
        <CardHeader>
          <CardTitle className="text-lg">Profile Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Profile photo</label>
            <p className="text-xs text-gray-500 mb-3">View only. To change it, contact support or use the driver onboarding flow when allowed.</p>
            <div className="flex justify-center sm:justify-start">
              <Avatar className="h-28 w-28 border border-gray-200">
                {profilePhotoUrl ? (
                  <AvatarImage src={profilePhotoUrl} alt="Profile" className="object-cover" />
                ) : (
                  <AvatarFallback className="bg-muted text-muted-foreground text-lg">No photo</AvatarFallback>
                )}
              </Avatar>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
            <input
              type="text"
              value={fullName}
              disabled
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 bg-gray-50"
            />
          </div>
        </CardContent>
      </Card>

      {/* Email Update Section */}
      <Card className="rounded-none shadow-none">
        <CardHeader>
          <CardTitle className="text-lg">Update Email</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {email && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Current Email</label>
              <input
                type="email"
                value={email}
                disabled
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 bg-gray-50"
              />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {email ? "New Email" : "Email Address"}
            </label>
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <Button 
            onClick={handleUpdateEmail}
            disabled={updatingEmail}
            className="bg-orange-600 hover:bg-orange-700 text-white"
          >
            {updatingEmail ? "Updating..." : "Update Email"}
          </Button>
        </CardContent>
      </Card>

      {/* Password Update Section */}
      <Card className="rounded-none shadow-none">
        <CardHeader>
          <CardTitle className="text-lg">Update Password</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <Button 
            onClick={handleUpdatePassword}
            disabled={updatingPassword}
            className="bg-orange-600 hover:bg-orange-700 text-white"
          >
            {updatingPassword ? "Updating..." : "Update Password"}
          </Button>
        </CardContent>
      </Card>

      {/* Phone Number Update Section */}
      <Card className="rounded-none shadow-none">
        <CardHeader>
          <CardTitle className="text-lg">Update Phone Number</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {currentPhoneNumber && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Current Phone Number</label>
              <input
                type="tel"
                value={currentPhoneNumber}
                disabled
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 bg-gray-50"
              />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {currentPhoneNumber ? "New Phone Number" : "Phone Number"}
            </label>
            <div className="flex gap-2">
              <input
                type="tel"
                value={newPhoneNumber}
                onChange={(e) => !showOTPInput && setNewPhoneNumber(e.target.value)}
                disabled={showOTPInput}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
              {!showOTPInput && (
                <Button 
                  onClick={handleSendOTP}
                  disabled={sendingOTP}
                  className="bg-[#f97015] text-white hover:bg-orange-600"
                >
                  {sendingOTP ? "Sending..." : "Verify"}
                </Button>
              )}
            </div>
          </div>

          {showOTPInput && (
            <div className="space-y-3 rounded-md border border-orange-200 bg-orange-50/80 p-3">
              <p className="text-sm text-gray-700">Enter the OTP sent to your phone</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Enter OTP"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  maxLength={6}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <Button 
                  onClick={handleVerifyOTP}
                  disabled={verifyingOTP}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  {verifyingOTP ? "Verifying..." : "Verify OTP"}
                </Button>
              </div>
              <Button 
                onClick={() => setShowOTPInput(false)}
                variant="outline"
                className="w-full"
              >
                Cancel
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}