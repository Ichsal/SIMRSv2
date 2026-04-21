"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from "lucide-react";

export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}

interface Props {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

const TOAST_CONFIG: Record<ToastType, {
  icon: React.ReactNode;
  bg: string;
  border: string;
  text: string;
  iconColor: string;
}> = {
  success: {
    icon: <CheckCircle2 className="w-4 h-4" />,
    bg: "bg-emerald-900",
    border: "border-emerald-700",
    text: "text-white",
    iconColor: "text-emerald-300",
  },
  error: {
    icon: <XCircle className="w-4 h-4" />,
    bg: "bg-red-900",
    border: "border-red-700",
    text: "text-white",
    iconColor: "text-red-300",
  },
  warning: {
    icon: <AlertTriangle className="w-4 h-4" />,
    bg: "bg-amber-900",
    border: "border-amber-700",
    text: "text-white",
    iconColor: "text-amber-300",
  },
  info: {
    icon: <Info className="w-4 h-4" />,
    bg: "bg-blue-900",
    border: "border-blue-700",
    text: "text-white",
    iconColor: "text-blue-300",
  },
};

function ToastItemComponent({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: string) => void }) {
  const [visible, setVisible] = useState(false);
  const cfg = TOAST_CONFIG[toast.type];

  useEffect(() => {
    // Delay kecil untuk trigger animasi masuk
    const t1 = setTimeout(() => setVisible(true), 10);
    const duration = toast.duration ?? 3500;
    const t2 = setTimeout(() => {
      setVisible(false);
      setTimeout(() => onDismiss(toast.id), 300);
    }, duration);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [toast.id, toast.duration, onDismiss]);

  return (
    <div
      className={`
        flex items-start gap-3 px-4 py-3 rounded-xl border shadow-2xl
        min-w-[280px] max-w-[380px] cursor-pointer select-none
        transition-all duration-300 ease-out
        ${cfg.bg} ${cfg.border} ${cfg.text}
        ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}
      `}
      onClick={() => { setVisible(false); setTimeout(() => onDismiss(toast.id), 300); }}
      role="alert"
      aria-live="polite"
    >
      {/* Icon */}
      <span className={`flex-shrink-0 mt-0.5 ${cfg.iconColor}`}>
        {cfg.icon}
      </span>

      {/* Message */}
      <p className="text-sm font-medium leading-snug flex-1">{toast.message}</p>

      {/* Dismiss */}
      <button
        onClick={(e) => { e.stopPropagation(); setVisible(false); setTimeout(() => onDismiss(toast.id), 300); }}
        className="flex-shrink-0 text-white/50 hover:text-white transition-colors mt-0.5"
        aria-label="Tutup notifikasi"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export default function ToastNotification({ toasts, onDismiss }: Props) {
  if (toasts.length === 0) return null;
  return (
    <div
      className="fixed bottom-5 right-5 z-[200] flex flex-col gap-2.5"
      aria-label="Notifikasi"
    >
      {toasts.map((t) => (
        <ToastItemComponent key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

// ── Hook helper ────────────────────────────────────────────────────────────
export function useToast() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const push = (message: string, type: ToastType = "success", duration?: number) => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { id, message, type, duration }]);
  };

  const dismiss = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return { toasts, push, dismiss };
}
