"use client";

import { useEffect, useRef } from "react";

/**
 * Ventana lateral o centrada: se cierra con Esc o tocando fuera, mantiene el
 * foco dentro y lo devuelve al botón que la abrió.
 */
export function Modal({
  label,
  onClose,
  variant = "center",
  children,
}: {
  label: string;
  onClose: () => void;
  variant?: "center" | "drawer";
  children: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    document.documentElement.classList.add("bar-locked");
    const first = box.current?.querySelector<HTMLElement>("[data-autofocus], input, button");
    first?.focus();
    return () => {
      document.documentElement.classList.remove("bar-locked");
      previous?.focus?.();
    };
  }, []);

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab") return;
    const items = box.current?.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (!items || items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const panel = (
    <div
      ref={box}
      role={variant === "center" ? "alertdialog" : "dialog"}
      aria-modal="true"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={variant === "drawer" ? "adm-drawer" : "adm-card w-[min(92vw,440px)] p-6 shadow-2xl"}
    >
      {children}
    </div>
  );

  return variant === "drawer" ? (
    <>
      <div className="adm-drawer-backdrop" onMouseDown={onClose} />
      {panel}
    </>
  ) : (
    <div
      className="adm-drawer-backdrop grid place-items-center"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {panel}
    </div>
  );
}
