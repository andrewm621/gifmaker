"use client";

import { Check, Info, AlertCircle, X } from "lucide-react";
import type { ToastType } from "@/lib/toast-context";

interface Props {
  message: string;
  type: ToastType;
  onDismiss: () => void;
}

const CONFIG: Record<ToastType, { icon: typeof Check; borderColor: string }> = {
  success: { icon: Check, borderColor: "border-l-success" },
  info: { icon: Info, borderColor: "border-l-accent" },
  error: { icon: AlertCircle, borderColor: "border-l-danger" },
};

export function Toast({ message, type, onDismiss }: Props) {
  const { icon: Icon, borderColor } = CONFIG[type];

  return (
    <div
      className={`flex items-center gap-2 bg-surface-1 border border-border border-l-4 ${borderColor} rounded-lg px-4 py-3 text-sm text-text-primary shadow-lg animate-toast-in`}
    >
      <Icon size={14} className="shrink-0" />
      <span className="flex-1">{message}</span>
      <button
        onClick={onDismiss}
        className="text-text-muted hover:text-text-secondary transition-colors shrink-0"
        aria-label="Dismiss"
      >
        <X size={14} />
      </button>
    </div>
  );
}
