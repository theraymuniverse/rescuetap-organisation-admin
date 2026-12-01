"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Icon, type IconName } from "../icons";

function useModalBehaviour(open: boolean, onClose: () => void) {
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const first = panel.current?.querySelector<HTMLElement>(
      "input, select, textarea, button:not([data-close]), a[href]",
    );
    (first ?? panel.current)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [open]);

  return panel;
}

/** Right-hand slide-over panel used for forms and detail views. */
export function Drawer({
  open,
  onClose,
  title,
  width = 520,
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  width?: number;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  const panel = useModalBehaviour(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/45">
      <button type="button" data-close aria-label="Close panel" tabIndex={-1} onClick={onClose} className="flex-1 cursor-default" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        className="flex h-full w-full flex-col bg-white shadow-[-24px_0_48px_-24px_rgba(16,24,40,0.35)] outline-none [animation:din_.22s_ease-out]"
        style={{ maxWidth: width }}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-6 py-5">
          <h2 id={id} className="m-0 font-display text-[19px] font-semibold">
            {title}
          </h2>
          <button type="button" data-close className="btn btn-g size-[34px] !rounded-[10px] !p-0" onClick={onClose} aria-label="Close">
            <Icon name="x" size={16} />
          </button>
        </div>
        <div className="flex flex-1 flex-col gap-[18px] overflow-y-auto px-6 py-[22px]">{children}</div>
        {footer && <div className="flex flex-wrap justify-between gap-2.5 border-t border-line px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

/** Centered confirmation dialog for destructive or important actions. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  body,
  confirmLabel,
  cancelLabel = "Cancel",
  icon = "xCircle",
  tone = "danger",
  busy = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  body: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  icon?: IconName | null;
  tone?: "danger" | "ok";
  busy?: boolean;
  children?: ReactNode;
}) {
  const id = useId();
  const panel = useModalBehaviour(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center bg-ink/45 p-4">
      <div
        ref={panel}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={id}
        tabIndex={-1}
        className="toast-in flex w-full max-w-[460px] flex-col gap-4 rounded-[20px] bg-white p-6 outline-none"
      >
        {icon && (
          <span
            className={`flex size-12 items-center justify-center rounded-[14px] ${
              tone === "ok" ? "bg-ok-soft text-ok-ink" : "bg-danger-soft text-danger-ink"
            }`}
          >
            <Icon name={icon} size={22} />
          </span>
        )}
        <div className="flex flex-col gap-1.5">
          <h2 id={id} className="m-0 font-display text-[19px] font-semibold">
            {title}
          </h2>
          <p className="m-0 text-sm leading-normal text-muted">{body}</p>
        </div>
        {children}
        <div className="flex justify-end gap-2.5">
          <button type="button" className="btn btn-g" onClick={onClose}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn ${tone === "ok" ? "btn-ok" : "bg-danger-ink text-white hover:bg-[#912018]"}`}
            onClick={onConfirm}
            disabled={busy}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
