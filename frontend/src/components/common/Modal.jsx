import { X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

function Modal({ isOpen, onClose, title, children, size = "md" }) {
  const reduceMotion = useReducedMotion();

  const sizes = {
    sm: "max-w-sm",
    md: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl",
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="modal-layer"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.18 }}
          onKeyDown={(event) => {
            if (event.key === "Escape") onClose?.();
          }}
        >
          <button type="button" className="modal-backdrop" onClick={onClose} aria-label="Close dialog" />
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`modal-panel ${sizes[size] || sizes.md}`}
            initial={reduceMotion ? false : { opacity: 0, y: 8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: 5, scale: 0.99 }}
            transition={{ duration: reduceMotion ? 0 : 0.22, ease: "easeOut" }}
          >
            <div className="modal-heading">
              <h2>{title}</h2>
              <button type="button" onClick={onClose} className="icon-button" aria-label="Close">
                <X size={19} />
              </button>
            </div>
            <div className="modal-content">{children}</div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default Modal;
