import React from "react";

// ─────────────────────────────────────────────────────────────
// Simple page-number pagination bar. Backend already returns
// { page, pages, total } from Phase 1/3 (getPlacedStudents,
// getJobDrives, getAtssRoster) — this just surfaces it in the UI,
// which was previously ignored by the frontend (always fetching
// page 1 only).
// ─────────────────────────────────────────────────────────────
function Pagination({ page, pages, total, onPageChange }) {
  if (!pages || pages <= 1) return null;

  const goTo = (p) => {
    if (p < 1 || p > pages || p === page) return;
    onPageChange(p);
  };

  // Show a compact window of page numbers around the current page.
  const windowSize = 2;
  const start = Math.max(1, page - windowSize);
  const end = Math.min(pages, page + windowSize);
  const pageNumbers = [];
  for (let p = start; p <= end; p++) pageNumbers.push(p);

  return (
    <div className="placement-pagination">
      <span className="placement-pagination-info">
        {total} total • Page {page} of {pages}
      </span>
      <div className="placement-pagination-controls">
        <button className="placement-btn secondary" disabled={page <= 1} onClick={() => goTo(page - 1)}>
          Prev
        </button>
        {start > 1 && (
          <>
            <button className="placement-btn secondary" onClick={() => goTo(1)}>
              1
            </button>
            {start > 2 && <span className="placement-pagination-ellipsis">…</span>}
          </>
        )}
        {pageNumbers.map((p) => (
          <button
            key={p}
            className={`placement-btn ${p === page ? "" : "secondary"}`}
            onClick={() => goTo(p)}
          >
            {p}
          </button>
        ))}
        {end < pages && (
          <>
            {end < pages - 1 && <span className="placement-pagination-ellipsis">…</span>}
            <button className="placement-btn secondary" onClick={() => goTo(pages)}>
              {pages}
            </button>
          </>
        )}
        <button className="placement-btn secondary" disabled={page >= pages} onClick={() => goTo(page + 1)}>
          Next
        </button>
      </div>
    </div>
  );
}

export default Pagination;
