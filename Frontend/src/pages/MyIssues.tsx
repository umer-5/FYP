import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  AlertTriangle,
  MessageSquare,
  Shield,
  ArrowLeft,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SkyMoveLogoLoader, SkyMoveLogoMark } from "@/components/SkyMoveLogoLoader";
import {
  appCardSurface,
  appHeaderBar,
  appHeaderBarInner,
  appPageBackground,
  appPageBody,
} from "@/lib/app-shell";

const API_BASE = "http://localhost:5000";

interface Issue {
  _id: string;
  issueType: string;
  serviceType: string;
  subject: string;
  description: string;
  incidentType?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  response?: string;
  responseDate?: string;
}

export default function MyIssues() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    fetchIssues();
  }, []);

  const fetchIssues = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const res = await axios.get(`${API_BASE}/api/issue/my`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setIssues(res.data.data || []);
    } catch (err: any) {
      console.error("Error fetching issues:", err);
      toast({ 
        title: "Error",
        description: err.response?.data?.error || "Failed to load issues",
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

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return (
          <Badge variant="secondary" className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            Pending
          </Badge>
        );
      case "in-progress":
        return (
          <Badge variant="default" className="flex items-center gap-1 bg-blue-500">
            <SkyMoveLogoMark variant="micro" className="scale-[0.45]" />
            In Progress
          </Badge>
        );
      case "resolved":
        return (
          <Badge variant="default" className="flex items-center gap-1 bg-green-500">
            <CheckCircle className="w-3 h-3" />
            Resolved
          </Badge>
        );
      case "closed":
        return (
          <Badge variant="outline" className="flex items-center gap-1">
            <XCircle className="w-3 h-3" />
            Closed
          </Badge>
        );
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const getServiceTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      "airport-transfer": "Airport Transfer",
      "rent-a-car": "Rent a Car",
      "city-to-city": "City to City",
      trip: "Recreational Trip",
      vehicle: "Vehicle Issue",
    };
    return labels[type] || type;
  };

  const viewIssueDetails = (issue: Issue) => {
    setSelectedIssue(issue);
    setDialogOpen(true);
  };

  if (loading) {
    return (
      <div className={`${appPageBackground} flex items-center justify-center`}>
        <SkyMoveLogoLoader variant="full" message="Loading your issues…" />
      </div>
    );
  }

  return (
    <div className={appPageBackground}>
      {/* Header */}
      <header className={appHeaderBar}>
        <div className={`${appHeaderBarInner} flex-wrap justify-between gap-y-3`}>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(-1)}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Button>
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-bold tracking-tight text-gray-900">My Issues</h1>
              <p className="text-sm text-gray-500">
                View and track your support requests
              </p>
            </div>
            <Button className="shrink-0 bg-[#f97015] text-white hover:bg-orange-600" onClick={() => navigate("/support")}>
              Report New Issue
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className={`${appPageBody} max-w-4xl`}>
        {issues.length === 0 ? (
          <Card className={appCardSurface}>
            <CardContent className="py-12">
              <div className="text-center">
                <MessageSquare className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No issues yet</h3>
                <p className="text-muted-foreground mb-6">
                  You haven't submitted any support requests
                </p>
                <Button onClick={() => navigate("/support")}>
                  Report an Issue
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {issues.map((issue) => (
              <Card key={issue._id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-4 flex-1">
                      <div className="p-3 bg-muted rounded-lg">
                        {getIssueTypeIcon(issue.issueType)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg mb-1">
                              {issue.subject || "Support Request"}
                            </h3>
                            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                              <span>{getServiceTypeLabel(issue.serviceType)}</span>
                              <span>•</span>
                              <span>
                                {new Date(issue.createdAt).toLocaleDateString("en-US", {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                })}
                              </span>
                              {issue.incidentType && (
                                <>
                                  <span>•</span>
                                  <span className="capitalize">{issue.incidentType}</span>
                                </>
                              )}
                            </div>
                          </div>
                          {getStatusBadge(issue.status)}
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                          {issue.description}
                        </p>
                        {issue.response && (
                          <div className="bg-muted/50 p-3 rounded-lg mb-3">
                            <p className="text-sm font-medium mb-1">Support Response:</p>
                            <p className="text-sm text-muted-foreground line-clamp-2">
                              {issue.response}
                            </p>
                          </div>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => viewIssueDetails(issue)}
                          className="flex items-center gap-2"
                        >
                          <Eye className="w-4 h-4" />
                          View Details
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Issue Details Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedIssue && getIssueTypeIcon(selectedIssue.issueType)}
              Issue Details
            </DialogTitle>
            <DialogDescription>
              Submitted on{" "}
              {selectedIssue &&
                new Date(selectedIssue.createdAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
            </DialogDescription>
          </DialogHeader>

          {selectedIssue && (
            <div className="space-y-6">
              {/* Status */}
              <div>
                <label className="text-sm font-medium text-muted-foreground">
                  Status
                </label>
                <div className="mt-1">{getStatusBadge(selectedIssue.status)}</div>
              </div>

              {/* Service Type */}
              <div>
                <label className="text-sm font-medium text-muted-foreground">
                  Service Type
                </label>
                <p className="mt-1 font-medium">
                  {getServiceTypeLabel(selectedIssue.serviceType)}
                </p>
              </div>

              {/* Issue Type */}
              <div>
                <label className="text-sm font-medium text-muted-foreground">
                  Issue Type
                </label>
                <p className="mt-1 font-medium capitalize">
                  {selectedIssue.issueType}
                </p>
              </div>

              {/* Incident Type */}
              {selectedIssue.incidentType && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    Incident Type
                  </label>
                  <p className="mt-1 font-medium capitalize">
                    {selectedIssue.incidentType}
                  </p>
                </div>
              )}

              {/* Subject */}
              {selectedIssue.subject && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">
                    Subject
                  </label>
                  <p className="mt-1 font-medium">{selectedIssue.subject}</p>
                </div>
              )}

              {/* Description */}
              <div>
                <label className="text-sm font-medium text-muted-foreground">
                  Description
                </label>
                <p className="mt-1 text-sm whitespace-pre-wrap">
                  {selectedIssue.description}
                </p>
              </div>

              {/* Response */}
              {selectedIssue.response && (
                <div className="bg-muted p-4 rounded-lg">
                  <label className="text-sm font-medium text-muted-foreground">
                    Support Response
                  </label>
                  {selectedIssue.responseDate && (
                    <p className="text-xs text-muted-foreground mb-2">
                      Responded on{" "}
                      {new Date(selectedIssue.responseDate).toLocaleDateString(
                        "en-US",
                        {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        }
                      )}
                    </p>
                  )}
                  <p className="mt-2 text-sm whitespace-pre-wrap">
                    {selectedIssue.response}
                  </p>
                </div>
              )}

              {/* Last Updated */}
              <div className="text-xs text-muted-foreground pt-4 border-t">
                Last updated:{" "}
                {new Date(selectedIssue.updatedAt).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}