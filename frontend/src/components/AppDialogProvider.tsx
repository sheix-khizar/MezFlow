"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Trash2, X } from "lucide-react";

type DialogVariant = "danger" | "warning" | "success" | "info" | "error";

interface DialogOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: DialogVariant;
}

interface ActiveDialog extends DialogOptions {
  mode: "alert" | "confirm";
  resolve: (value: boolean) => void;
}

interface DialogContextValue {
  showAlert: (options: DialogOptions | string) => Promise<void>;
  showConfirm: (options: DialogOptions | string) => Promise<boolean>;
}

const DialogContext = createContext<DialogContextValue | null>(null);

export function useDialog(): DialogContextValue {
  const ctx = useContext(DialogContext);
  if (!ctx) {
    return {
      showAlert: async (opts) => {
        const msg = typeof opts === "string" ? opts : opts.message;
        if (typeof window !== "undefined") window.alert(msg);
      },
      showConfirm: async (opts) => {
        const msg = typeof opts === "string" ? opts : opts.message;
        return typeof window !== "undefined" ? window.confirm(msg) : false;
      },
    };
  }
  return ctx;
}

export function AppDialogProvider({ children }: { children: React.ReactNode }) {
  const [dialog, setDialog] = useState<ActiveDialog | null>(null);

  const showAlert = useCallback((options: DialogOptions | string) => {
    const normalized: DialogOptions =
      typeof options === "string" ? { message: options, variant: "info" } : options;
    return new Promise<void>((resolve) => {
      setDialog({
        ...normalized,
        mode: "alert",
        resolve: () => resolve(),
      });
    });
  }, []);

  const showConfirm = useCallback((options: DialogOptions | string) => {
    const normalized: DialogOptions =
      typeof options === "string" ? { message: options, variant: "warning" } : options;
    return new Promise<boolean>((resolve) => {
      setDialog({
        ...normalized,
        mode: "confirm",
        resolve,
      });
    });
  }, []);

  const handleClose = useCallback(
    (result: boolean) => {
      if (!dialog) return;
      const resolver = dialog.resolve;
      setDialog(null);
      resolver(result);
    },
    [dialog]
  );

  useEffect(() => {
    if (!dialog) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dialog, handleClose]);

  const variant: DialogVariant =
    dialog?.variant || (dialog?.mode === "confirm" ? "warning" : "info");

  const defaultTitle =
    dialog?.title ||
    (variant === "danger"
      ? "Confirm Action"
      : variant === "error"
      ? "Something Went Wrong"
      : variant === "success"
      ? "Success"
      : variant === "warning"
      ? "Please Confirm"
      : "Notice");

  const iconBoxClass =
    variant === "danger" || variant === "error"
      ? "bg-rose-500/20 text-rose-400 border-rose-500/30"
      : variant === "success"
      ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
      : variant === "warning"
      ? "bg-amber-500/20 text-amber-400 border-amber-500/30"
      : "bg-brand-500/20 text-brand-400 border-brand-500/30";

  const confirmBtnClass =
    variant === "danger" || variant === "error"
      ? "bg-rose-600 hover:bg-rose-700 shadow-rose-500/25"
      : variant === "success"
      ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/25"
      : "bg-brand-500 hover:bg-brand-600 shadow-brand-500/25";

  return (
    <DialogContext.Provider value={{ showAlert, showConfirm }}>
      {children}

      {dialog && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-150"
          onClick={() => handleClose(false)}
        >
          <div
            className="w-full max-w-md bg-surface-card border border-surface-border rounded-3xl p-6 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <button
              type="button"
              onClick={() => handleClose(false)}
              className="absolute top-4 right-4 p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-surface-dark transition-colors"
              aria-label="Close popup"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-start gap-3.5 mb-4 pr-6">
              <div
                className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${iconBoxClass}`}
              >
                {variant === "danger" ? (
                  <Trash2 className="w-5 h-5" />
                ) : variant === "error" ? (
                  <AlertCircle className="w-5 h-5" />
                ) : variant === "success" ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : variant === "warning" ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : (
                  <Info className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="text-base font-bold text-white leading-snug">
                  {defaultTitle}
                </h3>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed whitespace-pre-line">
                  {dialog.message}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-surface-border flex items-center justify-end gap-2.5">
              {dialog.mode === "confirm" && (
                <button
                  type="button"
                  onClick={() => handleClose(false)}
                  className="px-4 py-2 rounded-xl glass-panel text-slate-300 hover:text-white text-xs font-semibold transition-colors"
                >
                  {dialog.cancelText || "Cancel"}
                </button>
              )}
              <button
                type="button"
                autoFocus
                onClick={() => handleClose(true)}
                className={`px-5 py-2 rounded-xl text-white text-xs font-bold shadow-lg transition-all active:scale-95 ${confirmBtnClass}`}
              >
                {dialog.confirmText || (dialog.mode === "confirm" ? "Confirm" : "OK")}
              </button>
            </div>
          </div>
        </div>
      )}
    </DialogContext.Provider>
  );
}
