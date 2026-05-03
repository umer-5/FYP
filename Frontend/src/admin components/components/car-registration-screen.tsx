"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useNavigation } from "./navigation-context"
import { ArrowLeft, Car, CheckCircle } from "lucide-react"
import { useState } from "react"
import axios from 'axios'
import { useToast } from '@/hooks/use-toast'
// import { useMobile } from "../hooks/use-mobile"

export default function CarRegistrationScreen() {
  const { goBack } = useNavigation()
  // const isMobile = useMobile()
  const [formData, setFormData] = useState({
    make: "",
    model: "",
    year: new Date().getFullYear().toString(),
    color: "",
    licensePlate: "",
    type: "",
  })

  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }


  const handleSubmit = async () => {
    setLoading(true)
    try {
      const base = 'http://localhost:5000'
      const token = localStorage.getItem('token')
      const headers: any = { 'Content-Type': 'application/json' }
      if (token) headers['Authorization'] = `Bearer ${token}`
      const payload = {
        make: formData.make,
        model: formData.model,
        year: formData.year,
        licensePlate: formData.licensePlate,
        color: formData.color,
        type: formData.type,
      }
      const res = await axios.post(`${base}/api/vehicle/register`, payload, { headers })
      toast({ title: 'Vehicle Registered', description: res?.data?.message })
      goBack()
    } catch (err: any) {
      console.error('[CarRegistration] register error', err?.response || err)
      const resp = err?.response?.data
      toast({ title: 'Registration Failed', description: resp?.message || err?.message, variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }
  const renderStepContent = () => {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label htmlFor="make">Make *</Label>
            <Input id="make" value={formData.make} onChange={(e) => handleInputChange('make', e.target.value)} placeholder="e.g., Toyota" className="rounded-none" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="model">Model *</Label>
            <Input id="model" value={formData.model} onChange={(e) => handleInputChange('model', e.target.value)} placeholder="e.g., Camry" className="rounded-none" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="year">Year *</Label>
            <Select value={formData.year} onValueChange={(value) => handleInputChange('year', value)}>
              <SelectTrigger className="rounded-none">
                <SelectValue placeholder="Select year" />
              </SelectTrigger>
              <SelectContent className="rounded-none">
                {Array.from({ length: 30 }, (_, i) => new Date().getFullYear() - i).map((y) => (
                  <SelectItem key={y} value={y.toString()}>{y}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="color">Color *</Label>
            <Select value={formData.color} onValueChange={(value) => handleInputChange('color', value)}>
              <SelectTrigger className="rounded-none">
                <SelectValue placeholder="Select color" />
              </SelectTrigger>
              <SelectContent className="rounded-none">
                <SelectItem value="white">White</SelectItem>
                <SelectItem value="black">Black</SelectItem>
                <SelectItem value="silver">Silver</SelectItem>
                <SelectItem value="gray">Gray</SelectItem>
                <SelectItem value="blue">Blue</SelectItem>
                <SelectItem value="red">Red</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="licensePlate">License Plate *</Label>
            <Input id="licensePlate" value={formData.licensePlate} onChange={(e) => handleInputChange('licensePlate', e.target.value)} placeholder="e.g., ABC-123" className="rounded-none" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="type">Vehicle Type *</Label>
            <Select value={formData.type} onValueChange={(value) => handleInputChange('type', value)}>
              <SelectTrigger className="rounded-none">
                <SelectValue placeholder="Select vehicle type" />
              </SelectTrigger>
              <SelectContent className="rounded-none">
                <SelectItem value="sedan">Sedan</SelectItem>
                <SelectItem value="suv">SUV</SelectItem>
                <SelectItem value="van">Van</SelectItem>
                <SelectItem value="hatchback">Hatchback</SelectItem>
                <SelectItem value="truck">Truck</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="notes">Notes</Label>
          <Textarea
            id="notes"
            value={(formData as any).notes || ""}
            onChange={(e) => handleInputChange("notes", e.target.value)}
            placeholder="Any additional information about the vehicle..."
            className="rounded-none min-h-[100px]"
          />
        </div>
      </div>
    )
  }


  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-4 md:px-8 py-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={goBack} className="rounded-none">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <Car className="w-6 h-6 text-orange-600" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold text-gray-900">Register New Vehicle</h1>
              <p className="text-sm text-gray-600">Add a new vehicle to your fleet</p>
            </div>
          </div>
        </div>
      </div>

      <div className="p-4 md:p-8">
        {/* Single-step Vehicle Registration */}

        {/* Form Content */}
        <Card className="rounded-none shadow-none max-w-4xl mx-auto">
          <CardContent className="p-6 md:p-8">{renderStepContent()}</CardContent>
        </Card>

        <div className="flex justify-end mt-8 max-w-4xl mx-auto">
          <Button onClick={handleSubmit} disabled={loading} className="bg-green-600 hover:bg-green-700 text-white rounded-none">
            <CheckCircle className="w-4 h-4 mr-2" />
            {loading ? 'Registering...' : 'Register Vehicle'}
          </Button>
        </div>
      </div>
    </div>
  )
}
