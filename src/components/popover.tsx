"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

/** A button with a panel under it that closes on Escape or a click outside. */
const Popover = ({
  label,
  button,
  children,
  className = "",
  panelClass = "w-80",
}: {
  label: string;
  button: (open: boolean) => ReactNode;
  children: ReactNode;
  className?: string;
  panelClass?: string;
}) => {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const out = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", esc);
    window.addEventListener("pointerdown", out);
    return () => {
      window.removeEventListener("keydown", esc);
      window.removeEventListener("pointerdown", out);
    };
  }, [open]);
  return (
    <div ref={root} className={`relative ${className}`}>
      <button type="button" aria-label={label} title={label} aria-expanded={open} onClick={() => setOpen(!open)} className={`reader-btn${open ? " on" : ""}`}>
        {button(open)}
      </button>
      {open && (
        <div role="dialog" aria-label={label} className={`reader-pop absolute right-0 top-full mt-2 z-40 ${panelClass}`}>
          {children}
        </div>
      )}
    </div>
  );
};

export default Popover;
