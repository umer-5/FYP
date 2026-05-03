"use client"

import { useState } from "react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import axios from 'axios';
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Upload, FileText, CreditCard, User, Camera, CheckCircle } from "lucide-react"
import { useNavigate, useLocation } from "react-router-dom"
import { appCardSurface, appPageBackground } from "@/lib/app-shell"

const DriverDashboard = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const reuploadDocument = location.state?.reuploadDocument || null
  const [profilePic, setProfilePic] = useState(null)
  const [cnicPic, setCnicPic] = useState(null)
  const [licensePic, setLicensePic] = useState(null)
  // const [applicationDoc, setApplicationDoc] = useState(null)
  const [insurancePic, setInsurancePic] = useState(null)
  const [cnicExpiry, setCnicExpiry] = useState("")
  const [licenseExpiry, setLicenseExpiry] = useState("")
  const [documentExpiry, setDocumentExpiry] = useState("")
  const [insuranceExpiry, setInsuranceExpiry] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [cnicNumber, setCnicNumber] = useState("")
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [dragStates, setDragStates] = useState({
    profile: false,
    cnic: false,
    license: false,
    document: false,
    insurance: false,
  })

  const formatCNIC = (value) => {
    const cleaned = value.replace(/\D/g, "")
    const match = cleaned.match(/^(\d{0,5})(\d{0,7})(\d{0,1})$/)
    if (match) {
      return [match[1], match[2], match[3]].filter(Boolean).join("-")
    }
    return cleaned
  }

  const handleCNICChange = (e) => {
    const formatted = formatCNIC(e.target.value)
    if (formatted.replace(/-/g, "").length <= 13) {
      setCnicNumber(formatted)
    }
  }

  const handleDragOver = (e, type) => {
    e.preventDefault()
    setDragStates((prev) => ({ ...prev, [type]: true }))
  }

  const handleDragLeave = (e, type) => {
    e.preventDefault()
    setDragStates((prev) => ({ ...prev, [type]: false }))
  }

  const handleDrop = (e, type, setter) => {
    e.preventDefault()
    setDragStates((prev) => ({ ...prev, [type]: false }))
    const files = e.dataTransfer.files
    if (files[0]) {
      setter(files[0])
    }
  }

  const handleFileChange = (e, setter) => {
    if (e.target.files[0]) {
      setter(e.target.files[0])
    }
  }

  // Helper to check whether to show only a specific doc type when reuploading
  const matchesReupload = (candidate: string) => {
    if (!reuploadDocument) return true
    const rawType = (reuploadDocument.raw?.type || "").toString().toLowerCase()
    const name = (reuploadDocument.name || "").toString().toLowerCase()
    const type = (reuploadDocument.type || "").toString().toLowerCase()
    return rawType.includes(candidate) || name.includes(candidate) || type.includes(candidate)
  }

  return (
    <div className={`${appPageBackground} flex items-center justify-center px-4 py-12`}>
      <Card className={`w-full max-w-lg ${appCardSurface}`}>
        <CardHeader>
          <CardTitle className="text-primary text-2xl">Driver Dashboard</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-col items-center gap-4">
            <div
              className={`relative group cursor-pointer transition-all duration-300 ${
                dragStates.profile ? "scale-105" : ""
              }`}
              onDragOver={(e) => handleDragOver(e, "profile")}
              onDragLeave={(e) => handleDragLeave(e, "profile")}
              onDrop={(e) => handleDrop(e, "profile", setProfilePic)}
              onClick={() => document.getElementById("profile-input").click()}
            >
              <Avatar className="h-24 w-24 border-2 border-dashed border-muted-foreground/30 group-hover:border-primary/50 transition-colors">
                {profilePic ? (
                  <AvatarImage src={URL.createObjectURL(profilePic) || "/placeholder.svg"} alt="Profile" />
                ) : (
                  <AvatarFallback className="bg-muted/50 group-hover:bg-muted transition-colors">
                    <User className="h-8 w-8 text-muted-foreground group-hover:text-primary transition-colors" />
                  </AvatarFallback>
                )}
              </Avatar>
              {dragStates.profile && (
                <div className="absolute inset-0 bg-primary/10 rounded-full flex items-center justify-center">
                  <Upload className="h-6 w-6 text-primary" />
                </div>
              )}
              <div className="absolute -bottom-2 -right-2 bg-primary rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="h-3 w-3 text-primary-foreground" />
              </div>
            </div>
            <input
              id="profile-input"
              type="file"
              accept="image/*"
              onChange={(e) => handleFileChange(e, setProfilePic)}
              className="hidden"
            />
            <span className="text-muted-foreground text-sm font-medium">Drop profile picture or click to upload</span>
          </div>

          {matchesReupload('profile') && (
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-primary" />
              CNIC Number
            </label>
            <Input
              type="text"
              placeholder="12345-1234567-1"
              value={cnicNumber}
              onChange={handleCNICChange}
              className="font-mono tracking-wider"
              maxLength={15}
            />
            <span className="text-xs text-muted-foreground">Format: 12345-1234567-1</span>
          </div>
          )}

          {matchesReupload('cnic') && (
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-primary" />
              CNIC Picture
            </label>
            <div
              className={`border-2 border-dashed rounded-lg p-6 text-center transition-all duration-300 cursor-pointer ${
                dragStates.cnic
                  ? "border-primary bg-primary/5 scale-[1.02]"
                  : "border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/30"
              }`}
              onDragOver={(e) => handleDragOver(e, "cnic")}
              onDragLeave={(e) => handleDragLeave(e, "cnic")}
              onDrop={(e) => handleDrop(e, "cnic", setCnicPic)}
              onClick={() => document.getElementById("cnic-input").click()}
            >
              {cnicPic ? (
                <div className="space-y-2">
                  <img
                    src={URL.createObjectURL(cnicPic) || "/placeholder.svg"}
                    alt="CNIC"
                    className="max-h-20 mx-auto rounded"
                  />
                  <p className="text-sm text-primary font-medium">{cnicPic.name}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <CreditCard
                    className={`h-8 w-8 mx-auto transition-colors ${
                      dragStates.cnic ? "text-primary" : "text-muted-foreground"
                    }`}
                  />
                  <div>
                    <p className="text-sm font-medium text-foreground">Drop CNIC image here</p>
                    <p className="text-xs text-muted-foreground">or click to browse</p>
                  </div>
                </div>
              )}
            </div>
            <input
              id="cnic-input"
              type="file"
              accept="image/*"
              onChange={(e) => handleFileChange(e, setCnicPic)}
              className="hidden"
            />
            <div className="mt-2">
              <label className="text-xs text-muted-foreground block mb-1">Expiry date</label>
              <input
                type="date"
                value={cnicExpiry}
                onChange={(e) => setCnicExpiry(e.target.value)}
                className="w-full border rounded p-2 text-sm"
              />
            </div>
          </div>
          )}

          {matchesReupload('license') && (
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              License Picture
            </label>
            <div
              className={`border-2 border-dashed rounded-lg p-6 text-center transition-all duration-300 cursor-pointer ${
                dragStates.license
                  ? "border-primary bg-primary/5 scale-[1.02]"
                  : "border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/30"
              }`}
              onDragOver={(e) => handleDragOver(e, "license")}
              onDragLeave={(e) => handleDragLeave(e, "license")}
              onDrop={(e) => handleDrop(e, "license", setLicensePic)}
              onClick={() => document.getElementById("license-input").click()}
            >
              {licensePic ? (
                <div className="space-y-2">
                  <img
                    src={URL.createObjectURL(licensePic) || "/placeholder.svg"}
                    alt="License"
                    className="max-h-20 mx-auto rounded"
                  />
                  <p className="text-sm text-primary font-medium">{licensePic.name}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <FileText
                    className={`h-8 w-8 mx-auto transition-colors ${
                      dragStates.license ? "text-primary" : "text-muted-foreground"
                    }`}
                  />
                  <div>
                    <p className="text-sm font-medium text-foreground">Drop license image here</p>
                    <p className="text-xs text-muted-foreground">or click to browse</p>
                  </div>
                </div>
              )}
            </div>
            <input
              id="license-input"
              type="file"
              accept="image/*"
              onChange={(e) => handleFileChange(e, setLicensePic)}
              className="hidden"
            />
            <div className="mt-2">
              <label className="text-xs text-muted-foreground block mb-1">Expiry date</label>
              <input
                type="date"
                value={licenseExpiry}
                onChange={(e) => setLicenseExpiry(e.target.value)}
                className="w-full border rounded p-2 text-sm"
              />
            </div>
          </div>
          )}
          
          {matchesReupload('insurance') && (
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              Insurance Picture
            </label>
            <div
              className={`border-2 border-dashed rounded-lg p-6 text-center transition-all duration-300 cursor-pointer ${
                dragStates.license
                  ? "border-primary bg-primary/5 scale-[1.02]"
                  : "border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/30"
              }`}
              onDragOver={(e) => handleDragOver(e, "insurance")}
              onDragLeave={(e) => handleDragLeave(e, "insurance")}
              onDrop={(e) => handleDrop(e, "insurance", setInsurancePic)}
              onClick={() => document.getElementById("insurance-input").click()}
            >
              {insurancePic ? (
                <div className="space-y-2">
                  <img
                    src={URL.createObjectURL(insurancePic) || "/placeholder.svg"}
                    alt="Insurance"
                    className="max-h-20 mx-auto rounded"
                  />
                  <p className="text-sm text-primary font-medium">{insurancePic.name}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <FileText
                    className={`h-8 w-8 mx-auto transition-colors ${
                      dragStates.license ? "text-primary" : "text-muted-foreground"
                    }`}
                  />
                  <div>
                    <p className="text-sm font-medium text-foreground">Drop insurance image here</p>
                    <p className="text-xs text-muted-foreground">or click to browse</p>
                  </div>
                </div>
              )}
            </div>
            <input
              id="insurance-input"
              type="file"
              accept="image/*"
              onChange={(e) => handleFileChange(e, setInsurancePic)}
              className="hidden"
            />
            <div className="mt-2">
              <label className="text-xs text-muted-foreground block mb-1">Expiry date</label>
              <input
                type="date"
                value={insuranceExpiry}
                onChange={(e) => setInsuranceExpiry(e.target.value)}
                className="w-full border rounded p-2 text-sm"
              />
            </div>
          </div>
          )}
{/* 
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground flex items-center gap-2">
              <Upload className="h-4 w-4 text-primary" />
              Application Document
            </label>
            <div
              className={`border-2 border-dashed rounded-lg p-6 text-center transition-all duration-300 cursor-pointer ${
                dragStates.document
                  ? "border-primary bg-primary/5 scale-[1.02]"
                  : "border-muted-foreground/30 hover:border-primary/50 hover:bg-muted/30"
              }`}
              onDragOver={(e) => handleDragOver(e, "document")}
              onDragLeave={(e) => handleDragLeave(e, "document")}
              onDrop={(e) => handleDrop(e, "document", setApplicationDoc)}
              onClick={() => document.getElementById("document-input").click()}
            >
              {applicationDoc ? (
                <div className="space-y-2">
                  <FileText className="h-8 w-8 mx-auto text-primary" />
                  <p className="text-sm text-primary font-medium">{applicationDoc.name}</p>
                  <p className="text-xs text-muted-foreground">{(applicationDoc.size / 1024).toFixed(1)} KB</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <Upload
                    className={`h-8 w-8 mx-auto transition-colors ${
                      dragStates.document ? "text-primary" : "text-muted-foreground"
                    }`}
                  />
                  <div>
                    <p className="text-sm font-medium text-foreground">Drop application document here</p>
                    <p className="text-xs text-muted-foreground">PDF, DOC, or DOCX files</p>
                  </div>
                </div>
              )}
            </div>
            <input
              id="document-input"
              type="file"
              accept="application/pdf,.doc,.docx"
              onChange={(e) => handleFileChange(e, setApplicationDoc)}
              className="hidden"
            />
            <div className="mt-2">
              <label className="text-xs text-muted-foreground block mb-1">Document expiry date (if any)</label>
              <input
                type="date"
                value={documentExpiry}
                onChange={(e) => setDocumentExpiry(e.target.value)}
                className="w-full border rounded p-2 text-sm"
              />
            </div>
          </div> */}

          <Button className="w-full mt-6" variant="hero" onClick={async () => {
            // Submit all files and expiry dates
            setSubmitting(true);
            try {
              // const base = (import.meta as any).env?.VITE_API_BASE || window.location.origin || '';
              const base = "http://localhost:5000";
              const token = localStorage.getItem('token');
              const headers: any = {};
              if (token) headers['Authorization'] = `Bearer ${token}`;

              // Upload profile picture first (optional)
              if (profilePic && typeof profilePic !== 'string') {
                const formPic = new FormData();
                formPic.append('profilePicture', profilePic);
                await axios.post(`${base}/api/compliance/profile-picture`, formPic, { headers: { ...headers, 'Content-Type': 'multipart/form-data' } });
              }

              // If reupload mode, only validate the specific file; otherwise validate all required
              if (reuploadDocument) {
                const rawType = (reuploadDocument.raw?.type || "").toString().toLowerCase()
                if (rawType.includes('id') || rawType.includes('cnic') || (reuploadDocument.name || '').toString().toLowerCase().includes('cnic')) {
                  if (!cnicPic) { alert('Please upload the CNIC document'); setSubmitting(false); return }
                } else if (rawType.includes('license')) {
                  if (!licensePic) { alert('Please upload the license document'); setSubmitting(false); return }
                } else if (rawType.includes('insurance')) {
                  if (!insurancePic) { alert('Please upload the insurance document'); setSubmitting(false); return }
                } else if (rawType.includes('registration') || (reuploadDocument.name || '').toString().toLowerCase().includes('vehicle')) {
                  // Application Document block is commented out, ensure it's handled if re-enabled
                }
              } else {
                // Validate presence of required files
                if (!licensePic || !insurancePic || !cnicPic) {
                  alert('Please upload all required documents: license, insurance, CNIC');
                  setSubmitting(false);
                  return;
                }
              }

              // Build expiryDates object for only present fields
              const expiryDates: any = {}
              if (licensePic) expiryDates.license = licenseExpiry
              if (insurancePic) expiryDates.insurance = insuranceExpiry
              if (cnicPic) expiryDates.id_card = cnicExpiry

              // Validate expiry dates
              for (const key of Object.keys(expiryDates)) {
                if (!expiryDates[key]) {
                  alert('Please enter expiry date for ' + key);
                  setSubmitting(false);
                  return;
                }
                if (new Date(expiryDates[key]) <= new Date()) {
                  alert('Expiry date for ' + key + ' must be in the future');
                  setSubmitting(false);
                  return;
                }
              }

              const form = new FormData();
              if (licensePic) form.append('license', licensePic);
              if (insurancePic) form.append('insurance', insurancePic);
              if (cnicPic) form.append('id_card', cnicPic);
              // form.append('registration', applicationDoc);
              form.append('expiryDates', JSON.stringify(expiryDates));

              const res = await axios.post(`${base}/api/compliance/upload`, form, { headers: { ...headers, 'Content-Type': 'multipart/form-data' } });
              console.log('[DriverDashboard] upload response', res?.data);
              
              // Show success modal instead of alert
              setShowSuccessModal(true);
            } catch (err: any) {
              console.error('[DriverDashboard] submit error', err?.response || err);
              const resp = err?.response?.data;
              alert('Submission failed: ' + (resp?.message || resp?.error || err.message || 'Unknown error'));
            } finally {
              setSubmitting(false);
            }
          }} disabled={submitting}>
            {submitting ? 'Submitting...' : (reuploadDocument ? 'Upload Document' : 'Submit Application')}
          </Button>
        </CardContent>
      </Card>

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md shadow-2xl border-2 border-green-500">
            <CardContent className="p-8">
              <div className="flex flex-col items-center gap-4">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-10 h-10 text-green-600" />
                </div>
                <div className="text-center space-y-2">
                  <h2 className="text-2xl font-bold text-green-600">Success!</h2>
                  <p className="text-gray-600 text-sm">
                    Application submission successful, you will hear from us in few business days
                  </p>
                </div>
                <Button
                  className="w-full mt-6 bg-green-600 hover:bg-green-700"
                  onClick={() => {
                    setShowSuccessModal(false)
                    if (reuploadDocument) navigate('/driver-view', { state: { activeSidebarTab: 'Documents' } })
                    else navigate('/')
                  }}
                >
                  OK
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

export default DriverDashboard
