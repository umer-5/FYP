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
import { resolveValidSessionRedirect } from "@/lib/authSession";
import {
  AuthPortalShell,
  AuthSessionLoading,
} from "@/components/auth/AuthPortalShell";

const LoginPhoneVerification = () => {
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const checkSession = async () => {
      const redirect = await resolveValidSessionRedirect("customer");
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
      const payload = { phoneNumber, role: "Customer" };
      const res = await axios.post(`${base}/api/customer/signin`, payload, {
        headers: { "Content-Type": "application/json" },
      });

      if (res?.data?.token) {
        localStorage.setItem("token", res.data.token);
        localStorage.setItem("user", JSON.stringify(res.data.user));
        axios.defaults.headers.common["Authorization"] = `Bearer ${res.data.token}`;
        toast({ title: "Signed in", description: "Welcome back to SkyMove." });
        navigate("/dashboard");
      } else {
        setStep("otp");
        toast({
          title: "Code sent",
          description: `We sent a 6-digit code to ${phoneNumber}.`,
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
            { phoneNumber, role: "Customer" },
            { headers: { "Content-Type": "application/json" } }
          );
          setStep("otp");
          toast({
            title: "Code sent",
            description: `We sent a verification code to ${phoneNumber}.`,
          });
        } catch (sendErr: any) {
          toast({
            title: "Could not send code",
            description:
              sendErr?.response?.data?.error ||
              sendErr?.message ||
              "Try again in a moment.",
            variant: "destructive",
          });
        }
      } else {
        toast({
          title: "Sign-in failed",
          description: resp?.error || err?.message || "Check your number and try again.",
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
        { phoneNumber, role: "Customer", phoneVerificationOTP: otp },
        { headers: { "Content-Type": "application/json" } }
      );

      const signinRes = await axios.post(
        `${base}/api/customer/signin`,
        { phoneNumber, role: "Customer" },
        { headers: { "Content-Type": "application/json" } }
      );
      if (signinRes?.data?.token) {
        localStorage.setItem("token", signinRes.data.token);
        axios.defaults.headers.common["Authorization"] = `Bearer ${signinRes.data.token}`;
      }

      toast({
        title: "Verified",
        description: "Your number is confirmed. Redirecting…",
      });
      navigate("/dashboard");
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
      portal="customer"
      icon={step === "phone" ? Phone : Shield}
      title={step === "phone" ? "Sign in" : "Enter verification code"}
      description={
        step === "phone"
          ? "Use the mobile number on your SkyMove account. We will text you a one-time code if needed."
          : `Code sent to ${phoneNumber}. Enter all six digits below.`
      }
      stepIndex={step === "phone" ? 0 : 1}
      stepCount={2}
      topBar={backBar}
    >
      {step === "phone" ? (
        <form onSubmit={handlePhoneSubmit} className="space-y-5">
          <div className="space-y-2 text-left">
            <Label htmlFor="customer-phone" className="text-slate-700">
              Mobile number
            </Label>
            <Input
              id="customer-phone"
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
          <Button
            type="submit"
            className="h-11 w-full text-base font-semibold shadow-md shadow-primary/20"
            disabled={loading}
            variant="hero"
          >
            {loading ? (
              <>
                <SkyMoveLogoMark variant="micro" className="mr-2" />
                Sending code…
              </>
            ) : (
              "Continue"
            )}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleOtpSubmit} className="space-y-5">
          <div className="space-y-2 text-left">
            <Label htmlFor="customer-otp" className="text-slate-700">
              One-time code
            </Label>
            <Input
              id="customer-otp"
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
                description: `Use your SMS app to get the latest code for ${phoneNumber}.`,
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

export default LoginPhoneVerification;
