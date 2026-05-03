"use client"
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react"
import axios from 'axios';
import { useToast } from "@/hooks/use-toast";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Upload, FileText, } from "lucide-react"
import {
  User,
  History,
  CreditCard,
  HeadphonesIcon,
  Bell,      
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button"; // You can create this as a wrapper over lucide icons
import { appCardSurface, appPageBackground, appPageBody, appTopNav, appTopNavInner } from "@/lib/app-shell";

const Account = () => {
      const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
      const navigate = useNavigate();
  const [profilePic, setProfilePic] = useState(null)
  const [phoneNumber, setPhoneNumber] = useState("")
  const [fullName, setFullName] = useState("")
  const [loading, setLoading] = useState(false)
  const { toast } = useToast();
  const [dragStates, setDragStates] = useState({
    profile: false,
    phoneNumber: false,
    fullName: false,
  })

  const formatCNIC = (value) => {
    const cleaned = value.replace(/\D/g, "")
    const match = cleaned.match(/^(\d{0,5})(\d{0,7})(\d{0,1})$/)
    if (match) {
      return [match[1], match[2], match[3]].filter(Boolean).join("-")
    }
    return cleaned
  }

   const navItems = [
    { title: "Rides", icon: History, route: "/rides" },
    { title: "Support", icon: HeadphonesIcon, route: "/support" },
    // { title: "Notifications", icon: Bell, route: "/notifications" },
    { title: "Account", icon: User, route: "/account" },

  ];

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
    const handleLogout = () => navigate("/");

    useEffect(() => {
      // Fetch profile on mount
      const fetchProfile = async () => {
        setLoading(true);
        try {
          // const base = (import.meta as any).env?.VITE_API_BASE || window.location.origin || '';
          const base = 'http://localhost:5000';
          const token = localStorage.getItem('token');
          const headers: any = { 'Content-Type': 'application/json' };
          if (token) headers['Authorization'] = `Bearer ${token}`;
          const res = await axios.get(`${base}/api/customer/profile`, { headers });
          console.log('[Account] profile', res?.data);
          setPhoneNumber(res?.data?.phoneNumber || '');
          setFullName(res?.data?.fullName || '');
          // If backend returned a picture URL, use it as the current avatar (string)
          if (res?.data?.picture) {
            setProfilePic(res.data.picture);
          }
        } catch (err: any) {
          console.error('[Account] fetch profile error', err?.response || err);
          const resp = err?.response?.data;
          toast({ title: 'Profile fetch failed', description: resp?.error || err.message || 'Unable to load profile', variant: 'destructive' });
        } finally {
          setLoading(false);
        }
      };

      fetchProfile();
    }, []);


  return (
    <div className={appPageBackground}>
        {/* Top Navbar */}
              <nav className={appTopNav}>
                <div className={appTopNavInner}>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-2"
                    aria-label="SkyMove Taxis"
                  >
                    <img src="/LOGO.svg" alt="Drive & Go Logo" className="h-8" />
                    <span className="truncate font-semibold text-gray-900 sm:text-lg">SkyMove Taxis</span>
                  </button>
                  <div className="hidden md:flex items-center gap-0">
                    {navItems.map((item) => (
                      <Button
                        key={item.title}
                        variant="ghost"
                        className="rounded-lg text-gray-700 hover:bg-orange-50 hover:text-[#f97015]"
                        onClick={() => navigate(item.route)}
                      >
                        <item.icon className="h-4 w-4" />
                        {item.title}
                      </Button>
                    ))}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="md:hidden"
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  >
                    {mobileMenuOpen ? <X /> : <Menu />}
                  </Button>
                </div>
                {mobileMenuOpen && (
                  <div className="md:hidden px-4 py-2 border-t">
                    {navItems.map((item) => (
                      <Button
                        key={item.title}
                        variant="ghost"
                        className="w-full justify-start"
                        onClick={() => {
                          navigate(item.route);
                          setMobileMenuOpen(false);
                        }}
                      >
                        <item.icon className="h-4 w-4 mr-2" />
                        {item.title}
                      </Button>
                    ))}
                    <Button variant="outline" className="w-full justify-start" onClick={handleLogout}>
                      <LogOut className="h-4 w-4 mr-2" /> Logout
                    </Button>
                  </div>
                )}
              </nav>
      <main
        className={`${appPageBody} flex min-h-[calc(100dvh-4rem)] flex-col items-center justify-center py-10 md:py-14`}
      >
  <Card className={`w-full max-w-lg ${appCardSurface} border-0`}>
    <CardContent className="space-y-6 p-6 md:p-8">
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
                  // If profilePic is a File, createObjectURL; if it's a string URL, use it directly
                  typeof profilePic === 'string' ? (
                    <AvatarImage src={profilePic} alt="Profile" />
                  ) : (
                    <AvatarImage src={URL.createObjectURL(profilePic)} alt="Profile" />
                  )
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

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-primary" />
              Phone number
            </label>
            <Input
              type="text"
              placeholder="0300-1234567-1"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className="font-mono tracking-wider"
              maxLength={11}
              readOnly            
              />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-primary" />
              Full name
            </label>
            <Input
              type="text"
              placeholder="Taha Ashfaq"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="font-mono tracking-wider"
              maxLength={30}
            />
          </div>
          <Button className="w-full mt-6" variant="hero" onClick={async () => {
            setLoading(true);
            try {
              // const base = (import.meta as any).env?.VITE_API_BASE || window.location.origin || '';
              const base = 'http://localhost:5000';
              const token = localStorage.getItem('token');
              const headers: any = { 'Content-Type': 'application/json' };
              if (token) headers['Authorization'] = `Bearer ${token}`;

              // If profilePic is a File, upload it first
              if (profilePic && typeof profilePic !== 'string') {
                const form = new FormData();
                form.append('avatar', profilePic);
                const uploadRes = await axios.post(`${base}/api/customer/upload-avatar`, form, {
                  headers: { Authorization: token ? `Bearer ${token}` : '', 'Content-Type': 'multipart/form-data' }
                });
                console.log('[Account] avatar upload res', uploadRes?.data);
              }

              const payload = { fullName, phoneNumber };
              console.log('[Account] update payload', payload);
              const res = await axios.put(`${base}/api/customer/update-profile`, payload, { headers });
              console.log('[Account] update response', res?.data);
              toast({ title: 'Profile updated', description: 'Your profile was updated successfully' });
            } catch (err: any) {
              console.error('[Account] update error', err?.response || err);
              const resp = err?.response?.data;
              toast({ title: 'Update failed', description: resp?.error || err.message || 'Failed to update profile', variant: 'destructive' });
            } finally {
              setLoading(false);
            }
          }}>
            {loading ? 'Updating...' : 'Update Profile'}
          </Button>
          <Button variant="outline" className="w-full justify-centers" onClick={handleLogout}>
              <LogOut className="h-4 w-4" /> Logout
            </Button>
        </CardContent>
      </Card>
      </main>
    </div>
  )
}

export default Account
