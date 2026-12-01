"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "../icons";
import type { ToastTone } from "@/lib/types";

interface ToastData {
  id: number;
  title: string;
  body?: string;
  tone: ToastTone;
}

const TONE_BG: Record<ToastTone, string> = {
  ok: "#12B76A",
  warn: "#F5A30B",
  danger: "#DE2A32",
  neutral: "#475467",
};

type ShowToast = (title: string, body?: string, tone?: ToastTone) => void;

const ToastContext = createContext<ShowToast>(() => {});

export function useToast(): ShowToast {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastData | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback<ShowToast>((title, body, tone = "ok") => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ id: Date.now(), title, body, tone });
    timer.current = setTimeout(() => setToast(null), 4500);
  }, []);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed right-4 bottom-4 z-[70] sm:right-6 sm:bottom-6">
        {toast && (
          <div
            key={toast.id}
            className="toast-in pointer-events-auto flex max-w-[380px] items-start gap-3 rounded-[14px] bg-ink px-4 py-3.5 text-white shadow-[0_16px_32px_-12px_rgba(16,24,40,0.45)]"
          >
            <span
              className="flex size-[22px] flex-none items-center justify-center rounded-full"
              style={{ background: TONE_BG[toast.tone] }}
            >
              <Icon name="check" size={12} strokeWidth={3.2} />
            </span>
            <span className="flex flex-1 flex-col gap-0.5">
              <span className="text-sm font-bold">{toast.title}</span>
              {toast.body && <span className="text-[13px] text-line-3">{toast.body}</span>}
            </span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss"
              className="p-0.5 text-line-3"
            >
              <Icon name="x" size={14} strokeWidth={2.4} />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}
