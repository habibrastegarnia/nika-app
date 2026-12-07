"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { ArrowRight, X } from "lucide-react";

type OverlayEntry = { title: string; content: ReactNode };
type OverlayContextValue = {
  openOverlay: (title: string, content: ReactNode) => void;
  closeOverlay: () => void;
  closeAllOverlays: () => void;
};

const OverlayContext = createContext<OverlayContextValue | null>(null);

export function useOverlay() {
  const value = useContext(OverlayContext);
  if (!value) throw new Error("useOverlay must be used inside OverlayProvider");
  return value;
}

export function OverlayProvider({ children }: { children: ReactNode }) {
  const [stack, setStack] = useState<OverlayEntry[]>([]);
  const closeOverlay = useCallback(() => {
    setStack((current) => current.slice(0, -1));
  }, []);
  const closeAllOverlays = useCallback(() => setStack([]), []);
  const openOverlay = useCallback((title: string, content: ReactNode) => {
    setStack((current) => [...current, { title, content }]);
  }, []);
  const overlay = stack[stack.length - 1] ?? null;

  useEffect(() => {
    if (!overlay) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeOverlay();
      }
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
    <OverlayContext.Provider value={{ openOverlay, closeOverlay, closeAllOverlays }}>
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
              <div className="nika-overlay-heading">
                {stack.length > 1 && (
                  <button
                    type="button"
                    className="nika-overlay-back"
                    aria-label="بازگشت به پنجره قبل"
                    onClick={closeOverlay}
                  >
                    <ArrowRight size={18} />
                  </button>
                )}
                <h2>{overlay.title}</h2>
              </div>
              <button
                type="button"
                className="nika-overlay-close"
                aria-label="بستن پنجره"
                onClick={closeAllOverlays}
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
