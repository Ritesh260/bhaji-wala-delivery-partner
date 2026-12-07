
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Leaf,
  ArrowRight,
  Bike,
  Loader2,
  ShieldCheck,
} from "lucide-react";

import {
  loginDeliveryPartner,
  requestDeliveryPartnerOtp,
  resendDeliveryPartnerOtp,
  logoutDeliveryPartner,
} from "@/api/auth_apis";

export default function LoginPage() {
  const router = useRouter();

  const [identifier, setIdentifier] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState("mobile");
  const [resendSeconds, setResendSeconds] = useState(0);
  const [expiresIn, setExpiresIn] = useState(0);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const otpInput = useRef(null);

  useEffect(() => {
    if (!resendSeconds) return undefined;
    const timer = window.setTimeout(() => setResendSeconds((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendSeconds]);

  useEffect(() => {
    if (step !== "otp" || !expiresIn) return undefined;
    const timer = window.setTimeout(() => setExpiresIn((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [step, expiresIn]);

  useEffect(() => {
    if (step !== "otp") return undefined;
    const timer = window.setTimeout(() => otpInput.current?.focus(), 0);
    return () => window.clearTimeout(timer);
  }, [step]);

  const showMessage = (type, message) => {
    setToast({ type, message });
  };

  const handleRequestOtp = async (resend = false) => {
    if (loading || (resend && resendSeconds > 0)) return;
    setToast(null);
    const value = identifier.trim();
    const validIdentifier = value.includes("@")
      ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
      : /^[6-9]\d{9}$/.test(value);
    if (!validIdentifier) {
      showMessage("error", "Enter your registered 10-digit mobile number or email address.");
      return;
    }
    try {
      setLoading(true);
      const response = resend
        ? await resendDeliveryPartnerOtp(value)
        : await requestDeliveryPartnerOtp(value);
      setStep("otp");
      setMaskedEmail(response.data.maskedEmail || "your registered email");
      setOtp("");
      setResendSeconds(60);
      setExpiresIn(300);
      showMessage("info", `A verification code was sent to ${response.data.maskedEmail || "your registered email"}.`);
    } catch (error) {
      showMessage("error", error.response?.data?.message || "Unable to request a code. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setToast(null);
    if (!/^\d{6}$/.test(otp)) {
      showMessage("error", "Enter the 6-digit verification code.");
      return;
    }

    try {
      setLoading(true);

      const response = await loginDeliveryPartner({ identifier: identifier.trim(), otp });

      const status = (
        response.data?.applicationStatus ||
        response.data?.data?.applicationStatus ||
        ""
      ).toLowerCase();

      if (status === "approved") {
        showMessage("success", "Login successful! Redirecting...");

        router.replace("/dashboard");
        return;
      }

      // Pending or rejected partners should not keep an active login token.
      logoutDeliveryPartner();

      if (status === "pending") {
        showMessage(
          "info",
          "Your application is pending admin verification. Please wait for approval."
        );
      } else if (status === "rejected") {
        showMessage(
          "error",
          "Your application has been rejected. Please contact BhajiWala support."
        );
      } else {
        showMessage(
          "error",
          "Unable to verify your application status. Please try again."
        );
      }
    } catch (error) {
      logoutDeliveryPartner();

      const message =
        error.response?.data?.message ||
        "Unable to verify this code. Please request a new one and try again.";

      showMessage("error", message);
    } finally {
      setLoading(false);
    }
  };

  const toastStyles = {
    error: "border-red-200 bg-red-50 text-red-700",
    success: "border-green-200 bg-green-50 text-green-700",
    info: "border-yellow-200 bg-yellow-50 text-yellow-800",
  };

  const validIdentifier = identifier.includes("@")
    ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier.trim())
    : /^[6-9]\d{9}$/.test(identifier.trim());

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f4f8f4] px-4 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-xl lg:grid-cols-2">

        {/* LEFT PANEL */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#16833b] to-[#0c5728] p-10 text-white lg:flex">

          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
              <Leaf size={27} />
            </div>

            <div>
              <h1 className="text-2xl font-extrabold">BhajiWala</h1>
              <p className="text-xs tracking-widest text-white/70">
                DELIVERY PARTNER
              </p>
            </div>
          </div>

          <div className="relative z-10">
            <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-3xl bg-white/15">
              <Bike size={52} />
            </div>

            <h2 className="max-w-sm text-4xl font-extrabold leading-tight">
              Deliver fresh. Earn more. Grow with us.
            </h2>

            <p className="mt-4 max-w-sm text-sm leading-7 text-white/75">
              Your delivery journey starts here. Manage orders, track earnings
              and deliver happiness every day.
            </p>
          </div>

          <p className="relative z-10 text-xs text-white/60">
            © 2026 BhajiWala. All rights reserved.
          </p>

          <div className="absolute -bottom-24 -right-20 h-80 w-80 rounded-full border-[40px] border-white/5" />
          <div className="absolute -right-10 top-20 h-40 w-40 rounded-full bg-white/5" />
        </div>

        {/* RIGHT PANEL */}
        <div className="flex items-center justify-center p-6 sm:p-10 lg:p-12">
          <form onSubmit={step === "mobile" ? (event) => { event.preventDefault(); handleRequestOtp(); } : handleLogin} className="w-full max-w-md">

            {/* HEADING */}
            <div className="mb-8 text-center lg:text-left">
              <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eaf7ee] text-[#16833b] lg:hidden">
                <Leaf size={30} />
              </div>

              <p className="text-sm font-bold text-[#16833b]">
                WELCOME BACK
              </p>

              <h2 className="mt-2 text-3xl font-extrabold text-gray-900">
                Partner Login
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Sign in with a one-time code sent to your registered email.
              </p>
            </div>

            {/* TOAST MESSAGE */}
            {toast && (
              <div
                role="alert"
                className={`mb-5 rounded-xl border px-4 py-3 text-sm ${toastStyles[toast.type]}`}
              >
                {toast.message}
              </div>
            )}

            {step === "mobile" ? <>
              <label htmlFor="partner-mobile" className="mb-2 block text-sm font-semibold text-gray-700">Mobile number or email</label>
              <div className="mb-5 flex items-center overflow-hidden rounded-xl border border-gray-200 transition focus-within:border-[#16833b]">
                <input id="partner-mobile" type="text" autoComplete="username" value={identifier} onChange={(event) => setIdentifier(event.target.value)} placeholder="Registered mobile or email" className="w-full px-4 py-3.5 text-sm outline-none" />
              </div>
            </> : <>
              <div className="mb-5 flex items-center justify-between rounded-xl bg-green-50 p-3 text-sm text-green-800"><span>{maskedEmail}</span><button type="button" disabled={loading} onClick={() => { setStep("mobile"); setOtp(""); setToast(null); }} className="font-semibold underline">Change</button></div>
              <label htmlFor="partner-otp" className="mb-2 block text-sm font-semibold text-gray-700">6-digit verification code</label>
              <input ref={otpInput} id="partner-otp" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="------" className="mb-4 w-full rounded-xl border border-gray-200 px-4 py-4 text-center text-2xl tracking-[0.6em] outline-none focus:border-[#16833b]" />
              <p className="mb-3 flex items-center gap-2 text-xs text-gray-500"><ShieldCheck size={15} className="text-[#16833b]" /> Code expires in {Math.floor(expiresIn / 60)}:{String(expiresIn % 60).padStart(2, "0")}.</p>
            </>}

            {/* LOGIN BUTTON */}
            <button
              type="submit"
              disabled={loading || (step === "mobile" ? !validIdentifier : otp.length !== 6)}
              className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-[#16833b] py-3.5 text-sm font-bold text-white transition hover:bg-[#11652e] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <><Loader2 className="animate-spin" size={17} /> Please wait…</> : step === "mobile" ? <>Continue <ArrowRight size={17} /></> : "Verify and continue"}

            </button>

            {step === "otp" && <button type="button" disabled={loading || resendSeconds > 0} onClick={() => handleRequestOtp(true)} className="mt-3 w-full py-2 text-sm font-semibold text-[#16833b] disabled:text-gray-400">{resendSeconds ? `Resend code in ${resendSeconds}s` : "Resend code"}</button>}

            {/* CREATE ACCOUNT */}
            <div className="mt-7 text-center">
              <p className="text-sm text-gray-500">
                New to BhajiWala?
              </p>

              <Link
                href="/register"
                className="mt-2 inline-flex items-center gap-2 font-bold text-[#16833b] transition hover:text-[#0c5728]"
              >
                Create Delivery Partner Account
                <ArrowRight size={16} />
              </Link>
            </div>

            {/* TERMS */}
            <p className="mt-7 text-center text-xs leading-6 text-gray-400">
              By continuing, you agree to BhajiWala&apos;s
              <span className="font-semibold text-gray-600">
                {" "}Terms & Conditions{" "}
              </span>
              and Privacy Policy.
            </p>

          </form>
        </div>
      </div>
    </main>
  );
}
