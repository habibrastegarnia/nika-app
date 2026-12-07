"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { X } from "lucide-react";

type OverlayState = { title: string; content: ReactNode } | null;
type OverlayContextValue = {
  openOverlay: (title: string, content: ReactNode) => void;
  closeOverlay: () => void;
};

const OverlayContext = createContext<OverlayContextValue | null>(null);

export function useOverlay() {
  const value = useContext(OverlayContext);
  if (!value) throw new Error("useOverlay must be used inside OverlayProvider");
  return value;
}

export function OverlayProvider({ children }: { children: ReactNode }) {
  const [overlay, setOverlay] = useState<OverlayState>(null);
  const closeOverlay = useCallback(() => setOverlay(null), []);
  const openOverlay = useCallback(
    (title: string, content: ReactNode) => setOverlay({ title, content }),
    [],
  );

  useEffect(() => {
    if (!overlay) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeOverlay();
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [overlay, closeOverlay]);

  return (
    <OverlayContext.Provider value={{ openOverlay, closeOverlay }}>
      {children}
      {overlay && (
        <div className="nika-overlay-backdrop" onMouseDown={closeOverlay}>
          <section
            className="nika-overlay"
            role="dialog"
            aria-modal="true"
            aria-label={overlay.title}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <header className="nika-overlay-head">
              <h2>{overlay.title}</h2>
              <button
                type="button"
                className="nika-overlay-close"
                aria-label="بستن پنجره"
                onClick={closeOverlay}
              >
                <X size={19} />
              </button>
            </header>
            <div className="nika-overlay-content">{overlay.content}</div>
          </section>
        </div>
      )}
    </OverlayContext.Provider>
  );
}
