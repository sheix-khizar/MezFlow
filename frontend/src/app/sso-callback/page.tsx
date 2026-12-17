"use client";

import { useRouter } from "next/navigation";
import { HandleSSOCallback } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";

export default function SSOCallbackPage() {
  const router = useRouter();

  const resolveDestination = () => {
    if (typeof window !== "undefined") {
      const origin = sessionStorage.getItem("mezflow_sso_origin");
      if (origin === "/signup" || origin === "/login") {
        sessionStorage.removeItem("mezflow_sso_origin");
        return origin;
      }
      const from = new URLSearchParams(window.location.search).get("from");
      if (from === "signup") return "/signup";
    }
    return "/login";
  };

  return (
    <div className="min-h-screen bg-surface-dark flex flex-col items-center justify-center p-4 text-slate-300">
      <Loader2 className="w-7 h-7 text-brand-400 animate-spin mb-3" />
      <p className="text-xs font-medium text-slate-400">
        Completing Google authentication...
      </p>
      <HandleSSOCallback
        navigateToApp={({ decorateUrl }) => {
          const target = resolveDestination();
          const destination = decorateUrl(target);
          if (destination.startsWith("http")) {
            window.location.href = destination;
            return;
          }
          router.replace(destination);
        }}
        navigateToSignIn={() => {
          router.replace("/login");
        }}
        navigateToSignUp={() => {
          router.replace("/signup");
        }}
      />
    </div>
  );
}
