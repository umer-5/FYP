import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertTriangle,
  MessageSquare,
  Shield,
  ArrowLeft,
} from "lucide-react";
import { SkyMoveLogoMark } from "@/components/SkyMoveLogoLoader";
import {
  appCardSurface,
  appHeaderBar,
  appHeaderBarInner,
  appPageBackground,
  appPageBody,
} from "@/lib/app-shell";

const API_BASE = "http://localhost:5000";

export default function Support() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [rides, setRides] = useState([]);
  const [loadingRides, setLoadingRides] = useState(false);

  const [formData, setFormData] = useState({
    issueType: "",
    serviceType: "",
    rideId: "",
    subject: "",
    incidentType: "",
    description: "",
  });

  useEffect(() => {
    fetchRides();
  }, []);

  const fetchRides = async () => {
    try {
      setLoadingRides(true);
      const token = localStorage.getItem("token");
      const res = await axios.get(`${API_BASE}/api/rides/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setRides(res.data.data || []);
    } catch (err) {
      console.error("Error fetching rides:", err);
      toast({
        title: "Error",
        description: "Failed to load your rides",
        variant: "destructive",
      });
    } finally {
      setLoadingRides(false);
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
      const token = localStorage.getItem("token");

      // Map serviceType to serviceTypeRef
    //   const serviceTypeRefMap = {
    //     "rent-a-car": "RentACarBooking",
    //     trip: "RecreationalTrip",
    //     "city-to-city": "CityToCityBooking",
    //     "airport-transfer": "AirportTransferBooking",
    //   };

    const serviceTypeRefMap: Record<string, string> = {
    "rent-a-car": "RentACarBooking",
    "trip": "RecreationalTrip",
    "city-to-city": "CityToCityBooking",
    "airport-transfer": "Booking",
    };

      const payload = {
        issueType: formData.issueType,
        serviceType: serviceTypeRefMap[formData.serviceType],
        rideId: formData.serviceType !== "vehicle" ? formData.rideId : undefined,
        serviceTypeRef: formData.serviceType !== "vehicle" 
          ? serviceTypeRefMap[formData.serviceType] 
          : undefined,
        subject: formData.subject,
        incidentType: formData.incidentType || null,
        description: formData.description,
      };

      await axios.post(`${API_BASE}/api/issue`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      toast({
        title: "Success",
        description: "Your issue has been submitted. We'll get back to you soon.",
      });

      // Reset form
      setFormData({
        issueType: "",
        serviceType: "",
        rideId: "",
        subject: "",
        incidentType: "",
        description: "",
      });

      // Navigate to issues list
      setTimeout(() => navigate("/my-issues"), 1500);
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

  const getIssueTypeIcon = (type: string) => {
    switch (type) {
      case "support":
        return <MessageSquare className="w-5 h-5" />;
      case "safety":
        return <Shield className="w-5 h-5" />;
      case "vehicle":
        return <AlertTriangle className="w-5 h-5" />;
      default:
        return <MessageSquare className="w-5 h-5" />;
    }
  };

  return (
    <div className={appPageBackground}>
      {/* Header */}
      <header className={appHeaderBar}>
        <div className={appHeaderBarInner}>
          <div className="flex flex-wrap items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(-1)}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Button>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-gray-900">Support & Help</h1>
              <p className="text-sm text-gray-500">
                Report an issue or get help
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className={`${appPageBody} max-w-2xl`}>
        <Card className={appCardSurface}>
          <CardHeader>
            <CardTitle>Report an Issue</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Issue Type */}
              <div className="space-y-2">
                <Label htmlFor="issueType">
                  Issue Type <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={formData.issueType}
                  onValueChange={(value) =>
                    setFormData({ ...formData, issueType: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select issue type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="support">
                      <div className="flex items-center gap-2">
                        {getIssueTypeIcon("support")}
                        <span>General Support</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="safety">
                      <div className="flex items-center gap-2">
                        {getIssueTypeIcon("safety")}
                        <span>Safety Concern</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Service Type */}
              <div className="space-y-2">
                <Label htmlFor="serviceType">
                  Service Type <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={formData.serviceType}
                  onValueChange={(value) =>
                    setFormData({ ...formData, serviceType: value, rideId: "" })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select service type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="airport-transfer">Airport Transfer</SelectItem>
                    <SelectItem value="rent-a-car">Rent a Car</SelectItem>
                    <SelectItem value="city-to-city">City to City</SelectItem>
                    <SelectItem value="trip">Recreational Trip</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Ride Selection */}
              {formData.serviceType && formData.serviceType !== "vehicle" && (
                <div className="space-y-2">
                  <Label htmlFor="rideId">
                    Select Ride <span className="text-red-500">*</span>
                  </Label>
                  {loadingRides ? (
                    <div className="flex items-center justify-center py-4">
                      <SkyMoveLogoMark variant="minimal" />
                    </div>
                  ) : (
                    <Select
                      value={formData.rideId}
                      onValueChange={(value) =>
                        setFormData({ ...formData, rideId: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a ride" />
                      </SelectTrigger>
                      <SelectContent>
                        {rides
                          .filter((ride: any) => ride.type === formData.serviceType)
                          .map((ride: any) => (
                            <SelectItem key={ride._id} value={ride._id}>
                              <div className="flex flex-col">
                                <span className="font-medium">
                                  {ride.pickupLocation || ride.originCity} →{" "}
                                  {ride.dropoffLocation || ride.destinationCity}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {new Date(ride.createdAt).toLocaleDateString()} •{" "}
                                  {ride.status}
                                </span>
                              </div>
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              )}

              {/* Incident Type (for safety issues) */}
              {formData.issueType === "safety" && (
                <div className="space-y-2">
                  <Label htmlFor="incidentType">Incident Type</Label>
                  <Select
                    value={formData.incidentType}
                    onValueChange={(value) =>
                      setFormData({ ...formData, incidentType: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select incident type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="harassment">Harassment</SelectItem>
                      <SelectItem value="theft">Theft</SelectItem>
                      <SelectItem value="accident">Accident</SelectItem>
                      <SelectItem value="unsafe-driving">Unsafe Driving</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Subject */}
              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Input
                  id="subject"
                  placeholder="Brief summary of the issue"
                  value={formData.subject}
                  onChange={(e) =>
                    setFormData({ ...formData, subject: e.target.value })
                  }
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">
                  Description <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  id="description"
                  placeholder="Please provide detailed information about your issue..."
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  rows={6}
                  className="resize-none"
                />
              </div>

              {/* Submit Button */}
              <div className="flex gap-3">
                <Button
                  type="submit"
                  disabled={loading}
                  className="flex-1"
                >
                  {loading ? (
                    <>
                      <SkyMoveLogoMark variant="micro" className="mr-2" />
                      Submitting...
                    </>
                  ) : (
                    "Submit Issue"
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/my-issues")}
                >
                  View My Issues
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}