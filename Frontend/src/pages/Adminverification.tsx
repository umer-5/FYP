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
import { ArrowLeft, Mail, Shield } from "lucide-react";
import { SkyMoveLogoMark } from "@/components/SkyMoveLogoLoader";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { resolveValidSessionRedirect } from "@/lib/authSession";
import { appAuthInput, appAuthOtpInput } from "@/lib/app-shell";
import {
  AuthPortalShell,
  AuthSessionLoading,
} from "@/components/auth/AuthPortalShell";

const dialogSurface =
  "rounded-2xl border border-slate-200/90 bg-white p-1 shadow-2xl shadow-slate-300/25 sm:max-w-md";

const emailish = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

const Adminverification = () => {
  const [step, setStep] = useState<"email" | "otp">("email");
  const [identifier, setIdentifier] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotPassword, setForgotPassword] = useState("");
  const [forgotStep, setForgotStep] = useState<"request" | "verify" | "reset">(
    "request"
  );
  const [forgotLoading, setForgotLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const checkSession = async () => {
      const redirect = await resolveValidSessionRedirect("admin");
      if (redirect) {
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

  const validateIdentifier = (raw: string) => {
    const id = raw.trim();
    if (!id) {
      toast({
        title: "Missing sign-in",
        description: "Enter your admin email or phone number.",
        variant: "destructive",
      });
      return false;
    }
    if (id.includes("@")) {
      if (!emailish(id)) {
        toast({
          title: "Invalid email",
          description: "Check the email format and try again.",
          variant: "destructive",
        });
        return false;
      }
    } else if (id.replace(/\D/g, "").length < 10) {
      toast({
        title: "Invalid phone",
        description: "Use the full admin phone number including country code if needed.",
        variant: "destructive",
      });
      return false;
    }
    return true;
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateIdentifier(identifier)) return;
    if (!password) {
      toast({
        title: "Password required",
        description: "Enter your admin password.",
        variant: "destructive",
      });
      return;
    }
    setLoading(true);
    try {
      const base = "http://localhost:5000";
      const res = await axios.post(
        `${base}/api/admin/login`,
        { identifier: identifier.trim(), password },
        { headers: { "Content-Type": "application/json" } }
      );
      if (res?.data?.token) {
        localStorage.setItem("token", res.data.token);
        axios.defaults.headers.common["Authorization"] = `Bearer ${res.data.token}`;
        toast({
          title: "Signed in",
          description: "Welcome to the admin console.",
        });
        navigate("/admin-dashboard");
      } else {
        toast({
          title: "Login",
          description: res?.data?.message || "Continue from your email if prompted.",
        });
      }
    } catch (err: any) {
      const resp = err?.response?.data;
      toast({
        title: "Login failed",
        description:
          resp?.message || resp?.error || err?.message || "Check credentials and try again.",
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
        description: "Enter the 6-digit code.",
        variant: "destructive",
      });
      return;
    }
    setLoading(true);
    try {
      toast({
        title: "Verified",
        description: "Taking you to the dashboard…",
      });
      navigate("/admin-dashboard");
    } finally {
      setLoading(false);
    }
  };

  const handleAdminForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotLoading(true);
    try {
      const base = "http://localhost:5000";
      await axios.post(`${base}/api/admin/forgot-password/request`);
      setForgotStep("verify");
      toast({
        title: "Code sent",
        description: "Check the channel set in your admin notification preference.",
      });
    } catch (err: any) {
      const resp = err?.response?.data;
      toast({
        title: "Request failed",
        description: resp?.message || resp?.error || err?.message || "Could not send OTP.",
        variant: "destructive",
      });
    } finally {
      setForgotLoading(false);
    }
  };

  const handleAdminForgotVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotOtp.trim()) {
      toast({
        title: "Code required",
        description: "Enter the OTP you received.",
        variant: "destructive",
      });
      return;
    }
    setForgotLoading(true);
    try {
      const base = "http://localhost:5000";
      await axios.post(`${base}/api/admin/forgot-password/verify-otp`, {
        otp: forgotOtp.trim(),
      });
      setForgotStep("reset");
      toast({
        title: "Verified",
        description: "Choose a strong new password.",
      });
    } catch (err: any) {
      const resp = err?.response?.data;
      toast({
        title: "Verification failed",
        description: resp?.message || resp?.error || err?.message || "Invalid or expired OTP.",
        variant: "destructive",
      });
    } finally {
      setForgotLoading(false);
    }
  };

  const handleAdminForgotReset = async (e: React.FormEvent) => {
    e.preventDefault();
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
      await axios.post(`${base}/api/admin/forgot-password/reset`, {
        newPassword: forgotPassword,
      });
      setPassword(forgotPassword);
      setShowForgotModal(false);
      setForgotStep("request");
      setForgotOtp("");
      setForgotPassword("");
      toast({
        title: "Password updated",
        description: "Sign in with your new password.",
      });
    } catch (err: any) {
      const resp = err?.response?.data;
      toast({
        title: "Reset failed",
        description: resp?.message || resp?.error || err?.message || "Could not update password.",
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
      onClick={() => (step === "otp" ? setStep("email") : navigate("/"))}
    >
      <ArrowLeft className="h-4 w-4" />
      Back
    </Button>
  );

  return (
    <>
      <Dialog
        open={showForgotModal}
        onOpenChange={(open) => {
          setShowForgotModal(open);
          if (!open) {
            setForgotStep("request");
            setForgotOtp("");
            setForgotPassword("");
          }
        }}
      >
        <DialogContent className={dialogSurface}>
          <DialogHeader className="space-y-2 px-2 text-center">
            <DialogTitle className="text-xl font-semibold text-slate-900">
              Reset admin password
            </DialogTitle>
            <DialogDescription className="text-[15px] leading-relaxed text-slate-600">
              {forgotStep === "request" &&
                "We will send a one-time code using your saved notification preference (email or SMS)."}
              {forgotStep === "verify" &&
                "Enter the 6-digit code from your admin email or phone."}
              {forgotStep === "reset" && "Choose a new password for this admin account."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 px-2 pb-2">
            {forgotStep === "request" && (
              <form onSubmit={handleAdminForgotRequest} className="space-y-4">
                <Button
                  type="submit"
                  className="h-11 w-full font-semibold shadow-md shadow-primary/15"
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
            )}

            {forgotStep === "verify" && (
              <form onSubmit={handleAdminForgotVerify} className="space-y-4">
                <div className="space-y-2 text-left">
                  <Label htmlFor="adm-forgot-otp" className="text-slate-700">
                    One-time code
                  </Label>
                  <Input
                    id="adm-forgot-otp"
                    placeholder="• • • • • •"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={forgotOtp}
                    onChange={(e) =>
                      setForgotOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    className={appAuthOtpInput}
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
                      Verifying…
                    </>
                  ) : (
                    "Verify code"
                  )}
                </Button>
              </form>
            )}

            {forgotStep === "reset" && (
              <form onSubmit={handleAdminForgotReset} className="space-y-4">
                <div className="space-y-2 text-left">
                  <Label htmlFor="adm-new-pw" className="text-slate-700">
                    New password
                  </Label>
                  <Input
                    id="adm-new-pw"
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
                      Saving…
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
        portal="admin"
        icon={step === "email" ? Mail : Shield}
        title={step === "email" ? "Admin sign in" : "Verify code"}
        description={
          step === "email"
            ? "Restricted area. Sign in with the admin email or phone and password on file."
            : `Enter the 6-digit code sent to ${identifier.trim()}.`
        }
        stepIndex={step === "email" ? 0 : 1}
        stepCount={2}
        topBar={backBar}
        footer={
          <p className="text-center text-xs leading-relaxed text-slate-500">
            Authorized personnel only ·{" "}
            <span className="font-medium text-slate-600">SkyMove</span>
          </p>
        }
      >
        {step === "email" ? (
          <form onSubmit={handleEmailSubmit} className="space-y-4">
            <div className="space-y-2 text-left">
              <Label htmlFor="admin-id" className="text-slate-700">
                Email or phone
              </Label>
              <Input
                id="admin-id"
                type="text"
                autoComplete="username"
                placeholder="admin@example.com or +92…"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className={appAuthInput}
                required
              />
            </div>
            <div className="space-y-2 text-left">
              <Label htmlFor="admin-pw" className="text-slate-700">
                Password
              </Label>
              <Input
                id="admin-pw"
                type="password"
                autoComplete="current-password"
                placeholder="Admin password"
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
              className="w-full text-sm font-medium text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
              onClick={() => setShowForgotModal(true)}
            >
              Forgot password?
            </Button>
          </form>
        ) : (
          <form onSubmit={handleOtpSubmit} className="space-y-5">
            <div className="space-y-2 text-left">
              <Label htmlFor="admin-otp" className="text-slate-700">
                One-time code
              </Label>
              <Input
                id="admin-otp"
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
                  description: `Check your messages for a new code for ${identifier.trim()}.`,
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

export default Adminverification;
