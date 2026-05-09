"use client"

import { useState, useEffect, useCallback } from "react"
import axios from "axios"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import {
  ArrowLeft,
  FileText,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ZoomIn,
  X,
  User,
} from "lucide-react"
import { SkyMoveLogoLoader } from "@/components/SkyMoveLogoLoader"
import { adminDetailHeaderWrapper, adminDetailPageBody } from "./lib/admin-shell"

interface Document {
  _id: string
  type: string
  url: string
  expiryDate: string
  isApproved: boolean
  rejectionReason?: string
}

type DriverPicture =
  | string
  | {
      url?: string
      public_id?: string
      isApproved?: boolean
      rejectionReason?: string | null
    }
  | null
  | undefined

interface DriverDetail {
  _id: string
  fullName: string
  phoneNumber: string
  documents: Document[]
  complianceStatus: string
  picture?: DriverPicture
}

const PROFILE_PICTURE_ROW_ID = "profile-picture"

function normalizeDriverPictureUrlClient(picture: DriverPicture): string | null {
  if (picture == null) return null
  if (typeof picture === "string") return picture
  if (typeof picture === "object" && picture.url) return String(picture.url)
  return null
}

interface DriverDocumentsDetailProps {
  driverId: string
  onBack: () => void
}

function isPdfUrl(url: string) {
  return /\.pdf(\?|#|$)/i.test(url)
}

interface LightboxState {
  url: string
  title: string
  isPdf: boolean
}

export default function DriverDocumentsDetail({ driverId, onBack }: DriverDocumentsDetailProps) {
  const { toast } = useToast()
  const [driver, setDriver] = useState<DriverDetail | null>(null)
  const [loading, setLoading] = useState(false)
  const [processingDocId, setProcessingDocId] = useState<string | null>(null)
  const [rejectionReason, setRejectionReason] = useState<string>("")
  const [showRejectModal, setShowRejectModal] = useState<string | null>(null)
  const [lightbox, setLightbox] = useState<LightboxState | null>(null)

  const baseURL = (import.meta as any).env?.VITE_API_BASE || "http://localhost:5000"

  useEffect(() => {
    fetchDriverDocuments()
  }, [driverId])

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  const closeLightbox = useCallback(() => setLightbox(null), [])

  useEffect(() => {
    if (!lightbox) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [lightbox, closeLightbox])

  const fetchDriverDocuments = async () => {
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

      const response = await axios.get(`${baseURL}/api/admin/${driverId}/documents`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.data.success) {
        setDriver(response.data.data)
      } else {
        toast({
          title: "Error",
          description: response.data.message || "Failed to fetch driver documents",
          variant: "destructive",
        })
      }
    } catch (error: any) {
      console.error("Error fetching driver documents:", error)
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to fetch driver documents",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleApproveDocument = async (docId: string) => {
    try {
      setProcessingDocId(docId)
      const token = localStorage.getItem("token")
      if (!token) {
        toast({
          title: "Error",
          description: "Authentication token not found",
          variant: "destructive",
        })
        return
      }

      const response = await axios.put(
        `${baseURL}/api/admin/${driverId}/document/${docId}`,
        { isApproved: true, rejectionReason: null },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      if (response.data.success) {
        toast({
          title: "Success",
          description: "Document approved successfully",
        })
        fetchDriverDocuments()
      } else {
        toast({
          title: "Error",
          description: response.data.message || "Failed to approve document",
          variant: "destructive",
        })
      }
    } catch (error: any) {
      console.error("Error approving document:", error)
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to approve document",
        variant: "destructive",
      })
    } finally {
      setProcessingDocId(null)
    }
  }

  const handleRejectDocument = async (docId: string) => {
    if (!rejectionReason.trim()) {
      toast({
        title: "Error",
        description: "Please enter a rejection reason",
        variant: "destructive",
      })
      return
    }

    try {
      setProcessingDocId(docId)
      const token = localStorage.getItem("token")
      if (!token) {
        toast({
          title: "Error",
          description: "Authentication token not found",
          variant: "destructive",
        })
        return
      }

      const response = await axios.put(
        `${baseURL}/api/admin/${driverId}/document/${docId}`,
        { isApproved: false, rejectionReason },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      if (response.data.success) {
        toast({
          title: "Success",
          description: "Document rejected successfully",
        })
        setRejectionReason("")
        setShowRejectModal(null)
        fetchDriverDocuments()
      } else {
        toast({
          title: "Error",
          description: response.data.message || "Failed to reject document",
          variant: "destructive",
        })
      }
    } catch (error: any) {
      console.error("Error rejecting document:", error)
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to reject document",
        variant: "destructive",
      })
    } finally {
      setProcessingDocId(null)
    }
  }

  const handleApproveProfilePicture = async () => {
    try {
      setProcessingDocId(PROFILE_PICTURE_ROW_ID)
      const token = localStorage.getItem("token")
      if (!token) {
        toast({
          title: "Error",
          description: "Authentication token not found",
          variant: "destructive",
        })
        return
      }

      const response = await axios.put(
        `${baseURL}/api/admin/${driverId}/profile-picture/review`,
        { isApproved: true, rejectionReason: null },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      )

      if (response.data.success) {
        toast({
          title: "Success",
          description: "Profile picture approved",
        })
        fetchDriverDocuments()
      } else {
        toast({
          title: "Error",
          description: response.data.message || "Failed to approve profile picture",
          variant: "destructive",
        })
      }
    } catch (error: any) {
      console.error("Error approving profile picture:", error)
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to approve profile picture",
        variant: "destructive",
      })
    } finally {
      setProcessingDocId(null)
    }
  }

  const handleRejectProfilePicture = async () => {
    if (!rejectionReason.trim()) {
      toast({
        title: "Error",
        description: "Please enter a rejection reason",
        variant: "destructive",
      })
      return
    }

    try {
      setProcessingDocId(PROFILE_PICTURE_ROW_ID)
      const token = localStorage.getItem("token")
      if (!token) {
        toast({
          title: "Error",
          description: "Authentication token not found",
          variant: "destructive",
        })
        return
      }

      const response = await axios.put(
        `${baseURL}/api/admin/${driverId}/profile-picture/review`,
        { isApproved: false, rejectionReason },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      )

      if (response.data.success) {
        toast({
          title: "Success",
          description: "Profile picture rejected",
        })
        setRejectionReason("")
        setShowRejectModal(null)
        fetchDriverDocuments()
      } else {
        toast({
          title: "Error",
          description: response.data.message || "Failed to reject profile picture",
          variant: "destructive",
        })
      }
    } catch (error: any) {
      console.error("Error rejecting profile picture:", error)
      toast({
        title: "Error",
        description: error.response?.data?.message || "Failed to reject profile picture",
        variant: "destructive",
      })
    } finally {
      setProcessingDocId(null)
    }
  }

  const complianceLabel =
    driver?.complianceStatus &&
    driver.complianceStatus.charAt(0).toUpperCase() + driver.complianceStatus.slice(1)

  const profilePicUrl = driver ? normalizeDriverPictureUrlClient(driver.picture) : null
  const picMeta =
    driver && typeof driver.picture === "object" && driver.picture !== null ? driver.picture : null
  const profileRejectionReason = picMeta?.rejectionReason?.trim()
  const profileEffectivelyApproved =
    !!profilePicUrl &&
    !profileRejectionReason &&
    (typeof driver?.picture === "string" ||
      picMeta === null ||
      picMeta.isApproved !== false)

  if (loading && !driver) {
    return (
      <div
        className="fixed inset-0 z-[60] flex flex-col bg-slate-50"
        role="dialog"
        aria-modal="true"
        aria-labelledby="driver-docs-loading"
      >
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="text-center" id="driver-docs-loading">
            <SkyMoveLogoLoader variant="compact" showWordmark={false} message="Loading driver documents…" />
          </div>
        </div>
      </div>
    )
  }

  if (!driver) {
    return (
      <div
        className="fixed inset-0 z-[60] flex flex-col bg-slate-50"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
          <p className="text-slate-600">Driver not found</p>
          <Button variant="outline" onClick={onBack} className="rounded-none">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </div>
      </div>
    )
  }

  return (
    <>
      <div
        className="fixed inset-0 z-[60] flex flex-col bg-slate-50 text-slate-900"
        role="dialog"
        aria-modal="true"
        aria-labelledby="driver-docs-title"
      >
        <div className={`${adminDetailHeaderWrapper} shrink-0 border-slate-200`}>
          <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-4 md:flex-row md:items-center md:justify-between md:px-8">
            <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
              <Button
                variant="ghost"
                size="sm"
                onClick={onBack}
                className="w-fit shrink-0 rounded-none text-[#f97015] hover:bg-orange-50 hover:text-orange-800"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to applications
              </Button>
              <div className="hidden h-8 w-px bg-slate-200 sm:block" aria-hidden />
              <div className="min-w-0">
                <h1 id="driver-docs-title" className="truncate text-xl font-semibold tracking-tight md:text-2xl">
                  {driver.fullName}
                </h1>
                <p className="mt-0.5 text-sm text-slate-500">{driver.phoneNumber}</p>
              </div>
            </div>
            <Badge
              className={`w-fit shrink-0 rounded-none px-3 py-1 text-xs font-medium ${
                driver.complianceStatus === "approved"
                  ? "border border-green-200 bg-green-50 text-green-800"
                  : driver.complianceStatus === "rejected"
                    ? "border border-red-200 bg-red-50 text-red-800"
                    : "border border-amber-200 bg-amber-50 text-amber-900"
              }`}
            >
              {complianceLabel}
            </Badge>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain">
          <div className={`${adminDetailPageBody} max-w-5xl pb-10`}>
            <div className="mb-8 border-b border-slate-200/80 pb-6">
              <h2 className="text-lg font-semibold text-slate-900">Submitted documents</h2>
              <p className="mt-1 max-w-2xl text-sm text-slate-500">
                Tap a preview to open the full file. Approve or reject each item after review.
              </p>
            </div>

            <ul className="flex flex-col gap-5">
              <li className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm">
                <div className="grid gap-0 md:grid-cols-[minmax(0,13rem)_1fr] md:gap-0">
                  <div className="border-b border-slate-100 bg-slate-50/80 p-4 md:border-b-0 md:border-r">
                    {profilePicUrl ? (
                      <button
                        type="button"
                        onClick={() =>
                          setLightbox({
                            url: profilePicUrl,
                            title: "Profile picture",
                            isPdf: false,
                          })
                        }
                        className="group relative flex w-full flex-col gap-2 rounded-lg border border-slate-200/80 bg-white p-2 text-left shadow-sm transition hover:border-[#f97015]/50 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f97015]"
                        aria-label="View full profile picture"
                      >
                        <div className="relative flex h-32 w-full items-center justify-center overflow-hidden rounded-md bg-slate-100">
                          <img
                            src={profilePicUrl}
                            alt=""
                            className="max-h-32 max-w-full object-contain"
                            onError={(e) => {
                              e.currentTarget.src = "/placeholder.svg"
                            }}
                          />
                          <span className="absolute bottom-1.5 right-1.5 flex items-center gap-1 rounded bg-black/65 px-2 py-0.5 text-[10px] font-medium text-white opacity-0 transition group-hover:opacity-100">
                            <ZoomIn className="h-3 w-3" />
                            Full view
                          </span>
                        </div>
                        <span className="px-1 text-center text-xs text-slate-500 group-hover:text-[#f97015]">
                          Click to open full image
                        </span>
                      </button>
                    ) : (
                      <div className="flex h-32 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-200 bg-white px-3 text-center text-sm text-slate-500">
                        <User className="h-8 w-8 text-slate-400" />
                        <span>No profile picture uploaded</span>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-4 p-5 md:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="mt-0.5 rounded-md bg-orange-50 p-2 text-[#f97015]">
                          <User className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-semibold text-slate-900">Profile picture</h3>
                          <p className="mt-1 text-sm text-slate-500">
                            Driver photo shown to customers. Approve or reject like other compliance items.
                          </p>
                        </div>
                      </div>
                      {!profilePicUrl ? (
                        <Badge className="shrink-0 rounded-none border border-slate-200 bg-slate-50 text-slate-700">
                          Missing
                        </Badge>
                      ) : profileEffectivelyApproved ? (
                        <Badge className="shrink-0 rounded-none border border-green-200 bg-green-50 text-green-800">
                          <CheckCircle className="mr-1 h-3 w-3" />
                          Approved
                        </Badge>
                      ) : profileRejectionReason ? (
                        <Badge className="shrink-0 rounded-none border border-red-200 bg-red-50 text-red-800">
                          <XCircle className="mr-1 h-3 w-3" />
                          Rejected
                        </Badge>
                      ) : (
                        <Badge className="shrink-0 rounded-none border border-amber-200 bg-amber-50 text-amber-900">
                          <AlertTriangle className="mr-1 h-3 w-3" />
                          Pending
                        </Badge>
                      )}
                    </div>
                    {profileRejectionReason && (
                      <div className="rounded-lg border border-red-100 bg-red-50/80 px-4 py-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-red-800">
                          Rejection reason
                        </p>
                        <p className="mt-1 text-sm text-red-900">{profileRejectionReason}</p>
                      </div>
                    )}
                    {profilePicUrl && !profileEffectivelyApproved && (
                      <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                        <Button
                          className="min-w-[8rem] flex-1 rounded-none bg-green-600 text-white hover:bg-green-700 sm:flex-none"
                          onClick={() => handleApproveProfilePicture()}
                          disabled={processingDocId !== null}
                        >
                          <CheckCircle className="mr-2 h-4 w-4" />
                          {processingDocId === PROFILE_PICTURE_ROW_ID ? "Processing…" : "Approve"}
                        </Button>
                        <Button
                          className="min-w-[8rem] flex-1 rounded-none bg-red-600 text-white hover:bg-red-700 sm:flex-none"
                          onClick={() => setShowRejectModal(PROFILE_PICTURE_ROW_ID)}
                          disabled={processingDocId !== null}
                        >
                          <XCircle className="mr-2 h-4 w-4" />
                          Reject
                        </Button>
                      </div>
                    )}
                    {showRejectModal === PROFILE_PICTURE_ROW_ID && (
                      <div className="space-y-3 rounded-lg border border-red-100 bg-red-50/50 p-4">
                        <label className="block text-sm font-medium text-slate-900">Rejection reason</label>
                        <textarea
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          placeholder="Explain why this profile photo is rejected…"
                          className="w-full rounded-md border border-slate-200 bg-white p-3 text-sm text-slate-900 shadow-sm focus:border-[#f97015] focus:outline-none focus:ring-2 focus:ring-[#f97015]/25"
                          rows={3}
                        />
                        <div className="flex flex-wrap gap-2">
                          <Button
                            className="rounded-none bg-red-600 text-white hover:bg-red-700"
                            onClick={() => handleRejectProfilePicture()}
                            disabled={
                              processingDocId !== null || !rejectionReason.trim()
                            }
                          >
                            {processingDocId === PROFILE_PICTURE_ROW_ID
                              ? "Processing…"
                              : "Confirm rejection"}
                          </Button>
                          <Button
                            variant="outline"
                            className="rounded-none border-slate-300"
                            onClick={() => {
                              setShowRejectModal(null)
                              setRejectionReason("")
                            }}
                            disabled={processingDocId !== null}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </li>

              {driver.documents && driver.documents.length > 0 ? (
                driver.documents.map((doc) => {
                  const label = doc.type.charAt(0).toUpperCase() + doc.type.slice(1)
                  const pdf = isPdfUrl(doc.url)
                  return (
                    <li
                      key={doc._id}
                      className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm"
                    >
                      <div className="grid gap-0 md:grid-cols-[minmax(0,13rem)_1fr] md:gap-0">
                        {/* Thumbnail — fixed size, no inner scroll */}
                        <div className="border-b border-slate-100 bg-slate-50/80 p-4 md:border-b-0 md:border-r">
                          <button
                            type="button"
                            onClick={() =>
                              setLightbox({
                                url: doc.url,
                                title: label,
                                isPdf: pdf,
                              })
                            }
                            className="group relative flex w-full flex-col gap-2 rounded-lg border border-slate-200/80 bg-white p-2 text-left shadow-sm transition hover:border-[#f97015]/50 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f97015]"
                            aria-label={`View full ${label}`}
                          >
                            <div className="relative flex h-32 w-full items-center justify-center overflow-hidden rounded-md bg-slate-100">
                              {pdf ? (
                                <div className="flex flex-col items-center gap-2 text-slate-500">
                                  <FileText className="h-10 w-10 text-[#f97015]/80" />
                                  <span className="text-xs font-medium text-slate-600">PDF</span>
                                </div>
                              ) : (
                                <img
                                  src={doc.url}
                                  alt=""
                                  className="max-h-32 max-w-full object-contain"
                                  onError={(e) => {
                                    e.currentTarget.src = "/placeholder.svg"
                                  }}
                                />
                              )}
                              <span className="absolute bottom-1.5 right-1.5 flex items-center gap-1 rounded bg-black/65 px-2 py-0.5 text-[10px] font-medium text-white opacity-0 transition group-hover:opacity-100">
                                <ZoomIn className="h-3 w-3" />
                                Full view
                              </span>
                            </div>
                            <span className="px-1 text-center text-xs text-slate-500 group-hover:text-[#f97015]">
                              Click to open full document
                            </span>
                          </button>
                        </div>

                        <div className="flex flex-col gap-4 p-5 md:p-6">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex min-w-0 items-start gap-3">
                              <div className="mt-0.5 rounded-md bg-orange-50 p-2 text-[#f97015]">
                                <FileText className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <h3 className="text-base font-semibold text-slate-900">{label}</h3>
                                <p className="mt-1 text-sm text-slate-500">
                                  Expires{" "}
                                  <span className="font-medium text-slate-700">
                                    {new Date(doc.expiryDate).toLocaleDateString()}
                                  </span>
                                </p>
                              </div>
                            </div>
                            {doc.isApproved ? (
                              <Badge className="shrink-0 rounded-none border border-green-200 bg-green-50 text-green-800">
                                <CheckCircle className="mr-1 h-3 w-3" />
                                Approved
                              </Badge>
                            ) : doc.rejectionReason ? (
                              <Badge className="shrink-0 rounded-none border border-red-200 bg-red-50 text-red-800">
                                <XCircle className="mr-1 h-3 w-3" />
                                Rejected
                              </Badge>
                            ) : (
                              <Badge className="shrink-0 rounded-none border border-amber-200 bg-amber-50 text-amber-900">
                                <AlertTriangle className="mr-1 h-3 w-3" />
                                Pending
                              </Badge>
                            )}
                          </div>

                          {doc.rejectionReason && (
                            <div className="rounded-lg border border-red-100 bg-red-50/80 px-4 py-3">
                              <p className="text-xs font-semibold uppercase tracking-wide text-red-800">
                                Rejection reason
                              </p>
                              <p className="mt-1 text-sm text-red-900">{doc.rejectionReason}</p>
                            </div>
                          )}

                          {!doc.isApproved && (
                            <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                              <Button
                                className="min-w-[8rem] flex-1 rounded-none bg-green-600 text-white hover:bg-green-700 sm:flex-none"
                                onClick={() => handleApproveDocument(doc._id)}
                                disabled={processingDocId !== null}
                              >
                                <CheckCircle className="mr-2 h-4 w-4" />
                                {processingDocId === doc._id ? "Processing…" : "Approve"}
                              </Button>
                              <Button
                                className="min-w-[8rem] flex-1 rounded-none bg-red-600 text-white hover:bg-red-700 sm:flex-none"
                                onClick={() => setShowRejectModal(doc._id)}
                                disabled={processingDocId !== null}
                              >
                                <XCircle className="mr-2 h-4 w-4" />
                                Reject
                              </Button>
                            </div>
                          )}

                          {showRejectModal === doc._id && (
                            <div className="space-y-3 rounded-lg border border-red-100 bg-red-50/50 p-4">
                              <label className="block text-sm font-medium text-slate-900">
                                Rejection reason
                              </label>
                              <textarea
                                value={rejectionReason}
                                onChange={(e) => setRejectionReason(e.target.value)}
                                placeholder="Explain why this document is rejected…"
                                className="w-full rounded-md border border-slate-200 bg-white p-3 text-sm text-slate-900 shadow-sm focus:border-[#f97015] focus:outline-none focus:ring-2 focus:ring-[#f97015]/25"
                                rows={3}
                              />
                              <div className="flex flex-wrap gap-2">
                                <Button
                                  className="rounded-none bg-red-600 text-white hover:bg-red-700"
                                  onClick={() => handleRejectDocument(doc._id)}
                                  disabled={processingDocId !== null || !rejectionReason.trim()}
                                >
                                  {processingDocId === doc._id ? "Processing…" : "Confirm rejection"}
                                </Button>
                                <Button
                                  variant="outline"
                                  className="rounded-none border-slate-300"
                                  onClick={() => {
                                    setShowRejectModal(null)
                                    setRejectionReason("")
                                  }}
                                  disabled={processingDocId !== null}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </li>
                  )
                })
              ) : (
                <li className="rounded-xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center text-slate-500">
                  No documents found for this driver.
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>

      {/* Full document viewer — scales to fit viewport; no awkward in-card scroll */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[100] flex flex-col bg-black/93"
          role="dialog"
          aria-modal="true"
          aria-label={`Full view: ${lightbox.title}`}
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4 py-3 text-white">
            <p className="min-w-0 truncate text-sm font-medium">{lightbox.title}</p>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={closeLightbox}
              className="shrink-0 rounded-full text-white hover:bg-white/10 hover:text-white"
              aria-label="Close full view"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
          <button
            type="button"
            className="relative flex min-h-0 flex-1 cursor-default items-center justify-center p-3 md:p-6"
            onClick={closeLightbox}
            aria-label="Close"
          >
            <span className="sr-only">Close viewer</span>
            {lightbox.isPdf ? (
              <iframe
                title={lightbox.title}
                src={lightbox.url}
                className="relative z-10 h-[min(100%,calc(100dvh-7rem))] w-full max-w-5xl cursor-auto rounded-sm bg-white shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <img
                src={lightbox.url}
                alt={lightbox.title}
                className="relative z-10 max-h-[calc(100dvh-5.5rem)] max-w-full object-contain shadow-2xl"
                onClick={(e) => e.stopPropagation()}
                onError={(e) => {
                  e.currentTarget.src = "/placeholder.svg"
                }}
              />
            )}
          </button>
          <p className="shrink-0 px-4 py-2 text-center text-[11px] text-white/55">
            Click outside the document or press Esc to close
          </p>
        </div>
      )}
    </>
  )
}

