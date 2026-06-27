import React from "react";

// ─────────────────────────────────────────────────────────────
// Reusable confirmation dialog — replaces window.confirm() with
// something that matches the rest of the UI instead of a jarring
// native browser popup.
//
// Usage:
//   const [confirmState, setConfirmState] = useState(null);
//   setConfirmState({
//     title: "Approve enquiry?",
//     message: "This will email the student an admission link.",
//     confirmLabel: "Approve",
//     variant: "primary", // "primary" | "danger"
//     onConfirm: () => doTheThing(),
//   });
//   ...
//   {confirmState && <ConfirmDialog {...confirmState} onCancel={() => setConfirmState(null)} />}
// ─────────────────────────────────────────────────────────────
function ConfirmDialog({
  title = "Are you sure?",
  message = "",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "primary",
  onConfirm,
  onCancel,
}) {
  const confirmStyle =
    variant === "danger"
      ? { background: "#ef4444" }
      : { background: "linear-gradient(135deg,#3b82f6,#9333ea)" };

  return (
    <div className="confirm-dialog-overlay" onClick={onCancel}>
      <div className="confirm-dialog-card" onClick={(e) => e.stopPropagation()}>
        <h5 className="fw-bold mb-2">{title}</h5>
        {message && <p className="text-muted small mb-4">{message}</p>}
        <div className="d-flex gap-2 justify-content-end">
          <button className="btn btn-sm btn-outline-secondary" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            className="btn btn-sm text-white"
            style={{ ...confirmStyle, borderRadius: "8px" }}
            onClick={() => {
              onConfirm();
              onCancel();
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
