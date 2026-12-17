"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSignIn, useUser } from "@clerk/nextjs";
import {
  Lock,
  Mail,
  ArrowRight,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Eye,
  EyeOff,
  Building2,
  KeyRound,
  Terminal,
  Check,
  X,
} from "lucide-react";
import { LanguageToggle } from "@/components/LanguageToggle";
import { useAuthStore } from "@/lib/authStore";
import apiClient, { warmupBackend } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const { setAuth, language } = useAuthStore();
  const isUrdu = language === "ur";

  // Google SSO via Clerk Core 3
  const { signIn, fetchStatus } = useSignIn();
  const { isSignedIn, user } = useUser();
  const [googleLoading, setGoogleLoading] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  interface SavedProfile {
    email: string;
    displayName: string;
    role: string;
    restaurant_id: string;
  }
  const [savedProfiles, setSavedProfiles] = useState<SavedProfile[]>([]);

  // Forgot Password States
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<"email" | "code">("email");
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotCode, setForgotCode] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState("");
  const [showForgotNewPassword, setShowForgotNewPassword] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);

  // 1. Initial Mount: Backend Warmup, Local Profiles & 1-Click Gmail Verification Link Handler
  useEffect(() => {
    warmupBackend();

    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("mezflow_saved_profiles");
        if (raw) {
          const list = JSON.parse(raw);
          if (Array.isArray(list)) setSavedProfiles(list);
        }
      } catch (e) {}

      // Handle 1-Click Gmail Verification Magic Link (?action=reset&email=...&code=...)
      try {
        const searchParams = new URLSearchParams(window.location.search);
        const actionParam = searchParams.get("action");
        const emailParam = searchParams.get("email");
        const codeParam = searchParams.get("code");

        if (actionParam === "reset" && emailParam && codeParam) {
          setForgotEmail(emailParam.trim());
          setForgotCode(codeParam.trim());
          setForgotStep("code");
          setIsForgotModalOpen(true);
          setForgotSuccess(
            isUrdu
              ? "جی میل تصدیقی لنک کی توثیق کامیاب! براہ کرم اپنا نیا پاس ورڈ درج کریں۔"
              : "Gmail verification link verified! Please enter your new password below."
          );
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      } catch (e) {}
    }
  }, [isUrdu]);

  // 2. Google OAuth SSO Return Handler: Completes sign-in and syncs with MezFlow database
  useEffect(() => {
    if (!isSignedIn || !user) return;
    let active = true;

    async function handleGoogleSSOReturn() {
      if (!user) return;
      try {
        setLoading(true);
        setError(null);
        const userEmail = user.primaryEmailAddress?.emailAddress || "";
        const managerName = user.fullName || user.firstName || "Manager";

        const res = await apiClient.post("/auth/register-restaurant", {
          restaurant_name: "Google Workspace",
          manager_name: managerName,
          email: userEmail,
          clerk_user_id: user.id,
        });

        if (!active) return;
        const data = res.data;

        if (typeof window !== "undefined") {
          localStorage.setItem("mezflow_token", data.access_token);
        }

        setAuth(data.access_token, {
          id: data.user_id,
          restaurant_id: data.restaurant_id,
          role: data.role,
          is_active: true,
          is_verified: true,
          profile: {
            id: data.user_id,
            display_name: data.display_name || managerName,
            preferred_language: "en",
            push_notifications_enabled: true,
          },
        });

        setSuccessMsg(
          isUrdu
            ? "گوگل کے ذریعے تصدیق کامیاب! پورٹل پر منتقل ہو رہے ہیں..."
            : "Google authentication verified! Directing to your workspace..."
        );

        setTimeout(() => {
          handleRoleRedirect(data.role);
        }, 600);
      } catch (err: any) {
        if (active) {
          setError(
            err.message ||
              (isUrdu
                ? "گوگل سائن ان مکمل نہیں ہو سکا۔ براہ کرم دوبارہ کوشش کریں۔"
                : "Failed to complete Google Sign-In.")
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    handleGoogleSSOReturn();

    return () => {
      active = false;
    };
  }, [isSignedIn, user, isUrdu]);

  // Google SSO Click Action (Clerk Core 3)
  const handleGoogleSignIn = async () => {
    if (!signIn || fetchStatus === "fetching") return;
    setGoogleLoading(true);
    setError(null);
    try {
      if (typeof window !== "undefined") {
        sessionStorage.setItem("mezflow_sso_origin", "/login");
      }
      const { error: ssoError } = await signIn.sso({
        strategy: "oauth_google",
        redirectCallbackUrl: "/sso-callback?from=login",
        redirectUrl: "/login",
      });
      if (ssoError) {
        setGoogleLoading(false);
        setError(
          ssoError.longMessage ||
            ssoError.message ||
            (isUrdu
              ? "گوگل سائن ان شروع کرنے میں ناکامی۔"
              : "Failed to initiate Google Sign-In.")
        );
      }
    } catch (err: any) {
      setGoogleLoading(false);
      setError(
        err.errors?.[0]?.message ||
          err.message ||
          (isUrdu
            ? "گوگل سائن ان شروع کرنے میں ناکامی۔"
            : "Failed to initiate Google Sign-In.")
      );
    }
  };

  const handleRoleRedirect = (role: string) => {
    switch (role) {
      case "manager":
        router.push("/admin");
        break;
      case "kitchen_staff":
        router.push("/kds");
        break;
      case "service_staff":
        router.push("/waiter");
        break;
      case "cashier":
        router.push("/cashier");
        break;
      case "customer":
      default:
        router.push("/r/demo-bistro/t/table-4");
        break;
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError(
        isUrdu
          ? "براہ کرم ای میل اور پاس ورڈ دونوں درج کریں۔"
          : "Please enter both your email address and password."
      );
      return;
    }

    if (!cleanEmail.includes("@") || !cleanEmail.includes(".")) {
      setError(
        isUrdu
          ? "براہ کرم ایک درست کاروباری ای میل درج کریں (مثال: manager@restaurant.com)"
          : "Please enter a valid business email address (e.g. manager@restaurant.com)."
      );
      return;
    }

    if (password.length < 4) {
      setError(
        isUrdu
          ? "پاس ورڈ کم از کم 4 حروف کا ہونا چاہیے۔"
          : "Password must be at least 4 characters long."
      );
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const res = await apiClient.post("/auth/login", {
        username: cleanEmail,
        password,
      });

      const data = res.data;
      setAuth(data.access_token, {
        id: data.user_id,
        restaurant_id: data.restaurant_id,
        role: data.role,
        is_active: true,
        is_verified: true,
        profile: {
          id: data.user_id,
          display_name: data.display_name || "Staff Member",
          preferred_language: data.preferred_language || "en",
          push_notifications_enabled: true,
        },
      });

      // Save real profile for fast multi-tenant switching on this device
      if (typeof window !== "undefined") {
        try {
          const raw = localStorage.getItem("mezflow_saved_profiles");
          let list: SavedProfile[] = raw ? JSON.parse(raw) : [];
          list = list.filter((p) => p.email.toLowerCase() !== cleanEmail.toLowerCase());
          list.unshift({
            email: cleanEmail,
            displayName: data.display_name || cleanEmail.split("@")[0],
            role: data.role,
            restaurant_id: data.restaurant_id,
          });
          localStorage.setItem("mezflow_saved_profiles", JSON.stringify(list.slice(0, 4)));
        } catch (e) {}
      }

      setSuccessMsg(
        isUrdu
          ? "لاگ ان کامیاب! کنسول پر منتقل ہو رہے ہیں..."
          : "Welcome back! Directing to your workspace..."
      );

      setTimeout(() => {
        handleRoleRedirect(data.role);
      }, 700);
    } catch (err: any) {
      setError(
        err.message ||
          (isUrdu
            ? "غلط ای میل یا پاس ورڈ۔ براہ کرم دوبارہ کوشش کریں۔"
            : "Invalid credentials. Please verify your email and password.")
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSavedProfile = (profileEmail: string) => {
    setEmail(profileEmail);
    setPassword("");
    setError(null);
  };

  const handleRequestResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanForgotEmail = forgotEmail.trim();
    if (!cleanForgotEmail) {
      setForgotError(
        isUrdu ? "براہ کرم ای میل درج کریں۔" : "Please enter your business email."
      );
      return;
    }
    if (!cleanForgotEmail.includes("@") || !cleanForgotEmail.includes(".")) {
      setForgotError(
        isUrdu
          ? "براہ کرم ایک درست ای میل درج کریں (مثال: manager@restaurant.com)"
          : "Please enter a valid email address (e.g. manager@restaurant.com)."
      );
      return;
    }

    setForgotLoading(true);
    setForgotError(null);
    try {
      const res = await apiClient.post("/auth/forgot-password", {
        email: cleanForgotEmail,
      });
      setForgotStep("code");
      setForgotSuccess(
        res.data?.message ||
          (isUrdu
            ? "6 ہندسوں کا تصدیقی کوڈ آپ کی ای میل پر بھیج دیا گیا ہے!"
            : `A 6-digit verification code has been dispatched to ${cleanForgotEmail}!`)
      );
    } catch (err: any) {
      setForgotError(
        err.message || "Failed to send reset code. Please verify the email exists."
      );
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = forgotCode.trim();
    if (!cleanCode) {
      setForgotError(
        isUrdu ? "براہ کرم 6 ہندسوں کا کوڈ درج کریں۔" : "Please enter the 6-digit verification code."
      );
      return;
    }
    if (!/^\d{6}$/.test(cleanCode)) {
      setForgotError(
        isUrdu
          ? "کوڈ میں صرف 6 ہندسے ہونے چاہیئں (مثال: 123456)۔"
          : "Verification code must consist of exactly 6 numerical digits (e.g. 123456)."
      );
      return;
    }
    if (forgotNewPassword.length < 6) {
      setForgotError(
        isUrdu
          ? "نیا پاس ورڈ کم از کم 6 حروف کا ہونا چاہیے۔"
          : "New password must be at least 6 characters long."
      );
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setForgotError(
        isUrdu
          ? "نیا پاس ورڈ اور تصدیقی پاس ورڈ میچ نہیں کر رہے۔"
          : "New password and confirm password do not match."
      );
      return;
    }

    setForgotLoading(true);
    setForgotError(null);
    try {
      const res = await apiClient.post("/auth/reset-password", {
        email: forgotEmail.trim(),
        code: cleanCode,
        new_password: forgotNewPassword,
      });

      const data = res.data;
      setAuth(data.access_token, {
        id: data.user_id,
        restaurant_id: data.restaurant_id,
        role: data.role,
        is_active: true,
        is_verified: true,
        profile: {
          id: data.user_id,
          display_name: data.display_name || "Staff Member",
          preferred_language: data.preferred_language || "en",
          push_notifications_enabled: true,
        },
      });

      setForgotSuccess(
        isUrdu
          ? "پاس ورڈ کامیابی سے تبدیل ہو گیا! لاگ ان ہو رہے ہیں..."
          : "Password reset successful! Logging you in..."
      );

      setTimeout(() => {
        setIsForgotModalOpen(false);
        handleRoleRedirect(data.role);
      }, 900);
    } catch (err: any) {
      setForgotError(err.message || "Failed to reset password. Please verify the code.");
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-dark flex flex-col justify-between p-4 sm:p-6 lg:p-8 selection:bg-brand-500 selection:text-white">
      {/* Top Header */}
      <header className="flex items-center justify-between max-w-5xl mx-auto w-full mb-6">
        <Link
          href="/"
          className="text-base font-extrabold text-white tracking-tight flex items-center gap-2.5 hover:opacity-90 transition-opacity"
        >
          <span className="w-8 h-8 rounded-xl bg-brand-500 flex items-center justify-center text-white shadow-lg shadow-brand-500/25 text-sm font-black">
            M
          </span>
          <span className="text-lg font-black tracking-tight">MezFlow</span>
        </Link>
        <div className="flex items-center gap-3">
          <LanguageToggle />
          <Link
            href="/signup"
            className="text-xs font-bold text-white hover:text-white px-3.5 py-1.5 rounded-xl border border-surface-border bg-surface-card hover:bg-surface-border/50 transition-colors shadow-sm"
          >
            {isUrdu ? "نیا ریستورانٹ رجسٹر کریں" : "Register Restaurant"}
          </Link>
        </div>
      </header>

      {/* Main SaaS Sign In Card */}
      <main className="max-w-md mx-auto w-full">
        <div className="bg-surface-card border border-surface-border rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden backdrop-blur-xl">
          {/* Subtle Ambient Radial Glow */}
          <div className="absolute top-0 right-0 w-60 h-60 bg-brand-500/10 rounded-full blur-3xl pointer-events-none -mr-16 -mt-16" />
          <div className="absolute bottom-0 left-0 w-60 h-60 bg-purple-500/5 rounded-full blur-3xl pointer-events-none -ml-16 -mb-16" />

          {/* Heading */}
          <div className="text-center mb-6 relative">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isUrdu ? "آپریشنز پورٹل" : "Restaurant Operations Portal"}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {isUrdu ? "خوش آمدید" : "Welcome Back"}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1.5">
              {isUrdu
                ? "اپنے ٹیبلز، کچن کیو اور آرڈرز کے انتظام کے لیے لاگ ان کریں"
                : "Sign in to manage your tables, kitchen queue, and orders."}
            </p>
          </div>

          {/* Alerts */}
          {error && (
            <div className="mb-4 p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2.5 animate-in fade-in duration-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2.5 animate-in fade-in duration-200">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Continue with Google SSO (Method 2) */}
          <div className="mb-5">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={googleLoading || loading}
              className="w-full bg-white hover:bg-slate-100 disabled:opacity-50 text-slate-800 font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2.5 transition-all shadow-md active:scale-[0.99] border border-slate-200"
            >
              {googleLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-slate-600" />
              ) : (
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
              )}
              <span>{isUrdu ? "گوگل کے ساتھ جاری رکھیں" : "Continue with Google"}</span>
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3 mt-4 mb-2">
              <div className="h-px bg-surface-border flex-1" />
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                {isUrdu ? "یا کاروباری ای میل کے ذریعے" : "or with business email"}
              </span>
              <div className="h-px bg-surface-border flex-1" />
            </div>
          </div>

          {/* Clean SaaS Sign In Form */}
          <form onSubmit={handleLogin} className="space-y-4 relative">
            {/* Business Email */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {isUrdu ? "ای میل ایڈریس" : "Business Email"}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="manager@restaurant.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-surface-dark border border-surface-border rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all"
                />
              </div>
            </div>

            {/* Password with Eye Toggle */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-slate-300">
                  {isUrdu ? "پاس ورڈ" : "Password"}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(email.trim());
                    setForgotStep("email");
                    setForgotError(null);
                    setForgotSuccess(null);
                    setForgotCode("");
                    setForgotNewPassword("");
                    setForgotConfirmPassword("");
                    setIsForgotModalOpen(true);
                  }}
                  className="text-[11px] text-brand-400 hover:text-brand-300 font-semibold transition-colors"
                >
                  {isUrdu ? "پاس ورڈ بھول گئے؟" : "Forgot password?"}
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-surface-dark border border-surface-border rounded-xl pl-10 pr-10 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-slate-400 hover:text-slate-300 select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-surface-border bg-surface-dark text-brand-500 focus:ring-0 focus:ring-offset-0 w-3.5 h-3.5"
                />
                <span>{isUrdu ? "مجھے یاد رکھیں" : "Remember this device"}</span>
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-lg shadow-brand-500/25 active:scale-[0.99]"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    {isUrdu ? "توثیق جاری ہے..." : "Authenticating..."}
                  </span>
                </>
              ) : (
                <>
                  <span>{isUrdu ? "سائن ان کریں" : "Sign In to Workspace"}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Saved Real Profiles on this device */}
          {savedProfiles.length > 0 && (
            <div className="mt-5 pt-4 border-t border-surface-border">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  {isUrdu ? "محفوظ شدہ پروفائلز" : "Saved Profiles on Device"}
                </span>
                <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Real Accounts</span>
                </span>
              </div>
              <div className="space-y-1.5">
                {savedProfiles.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectSavedProfile(p.email)}
                    className="w-full flex items-center justify-between p-2 rounded-xl bg-surface-dark/70 hover:bg-surface-dark border border-surface-border/60 hover:border-brand-500/40 transition-all text-left group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-brand-500/20 text-brand-400 font-black text-xs flex items-center justify-center shrink-0 group-hover:bg-brand-500 group-hover:text-white transition-colors">
                        {p.displayName ? p.displayName[0].toUpperCase() : p.email[0].toUpperCase()}
                      </div>
                      <div className="truncate">
                        <div className="text-xs font-bold text-white group-hover:text-brand-300 transition-colors truncate">
                          {p.displayName || p.email}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {p.email} • <span className="capitalize text-slate-300 font-medium">{p.role.replace("_", " ")}</span>
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Bottom Security Info */}
          <div className="mt-5 pt-3 border-t border-surface-border/60 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
            <Lock className="w-3 h-3 text-slate-400" />
            <span>{isUrdu ? "محفوظ تصدیق شدہ سائن ان" : "Secure multi-tenant workspace login"}</span>
          </div>

          {/* Bottom Link to Register */}
          <div className="text-center mt-4">
            <p className="text-xs text-slate-400">
              {isUrdu ? "نیا ریستورانٹ شروع کرنا چاہتے ہیں؟" : "New to MezFlow?"}{" "}
              <Link
                href="/signup"
                className="text-brand-400 hover:text-brand-300 font-bold ml-1 transition-colors"
              >
                {isUrdu ? "یہاں رجسٹر کریں" : "Create a restaurant workspace →"}
              </Link>
            </p>
          </div>
        </div>
      </main>

      {/* MODAL: FORGOT & RESET PASSWORD */}
      {isForgotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-surface-card border border-surface-border rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-surface-border">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-brand-500/10 text-brand-400 flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {isUrdu ? "پاس ورڈ ری سیٹ کریں" : "Reset Workspace Password"}
                  </h3>
                  <span className="text-[10px] text-slate-400">
                    {forgotStep === "email"
                      ? isUrdu
                        ? "مرحلہ 1: اپنا رجسٹرڈ ای میل درج کریں"
                        : "Step 1 of 2: Enter registered business email"
                      : isUrdu
                      ? "مرحلہ 2: 6 ہندسوں کا کوڈ اور نیا پاس ورڈ درج کریں"
                      : "Step 2 of 2: Enter 6-digit OTP & new password"}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsForgotModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Delivery Notice */}
            <div className="mb-4 p-3 rounded-2xl bg-brand-500/10 border border-brand-500/20 text-brand-300 text-xs flex items-start gap-2.5">
              <Mail className="w-4 h-4 shrink-0 text-brand-400 mt-0.5" />
              <div className="text-[11px] leading-relaxed">
                <span className="font-bold text-white block mb-0.5">
                  {isUrdu ? "محفوظ او ٹی پی کی فراہمی:" : "Secure OTP Delivery:"}
                </span>
                {isUrdu
                  ? "آپ کا 6 ہندسوں کا تصدیقی کوڈ ایس ایم ٹی پی ای میل پر بھیجا جائے گا (اور لوکل ڈویلپمنٹ کے دوران کنسول میں بھی آئے گا)۔"
                  : "Your 6-digit verification code is securely dispatched to your email address (with terminal console backup during local development)."}
              </div>
            </div>

            {/* Alerts */}
            {forgotError && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{forgotError}</span>
              </div>
            )}

            {forgotSuccess && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                <span>{forgotSuccess}</span>
              </div>
            )}

            {/* STEP 1: ENTER EMAIL */}
            {forgotStep === "email" ? (
              <form onSubmit={handleRequestResetCode} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    {isUrdu ? "اکاؤنٹ ای میل ایڈریس *" : "Account Email Address *"}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      placeholder="manager@restaurant.com"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      className="w-full bg-surface-dark border border-surface-border rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsForgotModalOpen(false)}
                    className="px-4 py-2 rounded-xl glass-panel text-slate-400 hover:text-white text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="px-5 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-brand-500/25"
                  >
                    {forgotLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ArrowRight className="w-3.5 h-3.5" />
                    )}
                    <span>Send Reset Code ➔</span>
                  </button>
                </div>
              </form>
            ) : (
              /* STEP 2: ENTER OTP & NEW PASSWORD */
              <form onSubmit={handleResetPassword} className="space-y-3.5">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-slate-300">
                      {isUrdu
                        ? "6 ہندسوں کا تصدیقی کوڈ (ای میل یا ٹرمینل) *"
                        : "6-Digit Verification Code (Check Email / Terminal) *"}
                    </label>
                    <button
                      type="button"
                      onClick={() => setForgotStep("email")}
                      className="text-[10px] text-slate-400 hover:text-white underline"
                    >
                      Change Email
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="123456"
                    value={forgotCode}
                    onChange={(e) => setForgotCode(e.target.value.replace(/\D/g, ""))}
                    className="w-full bg-surface-dark border border-surface-border rounded-xl px-4 py-2 text-center text-lg font-mono tracking-widest text-white placeholder-slate-600 focus:outline-none focus:border-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    {isUrdu ? "نیا پاس ورڈ (کم از کم 6 حروف) *" : "New Password (min 6 chars) *"}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showForgotNewPassword ? "text" : "password"}
                      required
                      minLength={6}
                      placeholder="••••••••"
                      value={forgotNewPassword}
                      onChange={(e) => setForgotNewPassword(e.target.value)}
                      className="w-full bg-surface-dark border border-surface-border rounded-xl pl-10 pr-10 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowForgotNewPassword(!showForgotNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      {showForgotNewPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    {isUrdu ? "نئے پاس ورڈ کی تصدیق کریں *" : "Confirm New Password *"}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showForgotNewPassword ? "text" : "password"}
                      required
                      minLength={6}
                      placeholder="••••••••"
                      value={forgotConfirmPassword}
                      onChange={(e) => setForgotConfirmPassword(e.target.value)}
                      className="w-full bg-surface-dark border border-surface-border rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-500"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsForgotModalOpen(false)}
                    className="px-4 py-2 rounded-xl glass-panel text-slate-400 hover:text-white text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="px-5 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-brand-500/25"
                  >
                    {forgotLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>Reset Password & Sign In</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="text-center text-slate-500 text-[11px] py-4">
        © {new Date().getFullYear()} MezFlow Hospitality Operations Platform • Multi-Tenant Enterprise Real-Time SaaS
      </footer>
    </div>
  );
}
