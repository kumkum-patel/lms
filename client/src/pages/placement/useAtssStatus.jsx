import React, { useEffect, useState } from "react";
import axios from "axios";

const API = "http://localhost:5000/api/placement";
const authHeader = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
});

// ─────────────────────────────────────────────────────────────
// Client-side ATSS check — purely for UX (showing a friendly message
// instead of raw API 403s). The real enforcement is server-side via
// requireAtssAccess; this just avoids a jarring "failed to load" flash
// for students who don't have access.
// ─────────────────────────────────────────────────────────────
export function useAtssStatus() {
  const user = JSON.parse(localStorage.getItem("user"));
  const isStaff = ["tpo", "admin", "super_admin"].includes(user?.role);
  const [isAtss, setIsAtss] = useState(isStaff);
  const [checked, setChecked] = useState(isStaff);

  useEffect(() => {
    if (isStaff) return;
    axios
      .get(`${API}/atss/my-status`, authHeader())
      .then((res) => setIsAtss(res.data.isAtss))
      .catch(() => setIsAtss(false))
      .finally(() => setChecked(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { isAtss, checked, isStaff };
}

export function AtssLocked() {
  return (
    <div className="placement-table-wrap" style={{ padding: 40, textAlign: "center" }}>
      <h3>Premium ATSS Resource</h3>
      <p style={{ color: "#667085" }}>
        This content is only available to students enrolled in the ATSS Program. Contact your TPO to request
        access.
      </p>
    </div>
  );
}
