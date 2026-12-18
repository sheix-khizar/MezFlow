"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  TrendingUp,
  UtensilsCrossed,
  QrCode,
  ChevronRight,
  ChefHat,
  ExternalLink,
  Users,
  DollarSign,
  Settings,
  LogOut,
} from "lucide-react";
import { useAuthStore } from "@/lib/authStore";

export type AdminTabKey =
  | "overview"
  | "menu"
  | "tables"
  | "staff"
  | "reports"
  | "settings";

interface AdminSidebarProps {
  activeTab: AdminTabKey;
  restaurantName?: string;
  onSelectTab?: (tab: AdminTabKey) => void;
}

export function AdminSidebar({
  activeTab,
  restaurantName,
  onSelectTab,
}: AdminSidebarProps) {
  const router = useRouter();
  const { user, logout } = useAuthStore();

  const handleTabClick = (tab: AdminTabKey) => {
    if (onSelectTab) {
      onSelectTab(tab);
    } else {
      router.push(tab === "overview" ? "/admin" : `/admin?tab=${tab}`);
    }
  };

  const handleSignOut = () => {
    logout();
    router.push("/login");
  };

  return (
    <aside className="w-64 border-r border-surface-border bg-surface-card/40 hidden md:flex flex-col justify-between p-5 shrink-0 print:hidden">
      <div>
        {/* Brand */}
        <div className="flex items-center gap-2.5 mb-8 px-2">
          <div className="w-9 h-9 rounded-xl bg-brand-500 flex items-center justify-center shadow-lg shadow-brand-500/25">
            <LayoutDashboard className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-extrabold text-base tracking-tight text-white block leading-none truncate max-w-[160px]">
              {restaurantName || "MezFlow"}
            </span>
            <span className="text-[10px] text-brand-400 font-bold uppercase tracking-wider">
              Manager Console
            </span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5 text-sm">
          <button
            type="button"
            onClick={() => handleTabClick("overview")}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium transition-all ${
              activeTab === "overview"
                ? "bg-brand-500 text-white shadow-lg shadow-brand-500/25 font-bold"
                : "text-slate-400 hover:text-white hover:bg-surface-card"
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Operations Hub</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabClick("menu")}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium transition-all ${
              activeTab === "menu"
                ? "bg-brand-500 text-white shadow-lg shadow-brand-500/25 font-bold"
                : "text-slate-400 hover:text-white hover:bg-surface-card"
            }`}
          >
            <UtensilsCrossed className="w-4 h-4" />
            <span>Menu Management</span>
          </button>

          <Link
            href="/admin/tables"
            className={`flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors font-medium ${
              activeTab === "tables"
                ? "bg-brand-500 text-white shadow-lg shadow-brand-500/25 font-bold"
                : "text-slate-400 hover:text-white hover:bg-surface-card"
            }`}
          >
            <div className="flex items-center gap-3">
              <QrCode
                className={`w-4 h-4 ${
                  activeTab === "tables" ? "text-white" : "text-brand-400"
                }`}
              />
              <span>Tables & QR Codes</span>
            </div>
            <ChevronRight
              className={`w-3.5 h-3.5 ${
                activeTab === "tables" ? "text-white/80" : "text-slate-500"
              }`}
            />
          </Link>

          <Link
            href="/kds"
            target="_blank"
            className="flex items-center justify-between px-3 py-2.5 rounded-xl text-brand-400 hover:text-white hover:bg-brand-500/10 transition-colors font-semibold"
          >
            <div className="flex items-center gap-3">
              <ChefHat className="w-4 h-4" />
              <span>Kitchen Display (KDS)</span>
            </div>
            <ExternalLink className="w-3 h-3 text-brand-400" />
          </Link>

          <button
            type="button"
            onClick={() => handleTabClick("staff")}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium transition-all ${
              activeTab === "staff"
                ? "bg-brand-500 text-white shadow-lg shadow-brand-500/25 font-bold"
                : "text-slate-400 hover:text-white hover:bg-surface-card"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Staff Roles & RBAC</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabClick("reports")}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium transition-all ${
              activeTab === "reports"
                ? "bg-brand-500 text-white shadow-lg shadow-brand-500/25 font-bold"
                : "text-slate-400 hover:text-white hover:bg-surface-card"
            }`}
          >
            <DollarSign className="w-4 h-4" />
            <span>Shift Performance</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabClick("settings")}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium transition-all ${
              activeTab === "settings"
                ? "bg-brand-500 text-white shadow-lg shadow-brand-500/25 font-bold"
                : "text-slate-400 hover:text-white hover:bg-surface-card"
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>Restaurant & Profile</span>
          </button>
        </nav>
      </div>

      {/* Manager User Info & Sign Out */}
      <div className="pt-6 border-t border-surface-border">
        <button
          type="button"
          onClick={() => handleTabClick("settings")}
          className="w-full flex items-center justify-between mb-4 p-2 -mx-2 rounded-xl hover:bg-surface-card transition-colors text-left"
          title="Edit Profile & Restaurant Settings"
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="w-8 h-8 rounded-full bg-brand-500/20 text-brand-400 flex items-center justify-center font-bold text-xs shrink-0">
              {user?.profile?.display_name?.charAt(0) || "M"}
            </div>
            <div className="truncate">
              <div className="text-xs font-bold text-white truncate">
                {user?.profile?.display_name || "Manager"}
              </div>
              <div className="text-[10px] text-brand-400 font-medium capitalize">
                {user?.role || "Manager"} • Edit Profile
              </div>
            </div>
          </div>
          <Settings className="w-3.5 h-3.5 text-slate-500 shrink-0" />
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSignOut}
            className="flex-1 py-2 px-3 rounded-xl glass-panel text-xs text-rose-400 hover:bg-rose-500/10 font-semibold flex items-center justify-center gap-1.5 transition-colors border border-rose-500/20"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>

          <Link
            href="/"
            className="py-2 px-3 rounded-xl glass-panel text-xs text-slate-400 hover:text-white font-medium flex items-center justify-center transition-colors"
            title="Home"
          >
            Home
          </Link>
        </div>
      </div>
    </aside>
  );
}
