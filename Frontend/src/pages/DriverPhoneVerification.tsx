import { useEffect, useState } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Phone, Shield } from "lucide-react";
import { SkyMoveLogoMark } from "@/components/SkyMoveLogoLoader";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { appAuthInput, appAuthOtpInput } from "@/lib/app-shell";
import { clearStoredSessionIfWrongPortal } from "@/lib/authSession";
import { AuthPortalShell } from "@/components/auth/AuthPortalShell";

const DriverPhoneVerification = () => {
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    clearStoredSessionIfWrongPortal("driver");
  }, []);

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast({
        title: "Name required",
        description: "Please enter your full name.",
        variant: "destructive",
      });
      return;
    }
    if (phoneNumber.length < 10) {
      toast({
        title: "Invalid phone number",
        description: "Please enter a valid mobile number.",
        variant: "destructive",
      });
      return;
    }
    if (password.length < 6) {
      toast({
        title: "Password too short",
        description: "Use at least 6 characters.",
        variant: "destructive",
      });
      return;
    }
    if (password !== confirmPassword) {
      toast({
        title: "Passwords do not match",
        description: "Re-enter the same password in both fields.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const base = "http://localhost:5000";
      const res = await axios.post(
        `${base}/api/driver/signup`,
        { fullName: fullName.trim(), phoneNumber, password, role: "Driver" },
        { headers: { "Content-Type": "application/json" } }
      );
      if (res?.data?.token) {
        localStorage.setItem("token", res.data.token);
        axios.defaults.headers.common["Authorization"] = `Bearer ${res.data.token}`;
      }
      setStep("otp");
      toast({
        title: "Code sent",
        description: `We texted a code to ${phoneNumber}.`,
      });
    } catch (err: any) {
      const resp = err?.response?.data;
      toast({
        title: "Sign-up failed",
        description: resp?.error || err?.message || "Try a different number.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      toast({
        title: "Invalid code",
        description: "Enter the 6-digit code from your SMS.",
        variant: "destructive",
      });
      return;
    }
    setLoading(true);
    try {
      const base = "http://localhost:5000";
      await axios.post(
        `${base}/api/verify/phone/verify`,
        { phoneNumber, role: "Driver", phoneVerificationOTP: otp },
        { headers: { "Content-Type": "application/json" } }
      );

      const signinRes = await axios.post(
        `${base}/api/driver/signin`,
        { phoneNumber, password, role: "Driver" },
        { headers: { "Content-Type": "application/json" } }
      );
      if (signinRes?.data?.token) {
        localStorage.setItem("token", signinRes.data.token);
        axios.defaults.headers.common["Authorization"] = `Bearer ${signinRes.data.token}`;
      }

      toast({
        title: "Welcome, driver",
        description: "Your number is verified.",
      });
      const needsPaymentSetup = signinRes?.data?.user?.needsPaymentSetup;
      if (needsPaymentSetup === true) {
        navigate("/driver-view", {
          state: {
            complianceStatus: "approved",
            activeSidebarTab: "Payments",
            disableTabsUntilPayment: true,
            bankAccount: signinRes?.data?.user?.bankAccount,
          },
        });
      } else {
        navigate("/driver-dashboard");
      }
    } catch (err: any) {
      const resp = err?.response?.data;
      toast({
        title: "Verification failed",
        description: resp?.error || err?.message || "Code may be wrong or expired.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const backBar = (
    <Button
      variant="ghost"
      className="-ml-2 w-fit gap-2 text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
      onClick={() => (step === "otp" ? setStep("phone") : navigate("/"))}
    >
      <ArrowLeft className="h-4 w-4" />
      Back
    </Button>
  );

  return (
    <AuthPortalShell
      portal="driver"
      icon={step === "phone" ? Phone : Shield}
      title={step === "phone" ? "Become a driver" : "Enter verification code"}
      description={
        step === "phone"
          ? "Create your driver profile with a secure password. We will verify your mobile by SMS."
          : `Code sent to ${phoneNumber}. Enter all six digits below.`
      }
      stepIndex={step === "phone" ? 0 : 1}
      stepCount={2}
      topBar={backBar}
    >
      {step === "phone" ? (
        <form onSubmit={handlePhoneSubmit} className="space-y-4">
          <div className="space-y-2 text-left">
            <Label htmlFor="drv-name" className="text-slate-700">
              Full name
            </Label>
            <Input
              id="drv-name"
              type="text"
              autoComplete="name"
              placeholder="As on your license"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={appAuthInput}
              required
            />
          </div>
          <div className="space-y-2 text-left">
            <Label htmlFor="drv-phone" className="text-slate-700">
              Mobile number
            </Label>
            <Input
              id="drv-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="e.g. 0300 1234567"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              className={appAuthInput}
              required
            />
          </div>
          <div className="space-y-2 text-left">
            <Label htmlFor="drv-pw" className="text-slate-700">
              Password
            </Label>
            <Input
              id="drv-pw"
              type="password"
              autoComplete="new-password"
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={appAuthInput}
              required
            />
          </div>
          <div className="space-y-2 text-left">
            <Label htmlFor="drv-pw2" className="text-slate-700">
              Confirm password
            </Label>
            <Input
              id="drv-pw2"
              type="password"
              autoComplete="new-password"
              placeholder="Repeat password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={appAuthInput}
              required
            />
          </div>
          <Button
            type="submit"
            className="mt-1 h-11 w-full text-base font-semibold shadow-md shadow-primary/20"
            disabled={loading}
            variant="hero"
          >
            {loading ? (
              <>
                <SkyMoveLogoMark variant="micro" className="mr-2" />
                Sending code…
              </>
            ) : (
              "Send verification code"
            )}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleOtpSubmit} className="space-y-5">
          <div className="space-y-2 text-left">
            <Label htmlFor="drv-otp" className="text-slate-700">
              One-time code
            </Label>
            <Input
              id="drv-otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="• • • • • •"
              value={otp}
              onChange={(e) =>
                setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              className={appAuthOtpInput}
              maxLength={6}
              required
            />
          </div>
          <Button
            type="submit"
            className="h-11 w-full text-base font-semibold shadow-md shadow-primary/20"
            disabled={loading}
            variant="hero"
          >
            {loading ? (
              <>
                <SkyMoveLogoMark variant="micro" className="mr-2" />
                Verifying…
              </>
            ) : (
              "Verify & continue"
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="w-full text-slate-600 hover:text-slate-900"
            onClick={() =>
              toast({
                title: "Resend",
                description: `Check SMS for the latest code sent to ${phoneNumber}.`,
              })
            }
          >
            Didn&apos;t receive a code?
          </Button>
        </form>
      )}
    </AuthPortalShell>
  );
};

export default DriverPhoneVerification;
