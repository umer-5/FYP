import { useEffect, useState } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ArrowLeft, AlertCircle, Phone, Shield } from "lucide-react";
import { SkyMoveLogoMark } from "@/components/SkyMoveLogoLoader";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { appAuthInput, appAuthOtpInput } from "@/lib/app-shell";
import { resolveValidSessionRedirect } from "@/lib/authSession";
import {
  AuthPortalShell,
  AuthSessionLoading,
} from "@/components/auth/AuthPortalShell";
import { cn } from "@/lib/utils";

const dialogSurface =
  "rounded-2xl border border-slate-200/90 bg-white p-1 shadow-2xl shadow-slate-300/25 sm:max-w-md";

const LoginDriverPhoneVerification = () => {
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [showPendingModal, setShowPendingModal] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotPhone, setForgotPhone] = useState("");
  const [forgotCode, setForgotCode] = useState("");
  const [forgotPassword, setForgotPassword] = useState("");
  const [forgotStep, setForgotStep] = useState<"request" | "reset">("request");
  const [forgotLoading, setForgotLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const checkSession = async () => {
      const redirect = await resolveValidSessionRedirect("driver");
      if (redirect) {
        if (redirect.notice === "driver-pending") {
          setShowPendingModal(true);
          toast({
            title: "Application under review",
            description: "We will notify you when your profile is approved.",
          });
          setCheckingSession(false);
          return;
        }
        navigate(redirect.path, { replace: true, state: redirect.state });
        return;
      }
      setCheckingSession(false);
    };
    checkSession();
  }, [navigate]);

  if (checkingSession) {
    return <AuthSessionLoading />;
  }

  const routeAfterSignIn = (userPayload: any) => {
    const complianceStatus = userPayload?.complianceStatus;
    const rejectionReason = userPayload?.rejectionReason;
    const hasUploadedDocuments = userPayload?.hasUploadedDocuments;
    const needsPaymentSetup = userPayload?.needsPaymentSetup;

    if (hasUploadedDocuments === false) {
      navigate("/driver-dashboard");
      return;
    }
    if (needsPaymentSetup === true) {
      navigate("/driver-view", {
        state: {
          complianceStatus: "approved",
          activeSidebarTab: "Payments",
          disableTabsUntilPayment: true,
          bankAccount: userPayload?.bankAccount,
        },
      });
      return;
    }
    if (complianceStatus === "approved") {
      navigate("/driver-view", { state: { complianceStatus: "approved" } });
    } else if (complianceStatus === "rejected") {
      navigate("/driver-view", {
        state: { complianceStatus: "rejected", rejectionReason },
      });
    } else if (complianceStatus === "pending") {
      setShowPendingModal(true);
    } else {
      navigate("/driver-dashboard");
    }
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phoneNumber.length < 10) {
      toast({
        title: "Invalid phone number",
        description: "Please enter a valid mobile number.",
        variant: "destructive",
      });
      return;
    }
    setLoading(true);
    try {
      const base = "http://localhost:5000";
      const res = await axios.post(
        `${base}/api/driver/signin`,
        { phoneNumber, password, role: "Driver" },
        { headers: { "Content-Type": "application/json" } }
      );

      if (res?.data?.token) {
        localStorage.setItem("token", res.data.token);
        axios.defaults.headers.common["Authorization"] = `Bearer ${res.data.token}`;
        toast({ title: "Signed in", description: "Welcome back, driver." });
        routeAfterSignIn(res?.data?.user);
      } else {
        setStep("otp");
        toast({
          title: "Code sent",
          description: `We sent a code to ${phoneNumber}.`,
        });
      }
    } catch (err: any) {
      const resp = err?.response?.data;
      if (
        err?.response?.status === 403 ||
        (resp?.error && String(resp.error).toLowerCase().includes("not verified"))
      ) {
        try {
          const base = "http://localhost:5000";
          await axios.post(
            `${base}/api/verify/phone/send`,
            { phoneNumber, role: "Driver" },
            { headers: { "Content-Type": "application/json" } }
          );
          setStep("otp");
          toast({
            title: "Code sent",
            description: `Verification code sent to ${phoneNumber}.`,
          });
        } catch (sendErr: any) {
          toast({
            title: "Could not send code",
            description:
              sendErr?.response?.data?.error ||
              sendErr?.message ||
              "Try again shortly.",
            variant: "destructive",
          });
        }
      } else {
        toast({
          title: "Sign-in failed",
          description: resp?.error || err?.message || "Check phone and password.",
          variant: "destructive",
        });
      }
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
        title: "Verified",
        description: "Your number is confirmed.",
      });
      routeAfterSignIn(signinRes?.data?.user);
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

  const handleDriverForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (forgotPhone.trim().length < 10) {
      toast({
        title: "Invalid phone number",
        description: "Enter the number registered on your driver account.",
        variant: "destructive",
      });
      return;
    }

    setForgotLoading(true);
    try {
      const base = "http://localhost:5000";
      await axios.post(`${base}/api/driver/forgot-password/request`, {
        phoneNumber: forgotPhone.trim(),
        role: "Driver",
      });
      setForgotStep("reset");
      toast({
        title: "Code sent",
        description: `Check SMS for a reset code sent to ${forgotPhone.trim()}.`,
      });
    } catch (err: any) {
      const resp = err?.response?.data;
      toast({
        title: "Request failed",
        description: resp?.error || err?.message || "Could not send reset code.",
        variant: "destructive",
      });
    } finally {
      setForgotLoading(false);
    }
  };

  const handleDriverForgotReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (forgotCode.trim().length < 4) {
      toast({
        title: "Invalid code",
        description: "Enter the reset code from your SMS.",
        variant: "destructive",
      });
      return;
    }
    if (forgotPassword.length < 6) {
      toast({
        title: "Password too short",
        description: "Use at least 6 characters.",
        variant: "destructive",
      });
      return;
    }

    setForgotLoading(true);
    try {
      const base = "http://localhost:5000";
      await axios.post(`${base}/api/driver/forgot-password/reset`, {
        phoneNumber: forgotPhone.trim(),
        token: forgotCode.trim(),
        newPassword: forgotPassword,
        role: "Driver",
      });
      setShowForgotModal(false);
      setForgotStep("request");
      setForgotCode("");
      setForgotPassword("");
      setPassword(forgotPassword);
      toast({
        title: "Password updated",
        description: "Sign in with your new password.",
      });
    } catch (err: any) {
      const resp = err?.response?.data;
      toast({
        title: "Reset failed",
        description: resp?.error || err?.message || "Code may be wrong or expired.",
        variant: "destructive",
      });
    } finally {
      setForgotLoading(false);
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
    <>
      <Dialog open={showPendingModal} onOpenChange={setShowPendingModal}>
        <DialogContent className={dialogSurface}>
          <DialogHeader className="space-y-3 px-2 text-center sm:text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 ring-1 ring-amber-200/80">
              <AlertCircle className="h-7 w-7 text-amber-600" strokeWidth={1.75} />
            </div>
            <DialogTitle className="text-xl font-semibold text-slate-900">
              Application under review
            </DialogTitle>
            <DialogDescription className="text-[15px] leading-relaxed text-slate-600">
              Your driver application is being reviewed. We will contact you within a few
              business days.
            </DialogDescription>
          </DialogHeader>
          <div className="px-2 pb-2 pt-2">
            <Button
              onClick={() => navigate("/")}
              className="h-11 w-full font-semibold shadow-md shadow-primary/15"
              variant="hero"
            >
              Back to home
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={showForgotModal}
        onOpenChange={(open) => {
          setShowForgotModal(open);
          if (!open) {
            setForgotStep("request");
            setForgotCode("");
            setForgotPassword("");
          }
        }}
      >
        <DialogContent className={dialogSurface}>
          <DialogHeader className="space-y-2 px-2 text-center">
            <DialogTitle className="text-xl font-semibold text-slate-900">
              Reset driver password
            </DialogTitle>
            <DialogDescription className="text-[15px] text-slate-600">
              {forgotStep === "request"
                ? "Enter the phone number on your driver account. We will text you a short reset code."
                : `Enter the code sent to ${forgotPhone.trim()} and choose a new password.`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 px-2 pb-2">
            {forgotStep === "request" ? (
              <form onSubmit={handleDriverForgotRequest} className="space-y-4">
                <div className="space-y-2 text-left">
                  <Label htmlFor="forgot-phone" className="text-slate-700">
                    Registered mobile
                  </Label>
                  <Input
                    id="forgot-phone"
                    type="tel"
                    inputMode="tel"
                    value={forgotPhone}
                    onChange={(e) => setForgotPhone(e.target.value)}
                    className={appAuthInput}
                    required
                  />
                </div>
                <Button
                  type="submit"
                  className="h-11 w-full font-semibold"
                  disabled={forgotLoading}
                  variant="hero"
                >
                  {forgotLoading ? (
                    <>
                      <SkyMoveLogoMark variant="micro" className="mr-2" />
                      Sending…
                    </>
                  ) : (
                    "Send reset code"
                  )}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleDriverForgotReset} className="space-y-4">
                <div className="space-y-2 text-left">
                  <Label htmlFor="forgot-code" className="text-slate-700">
                    Reset code
                  </Label>
                  <Input
                    id="forgot-code"
                    type="text"
                    autoComplete="one-time-code"
                    value={forgotCode}
                    onChange={(e) => setForgotCode(e.target.value)}
                    className={appAuthInput}
                    required
                  />
                </div>
                <div className="space-y-2 text-left">
                  <Label htmlFor="forgot-newpw" className="text-slate-700">
                    New password
                  </Label>
                  <Input
                    id="forgot-newpw"
                    type="password"
                    autoComplete="new-password"
                    value={forgotPassword}
                    onChange={(e) => setForgotPassword(e.target.value)}
                    className={appAuthInput}
                    required
                  />
                </div>
                <Button
                  type="submit"
                  className="h-11 w-full font-semibold"
                  disabled={forgotLoading}
                  variant="hero"
                >
                  {forgotLoading ? (
                    <>
                      <SkyMoveLogoMark variant="micro" className="mr-2" />
                      Updating…
                    </>
                  ) : (
                    "Update password"
                  )}
                </Button>
              </form>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <AuthPortalShell
        portal="driver"
        icon={step === "phone" ? Phone : Shield}
        title={step === "phone" ? "Driver sign in" : "Enter verification code"}
        description={
          step === "phone"
            ? "Use your registered mobile and password. If your number is not verified yet, we will text you a code."
            : `Code sent to ${phoneNumber}. Enter all six digits below.`
        }
        stepIndex={step === "phone" ? 0 : 1}
        stepCount={2}
        topBar={backBar}
      >
        {step === "phone" ? (
          <form onSubmit={handlePhoneSubmit} className="space-y-4">
            <div className="space-y-2 text-left">
              <Label htmlFor="driver-phone" className="text-slate-700">
                Mobile number
              </Label>
              <Input
                id="driver-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="Registered number"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className={appAuthInput}
                required
              />
            </div>
            <div className="space-y-2 text-left">
              <Label htmlFor="driver-password" className="text-slate-700">
                Password
              </Label>
              <Input
                id="driver-password"
                type="password"
                autoComplete="current-password"
                placeholder="Your driver password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={appAuthInput}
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
                  Signing in…
                </>
              ) : (
                "Continue"
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className={cn(
                "w-full text-sm font-medium text-slate-600",
                "hover:bg-slate-100/80 hover:text-slate-900"
              )}
              onClick={() => {
                setForgotPhone(phoneNumber);
                setShowForgotModal(true);
              }}
            >
              Forgot password?
            </Button>
          </form>
        ) : (
          <form onSubmit={handleOtpSubmit} className="space-y-5">
            <div className="space-y-2 text-left">
              <Label htmlFor="driver-otp" className="text-slate-700">
                One-time code
              </Label>
              <Input
                id="driver-otp"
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
                  description: `Check SMS for the latest code for ${phoneNumber}.`,
                })
              }
            >
              Didn&apos;t receive a code?
            </Button>
          </form>
        )}
      </AuthPortalShell>
    </>
  );
};

export default LoginDriverPhoneVerification;
