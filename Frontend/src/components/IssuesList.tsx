import { useState, useEffect } from "react";
import axios from "axios";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertTriangle,
  MessageSquare,
  Shield,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  RefreshCw,
} from "lucide-react";
import { SkyMoveLogoLoader } from "@/components/SkyMoveLogoLoader";

const API_BASE = "http://localhost:5000";

interface IssuesListProps {
  toast: any;
  getAuthHeaders: () => any;
}

export const IssuesList = ({ toast, getAuthHeaders }: IssuesListProps) => {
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
        return <MessageSquare className="w-5 h-5 text-blue-600" />;
      case "safety":
        return <Shield className="w-5 h-5 text-red-600" />;
      case "vehicle":
        return <AlertTriangle className="w-5 h-5 text-orange-600" />;
      default:
        return <MessageSquare className="w-5 h-5" />;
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
            <MessageSquare className="w-12 h-12 text-gray-400 mx-auto mb-4" />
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