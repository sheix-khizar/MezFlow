"use client";

import React, { useEffect, useRef, useState } from "react";
import { useAuth, useSignIn, useSignUp, useUser } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";
import apiClient from "@/lib/api";
import { useAuthStore } from "@/lib/authStore";

export const isClerkConfigured = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
);

function GoogleLogoIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
  );
}

interface GoogleSignInSectionProps {
  isUrdu: boolean;
  disabled?: boolean;
  onError: (msg: string | null) => void;
  onSuccess: (msg: string) => void;
  onLoadingChange: (loading: boolean) => void;
  onComplete: (role: string) => void;
}

function ClerkGoogleSignInInner({
  isUrdu,
  disabled = false,
  onError,
  onSuccess,
  onLoadingChange,
  onComplete,
}: GoogleSignInSectionProps) {
  const { setAuth } = useAuthStore();
  const { signIn, fetchStatus } = useSignIn();
  const { isSignedIn, user } = useUser();
  const [googleLoading, setGoogleLoading] = useState(false);
  const syncedUserIdRef = useRef<string | null>(null);

  const callbacksRef = useRef({
    onError,
    onSuccess,
    onLoadingChange,
    onComplete,
  });
  callbacksRef.current = { onError, onSuccess, onLoadingChange, onComplete };

  useEffect(() => {
    if (!isSignedIn || !user) return;
    if (syncedUserIdRef.current === user.id) return;
    syncedUserIdRef.current = user.id;

    let active = true;
    let completed = false;

    async function handleGoogleSSOReturn() {
      if (!user) return;
      try {
        callbacksRef.current.onLoadingChange(true);
        callbacksRef.current.onError(null);
        const userEmail = user.primaryEmailAddress?.emailAddress || "";
        const managerName = user.fullName || user.firstName || "Manager";

        const res = await apiClient.post("/auth/register-restaurant", {
          restaurant_name: "Google Workspace",
          manager_name: managerName,
          email: userEmail,
          clerk_user_id: user.id,
        });

        if (!active) return;
        completed = true;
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

        callbacksRef.current.onSuccess(
          isUrdu
            ? "گوگل کے ذریعے تصدیق کامیاب! پورٹل پر منتقل ہو رہے ہیں..."
            : "Google authentication verified! Directing to your workspace..."
        );

        setTimeout(() => {
          callbacksRef.current.onComplete(data.role);
        }, 400);
      } catch (err: any) {
        syncedUserIdRef.current = null;
        if (active) {
          callbacksRef.current.onError(
            err.message ||
              (isUrdu
                ? "گوگل سائن ان مکمل نہیں ہو سکا۔ براہ کرم دوبارہ کوشش کریں۔"
                : "Failed to complete Google Sign-In.")
          );
        }
      } finally {
        if (active) callbacksRef.current.onLoadingChange(false);
      }
    }

    handleGoogleSSOReturn();

    return () => {
      active = false;
      if (!completed) {
        syncedUserIdRef.current = null;
      }
    };
  }, [isSignedIn, user, isUrdu, setAuth]);

  const handleGoogleSignIn = async () => {
    if (!signIn || fetchStatus === "fetching") return;
    setGoogleLoading(true);
    onError(null);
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
        onError(
          ssoError.longMessage ||
            ssoError.message ||
            (isUrdu
              ? "گوگل سائن ان شروع کرنے میں ناکامی۔"
              : "Failed to initiate Google Sign-In.")
        );
      }
    } catch (err: any) {
      setGoogleLoading(false);
      onError(
        err.errors?.[0]?.message ||
          err.message ||
          (isUrdu
            ? "گوگل سائن ان شروع کرنے میں ناکامی۔"
            : "Failed to initiate Google Sign-In.")
      );
    }
  };

  return (
    <div className="mb-5">
      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={googleLoading || disabled}
        className="w-full bg-white hover:bg-slate-100 disabled:opacity-50 text-slate-800 font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2.5 transition-all shadow-md active:scale-[0.99] border border-slate-200"
      >
        {googleLoading ? (
          <Loader2 className="w-4 h-4 animate-spin text-slate-600" />
        ) : (
          <GoogleLogoIcon />
        )}
        <span>{isUrdu ? "گوگل کے ساتھ جاری رکھیں" : "Continue with Google"}</span>
      </button>

      <div className="flex items-center gap-3 mt-4 mb-2">
        <div className="h-px bg-surface-border flex-1" />
        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
          {isUrdu ? "یا کاروباری ای میل کے ذریعے" : "or with business email"}
        </span>
        <div className="h-px bg-surface-border flex-1" />
      </div>
    </div>
  );
}

/**
 * Renders Google Sign-In only when Clerk publishable key is configured in the environment.
 * Prevents prerender errors during builds without NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.
 */
export function GoogleSignInSection(props: GoogleSignInSectionProps) {
  if (!isClerkConfigured) return null;
  return <ClerkGoogleSignInInner {...props} />;
}

interface GoogleSignUpSectionProps {
  isUrdu: boolean;
  draft: {
    restaurant_name: string;
    manager_name: string;
    currency: string;
    phone?: string;
    address?: string;
  };
  onError: (msg: string | null) => void;
  onLoadingChange: (loading: boolean) => void;
  onComplete: (needsSetup?: boolean) => void;
}

function ClerkGoogleSignUpInner({
  isUrdu,
  draft,
  onError,
  onLoadingChange,
  onComplete,
}: GoogleSignUpSectionProps) {
  const { setAuth } = useAuthStore();
  const { signUp, fetchStatus } = useSignUp();
  const { isSignedIn } = useAuth();
  const { user } = useUser();
  const syncedUserIdRef = useRef<string | null>(null);

  const callbacksRef = useRef({ onError, onLoadingChange, onComplete });
  callbacksRef.current = { onError, onLoadingChange, onComplete };

  useEffect(() => {
    if (!isSignedIn || !user) return;
    if (syncedUserIdRef.current === user.id) return;
    syncedUserIdRef.current = user.id;

    let active = true;
    let completed = false;

    async function handleSSOReturn() {
      if (!user) return;
      const stored =
        typeof window !== "undefined"
          ? sessionStorage.getItem("mezflow_restaurant_draft")
          : null;
      const savedDraft = stored ? JSON.parse(stored) : null;

      try {
        callbacksRef.current.onLoadingChange(true);
        const res = await apiClient.post("/auth/register-restaurant", {
          restaurant_name:
            savedDraft?.restaurant_name ||
            `${user.firstName || "Manager"}'s Restaurant`,
          manager_name: savedDraft?.manager_name || user.fullName || "Manager",
          email: user.primaryEmailAddress?.emailAddress || "",
          currency: savedDraft?.currency || "PKR",
          phone: savedDraft?.phone,
          address: savedDraft?.address,
          clerk_user_id: user.id,
        });

        if (!active) return;
        completed = true;
        const data = res.data;
        if (typeof window !== "undefined") {
          localStorage.setItem("mezflow_token", data.access_token);
          sessionStorage.removeItem("mezflow_restaurant_draft");
        }

        setAuth(data.access_token, {
          id: data.user_id,
          restaurant_id: data.restaurant_id,
          role: data.role,
          is_active: true,
          is_verified: true,
          profile: {
            id: data.user_id,
            display_name: data.display_name || user.fullName || "Manager",
            preferred_language: "en",
            push_notifications_enabled: true,
          },
        });

        const needsSetup =
          !savedDraft?.restaurant_name ||
          savedDraft.restaurant_name.trim().toLowerCase() === "my restaurant";
        callbacksRef.current.onComplete(needsSetup);
      } catch (e: any) {
        syncedUserIdRef.current = null;
        if (active) {
          callbacksRef.current.onError(
            e.message || "Failed to provision workspace with Google account."
          );
        }
      } finally {
        if (active) callbacksRef.current.onLoadingChange(false);
      }
    }

    handleSSOReturn();

    return () => {
      active = false;
      if (!completed) {
        syncedUserIdRef.current = null;
      }
    };
  }, [isSignedIn, user, setAuth]);

  const handleGoogleSignUp = async () => {
    if (!signUp || fetchStatus === "fetching") return;
    onError(null);
    try {
      if (typeof window !== "undefined") {
        sessionStorage.setItem("mezflow_sso_origin", "/signup");
        sessionStorage.setItem(
          "mezflow_restaurant_draft",
          JSON.stringify(draft)
        );
      }
      const { error: ssoError } = await signUp.sso({
        strategy: "oauth_google",
        redirectCallbackUrl: "/sso-callback?from=signup",
        redirectUrl: "/signup",
      });
      if (ssoError) {
        onError(
          ssoError.longMessage ||
            ssoError.message ||
            "Failed to initiate Google registration."
        );
      }
    } catch (err: any) {
      onError(
        err.errors?.[0]?.message ||
          err.message ||
          "Failed to initiate Google registration."
      );
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleGoogleSignUp}
        className="w-full mb-4 flex items-center justify-center gap-3 bg-surface-dark hover:bg-surface-border/40 text-slate-200 border border-surface-border font-semibold py-3 px-4 rounded-xl text-xs transition-all shadow-sm active:scale-[0.99]"
      >
        <GoogleLogoIcon />
        <span>
          {isUrdu ? "گوگل کے ساتھ سائن اپ کریں" : "Sign up with Google"}
        </span>
      </button>

      <div className="relative flex items-center justify-center mb-5">
        <div className="border-t border-surface-border w-full" />
        <span className="bg-surface-card px-3 text-[9px] font-medium text-slate-500 uppercase tracking-wider">
          {isUrdu ? "یا ریستورانٹ ای میل سے شروع کریں" : "email"}
        </span>
        <div className="border-t border-surface-border w-full" />
      </div>
    </>
  );
}

/**
 * Renders Google Sign-Up only when Clerk publishable key is configured in the environment.
 * Prevents prerender errors during builds without NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.
 */
export function GoogleSignUpSection(props: GoogleSignUpSectionProps) {
  if (!isClerkConfigured) return null;
  return <ClerkGoogleSignUpInner {...props} />;
}

