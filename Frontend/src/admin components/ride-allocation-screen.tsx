"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { useNavigation } from "./navigation-context"
import { ArrowLeft, MapPin, Clock, DollarSign, Car, Star, CheckCircle, Route } from "lucide-react"
import { useState, useEffect } from "react"
import { useMobile } from "../hooks/use-mobile"
import {
  adminDetailHeaderInner,
  adminDetailHeaderWrapper,
  adminDetailPageBody,
  adminPageBackground,
} from "./lib/admin-shell"

export default function RideAllocationScreen() {
  const { goBack, screenData } = useNavigation()
  const isMobile = useMobile()
  const [selectedDriver, setSelectedDriver] = useState("")
  const [availableDrivers, setAvailableDrivers] = useState<any[]>([])
  const [loadingDrivers, setLoadingDrivers] = useState(false)

  const [rideDetails, setRideDetails] = useState({
    customerId: "",
    customerName: "",
    customerPhone: "",
    pickupAddress: "",
    dropoffAddress: "",
    scheduledTime: "",
    estimatedDuration: "",
    estimatedFare: "",
    rideType: "standard",
    priority: "normal",
    specialInstructions: "",
    paymentMethod: "cash",
  })

  // drivers will be loaded from backend

  // recent customers not available via admin API; keep manual entry

  const baseURL = (import.meta as any).env?.VITE_API_BASE || "http://localhost:5000"

  useEffect(() => {
    const loadDrivers = async () => {
      try {
        setLoadingDrivers(true)
        const token = localStorage.getItem('token')
        const headers = token ? { Authorization: `Bearer ${token}` } : {}
        const res = await fetch(`${baseURL}/api/admin/drivers`, { headers })
        const data = await res.json()
        const drivers = data?.drivers || []
        setAvailableDrivers(drivers)
      } catch (err) {
        console.error('Failed to load drivers', err)
      } finally {
        setLoadingDrivers(false)
      }
    }

    loadDrivers()
  }, [])

  const handleInputChange = (field: string, value: string) => {
    setRideDetails((prev) => ({ ...prev, [field]: value }))
  }

  const handleCustomerSelect = (customer: any) => {
    setRideDetails((prev) => ({
      ...prev,
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
    }))
  }

  const calculateEstimatedFare = () => {
    // Mock fare calculation
    const baseFare = 15
    const distanceFare = Math.random() * 20 + 10
    const timeFare = Math.random() * 8 + 3
    const total = baseFare + distanceFare + timeFare
    setRideDetails((prev) => ({ ...prev, estimatedFare: `$${total.toFixed(2)}` }))
  }

  const handleAllocateRide = () => {
    if (!selectedDriver || !rideDetails.pickupAddress || !rideDetails.dropoffAddress) {
      alert("Please fill in all required fields")
      return
    }

    // Handle ride allocation
    console.log("Allocating ride:", {
      driver: selectedDriver,
      rideDetails,
    })

    // Show success message and go back
    alert("Ride allocated successfully!")
    goBack()
  }

  return (
    <div className={adminPageBackground}>
      {/* Header */}
      <div className={adminDetailHeaderWrapper}>
        <div className={`${adminDetailHeaderInner} flex flex-wrap items-center gap-4`}>
          <Button variant="ghost" size="sm" onClick={goBack} className="shrink-0 rounded-none">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-50 to-amber-100 ring-1 ring-orange-100">
              <Route className="h-6 w-6 text-[#f97015]" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-gray-900 md:text-2xl">Allocate Ride</h1>
              <p className="text-sm text-gray-600">Assign a new ride to an available driver</p>
            </div>
          </div>
        </div>
      </div>

      <div className={adminDetailPageBody}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
          {/* Left Column - Ride Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Customer Information */}
            <Card className="rounded-none shadow-none">
              <CardHeader>
                <CardTitle>Customer Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Quick Customer Selection not available via admin API */}
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-3 block">Recent Customers</Label>
                  <div className="p-3 text-sm text-gray-500">No recent customers available in admin API. Use manual entry below.</div>
                </div>

                {/* Manual Customer Entry */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="customerName">Customer Name *</Label>
                    <Input
                      id="customerName"
                      value={rideDetails.customerName}
                      onChange={(e) => handleInputChange("customerName", e.target.value)}
                      placeholder="Enter customer name"
                      className="rounded-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customerPhone">Phone Number *</Label>
                    <Input
                      id="customerPhone"
                      value={rideDetails.customerPhone}
                      onChange={(e) => handleInputChange("customerPhone", e.target.value)}
                      placeholder="Enter phone number"
                      className="rounded-none"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Ride Details */}
            <Card className="rounded-none shadow-none">
              <CardHeader>
                <CardTitle>Ride Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="pickupAddress">Pickup Address *</Label>
                    <Input
                      id="pickupAddress"
                      value={rideDetails.pickupAddress}
                      onChange={(e) => handleInputChange("pickupAddress", e.target.value)}
                      placeholder="Enter pickup location"
                      className="rounded-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dropoffAddress">Dropoff Address *</Label>
                    <Input
                      id="dropoffAddress"
                      value={rideDetails.dropoffAddress}
                      onChange={(e) => handleInputChange("dropoffAddress", e.target.value)}
                      placeholder="Enter destination"
                      className="rounded-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="scheduledTime">Scheduled Time</Label>
                    <Input
                      id="scheduledTime"
                      type="datetime-local"
                      value={rideDetails.scheduledTime}
                      onChange={(e) => handleInputChange("scheduledTime", e.target.value)}
                      className="rounded-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="rideType">Ride Type</Label>
                    <Select
                      value={rideDetails.rideType}
                      onValueChange={(value) => handleInputChange("rideType", value)}
                    >
                      <SelectTrigger className="rounded-none">
                        <SelectValue placeholder="Select ride type" />
                      </SelectTrigger>
                      <SelectContent className="rounded-none">
                        <SelectItem value="standard">Standard</SelectItem>
                        <SelectItem value="premium">Premium</SelectItem>
                        <SelectItem value="economy">Economy</SelectItem>
                        <SelectItem value="xl">XL (Large Vehicle)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="priority">Priority</Label>
                    <Select
                      value={rideDetails.priority}
                      onValueChange={(value) => handleInputChange("priority", value)}
                    >
                      <SelectTrigger className="rounded-none">
                        <SelectValue placeholder="Select priority" />
                      </SelectTrigger>
                      <SelectContent className="rounded-none">
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="paymentMethod">Payment Method</Label>
                    <Select
                      value={rideDetails.paymentMethod}
                      onValueChange={(value) => handleInputChange("paymentMethod", value)}
                    >
                      <SelectTrigger className="rounded-none">
                        <SelectValue placeholder="Select payment method" />
                      </SelectTrigger>
                      <SelectContent className="rounded-none">
                        <SelectItem value="cash">Cash</SelectItem>
                        <SelectItem value="card">Credit Card</SelectItem>
                        <SelectItem value="wallet">Digital Wallet</SelectItem>
                        <SelectItem value="corporate">Corporate Account</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="specialInstructions">Special Instructions</Label>
                  <Textarea
                    id="specialInstructions"
                    value={rideDetails.specialInstructions}
                    onChange={(e) => handleInputChange("specialInstructions", e.target.value)}
                    placeholder="Any special instructions for the driver..."
                    className="rounded-none"
                  />
                </div>

                <div className="flex items-center gap-4">
                  <Button variant="outline" onClick={calculateEstimatedFare} className="rounded-none bg-transparent">
                    Calculate Fare
                  </Button>
                  {rideDetails.estimatedFare && (
                    <div className="flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-green-600" />
                      <span className="font-medium text-green-600">Estimated Fare: {rideDetails.estimatedFare}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Driver Selection */}
          <div className="space-y-6">
            <Card className="rounded-none shadow-none">
              <CardHeader>
                <CardTitle>Available Drivers</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {loadingDrivers ? (
                    <div className="p-4 text-gray-500">Loading drivers...</div>
                  ) : (
                    availableDrivers.map((driver) => (
                      <div
                        key={driver._id}
                        className={`p-4 border rounded cursor-pointer transition-colors ${
                          selectedDriver === (driver._id || driver.id)
                            ? "border-green-500 bg-green-50"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                        onClick={() => setSelectedDriver(driver._id || driver.id)}
                      >
                        <div className="flex items-start gap-3">
                          <Avatar className="w-12 h-12">
                            <AvatarImage src={driver.picture || "/placeholder.svg"} className="rounded-full" />
                            <AvatarFallback className="rounded-full">
                              {(driver.fullName || 'D')
                                .toString()
                                .split(" ")
                                .map((n: string) => n[0])
                                .join("")}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <h4 className="font-medium text-gray-900 truncate">{driver.fullName}</h4>
                              <Badge
                                className={
                                  driver.isApproved
                                    ? "bg-green-100 text-green-800 rounded-none text-xs"
                                    : "bg-gray-100 text-gray-800 rounded-none text-xs"
                                }
                              >
                                {driver.isApproved ? 'Approved' : (driver.complianceStatus || 'Pending')}
                              </Badge>
                            </div>

                            <div className="space-y-1 text-sm text-gray-600">
                              {driver.phoneNumber && <div>Phone: {driver.phoneNumber}</div>}
                              {driver.vehicle && <div>Vehicle: {driver.vehicle.make} {driver.vehicle.model} {driver.vehicle.licensePlate ? `(${driver.vehicle.licensePlate})` : ''}</div>}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Selected Driver Summary */}
            {selectedDriver && (
              <Card className="rounded-none shadow-none">
                <CardHeader>
                  <CardTitle>Selected Driver</CardTitle>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const driver = availableDrivers.find((d) => (d._id || d.id) === selectedDriver)
                    return driver ? (
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <Avatar className="w-10 h-10">
                            <AvatarImage src={driver.picture || "/placeholder.svg"} className="rounded-full" />
                            <AvatarFallback className="rounded-full">
                              {(driver.fullName || 'D')
                                .toString()
                                .split(" ")
                                .map((n: string) => n[0])
                                .join("")}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-gray-900">{driver.fullName}</p>
                            <p className="text-sm text-gray-600">{driver.vehicle ? `${driver.vehicle.make} ${driver.vehicle.model}` : ''}</p>
                          </div>
                        </div>
                        <div className="space-y-2 text-sm">
                          {driver.phoneNumber && (
                            <div className="flex items-center justify-between">
                              <span className="text-gray-600">Phone:</span>
                              <span className="text-gray-900">{driver.phoneNumber}</span>
                            </div>
                          )}
                          {driver.createdAt && (
                            <div className="flex items-center justify-between">
                              <span className="text-gray-600">Joined:</span>
                              <span className="text-gray-900">{new Date(driver.createdAt).toLocaleDateString()}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : null
                  })()}
                </CardContent>
              </Card>
            )}

            {/* Action Buttons */}
            <div className="space-y-3">
              <Button
                onClick={handleAllocateRide}
                disabled={!selectedDriver || !rideDetails.pickupAddress || !rideDetails.dropoffAddress}
                className="w-full bg-green-600 hover:bg-green-700 text-white rounded-none"
              >
                <CheckCircle className="w-4 h-4 mr-2" />
                Allocate Ride
              </Button>
              <Button variant="outline" onClick={goBack} className="w-full rounded-none bg-transparent">
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
