"use client";

import { AnimatePresence, motion, useDragControls, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import { FiX } from "react-icons/fi";

type Props = {
  open: boolean;
  onClose: () => void;
  /** id of the element that labels the dialog (usually its heading). */
  labelledBy: string;
  closeLabel: string;
  children: React.ReactNode;
};

/**
 * Native <dialog> (focus trap, Esc, inert background) with framer-motion enter/exit.
 * Centered card on desktop; on phones a bottom sheet with a grab handle (swipe down to close),
 * a close button that stays visible while the content scrolls, and dvh/safe-area aware sizing.
 */
export default function DetailDialog({ open, onClose, labelledBy, closeLabel, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const reduce = useReducedMotion();
  const drag = useDragControls();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        e.preventDefault(); // let the exit animation run before closing
        onClose();
      }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none bg-transparent p-0 text-bp-fg backdrop:bg-transparent"
    >
      <AnimatePresence onExitComplete={() => ref.current?.close()}>
        {open && (
          <div className="flex h-full items-end justify-center sm:items-center sm:p-6">
            <motion.div
              aria-hidden
              className="absolute inset-0 bg-bp-fg/40 backdrop-blur-[2px]"
              onClick={onClose}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0 : 0.2 }}
            />
            <motion.div
              className="relative max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-2xl border border-bp-line bg-bp-bg pb-[env(safe-area-inset-bottom)] shadow-2xl sm:max-h-[90dvh] sm:max-w-3xl sm:rounded-2xl sm:pb-0"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: 40 }}
              transition={{ duration: reduce ? 0 : 0.28, ease: [0.2, 0.8, 0.2, 1] }}
              // Swipe down to close, started from the grab handle only so content still scrolls normally.
              drag="y"
              dragListener={false}
              dragControls={drag}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 110 || info.velocity.y > 600) onClose();
              }}
            >
              {/* Sticky, zero-height bar: handle and close button stay on screen while the sheet scrolls. */}
              <div className="sticky top-0 z-10 h-0">
                <div
                  aria-hidden
                  onPointerDown={(e) => drag.start(e)}
                  className="mx-auto flex h-6 w-20 touch-none items-center justify-center rounded-b-xl bg-bp-bg/90 backdrop-blur-sm sm:hidden"
                >
                  <span className="h-1 w-10 rounded-full bg-bp-line" />
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={closeLabel}
                  className="tap-sq absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-md border border-bp-line bg-bp-surface text-bp-muted shadow-sm hover:text-bp-fg"
                >
                  <FiX size={16} />
                </button>
              </div>
              {children}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </dialog>
  );
}
