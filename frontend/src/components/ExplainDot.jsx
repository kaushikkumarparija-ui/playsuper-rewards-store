import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { useEconomy } from "@/context/EconomyContext";
import { EXPLAIN } from "@/data/explain";

// Mobile / touch heuristic: coarse pointer (phones, most tablets) OR narrow width.
// Recomputed on breakpoint change so the same session can flip between modes
// if a reviewer resizes the browser.
function useIsMobile() {
  const [m, setM] = useState(() => {
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia?.("(pointer: coarse)").matches ||
      window.innerWidth < 640
    );
  });
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(pointer: coarse), (max-width: 639px)");
    const on = () => setM(mq.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);
  return m;
}

export function ExplainDot({ id, offset }) {
  const { state } = useEconomy();
  const isMobile = useIsMobile();
  const dotRef = useRef(null);
  const closeTimer = useRef(null);
  const [open, setOpen] = useState(false);
  const [rect, setRect] = useState(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  if (!state.explainMode) return null;
  const copy = EXPLAIN[id];
  if (!copy) return null;

  const openIt = () => {
    clearTimeout(closeTimer.current);
    const r = dotRef.current?.getBoundingClientRect();
    if (r) setRect(r);
    setOpen(true);
  };
  const closeSoon = () => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(false), 140);
  };
  const cancelClose = () => clearTimeout(closeTimer.current);

  const onDotClick = (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (open) {
      setOpen(false);
      return;
    }
    openIt();
  };

  const dotProps = isMobile
    ? { onClick: onDotClick }
    : {
        onClick: onDotClick,
        onMouseEnter: openIt,
        onMouseLeave: closeSoon,
        onFocus: openIt,
        onBlur: closeSoon,
      };

  const body = (
    <>
      <div className="tt-explain-row">
        <div className="tt-explain-label">WHAT</div>
        <div className="tt-explain-body">{copy.what}</div>
      </div>
      <div className="tt-explain-row">
        <div className="tt-explain-label">WHY</div>
        <div className="tt-explain-body">{copy.why}</div>
      </div>
      <div className="tt-explain-row">
        <div className="tt-explain-label">VALUE</div>
        <div className="tt-explain-body">{copy.value}</div>
      </div>
    </>
  );

  // Portal renders under document.body, so the [data-skin=...] cascade on
  // .tt-root is lost — we have to tag the card explicitly.
  const skinClass = `tt-explain-skin-${state.gameSkin}`;

  return (
    <>
      <span
        ref={dotRef}
        className="tt-explain-dot"
        data-testid={`explain-dot-${id}`}
        style={
          offset ? { transform: `translate(${offset.x}px, ${offset.y}px)` } : undefined
        }
        aria-label="Explain this decision"
        role="button"
        tabIndex={0}
        {...dotProps}
      />
      {createPortal(
        <AnimatePresence>
          {open &&
            (isMobile ? (
              <motion.div
                key="sheet-backdrop"
                className={`tt-explain-sheet-backdrop ${skinClass}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                onClick={() => setOpen(false)}
                data-testid={`explain-sheet-backdrop-${id}`}
              >
                <motion.div
                  className="tt-explain-sheet"
                  initial={{ y: "100%" }}
                  animate={{ y: 0 }}
                  exit={{ y: "100%" }}
                  transition={{ type: "spring", damping: 34, stiffness: 340 }}
                  onClick={(e) => e.stopPropagation()}
                  data-testid={`explain-card-${id}`}
                >
                  <div className="tt-explain-sheet-grip" />
                  {body}
                  <button
                    type="button"
                    className="tt-explain-sheet-close"
                    onClick={() => setOpen(false)}
                    data-testid={`explain-close-${id}`}
                  >
                    Got it
                  </button>
                </motion.div>
              </motion.div>
            ) : (
              <motion.div
                key="card"
                className={`tt-explain-card ${skinClass}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.15 }}
                onMouseEnter={cancelClose}
                onMouseLeave={closeSoon}
                style={
                  rect
                    ? {
                        position: "fixed",
                        top: Math.min(
                          window.innerHeight - 240,
                          rect.bottom + 10
                        ),
                        left: Math.max(
                          12,
                          Math.min(window.innerWidth - 312, rect.left - 140)
                        ),
                      }
                    : undefined
                }
                data-testid={`explain-card-${id}`}
              >
                {body}
              </motion.div>
            ))}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
