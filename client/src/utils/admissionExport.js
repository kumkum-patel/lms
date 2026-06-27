import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const STATUS_LABELS = {
  NEW: "New",
  CONTACTED: "Contacted",
  FOLLOW_UP: "Follow Up",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  ADMISSION_COMPLETED: "Admission Completed",
};

// ─────────────────────────────────────────────────────────────
// exportEnquiriesToExcel(enquiries)
// Mirrors the pattern already used in pages/admin/Reports.jsx
// ─────────────────────────────────────────────────────────────
export const exportEnquiriesToExcel = (enquiries) => {
  const data = enquiries.map((en) => ({
    "Enquiry ID": en.enquiryId,
    "Student Name": en.studentName,
    Mobile: en.mobile,
    WhatsApp: en.whatsapp || "",
    Email: en.email,
    "Course Interested": en.courseInterested,
    Qualification: en.previousQualification,
    "Percentage/CGPA": en.percentage ?? "",
    Status: STATUS_LABELS[en.status] || en.status,
    "Submitted On": en.createdAt ? new Date(en.createdAt).toLocaleDateString() : "",
  }));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Enquiries");

  const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  const fileData = new Blob([excelBuffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  saveAs(fileData, `Admission_Enquiries_${new Date().toISOString().slice(0, 10)}.xlsx`);
};

// ─────────────────────────────────────────────────────────────
// exportEnquiriesToPDF(enquiries)
// ─────────────────────────────────────────────────────────────
export const exportEnquiriesToPDF = (enquiries) => {
  const doc = new jsPDF({ orientation: "landscape" });

  doc.setFontSize(16);
  doc.text("Admission Enquiries Report", 14, 15);
  doc.setFontSize(10);
  doc.setTextColor(120);
  doc.text(`Generated on ${new Date().toLocaleString()}`, 14, 21);

  const rows = enquiries.map((en) => [
    en.enquiryId,
    en.studentName,
    en.mobile,
    en.email,
    en.courseInterested,
    STATUS_LABELS[en.status] || en.status,
    en.createdAt ? new Date(en.createdAt).toLocaleDateString() : "",
  ]);

  autoTable(doc, {
    startY: 27,
    head: [["Enquiry ID", "Student Name", "Mobile", "Email", "Course", "Status", "Submitted"]],
    body: rows,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [59, 130, 246] },
  });

  doc.save(`Admission_Enquiries_${new Date().toISOString().slice(0, 10)}.pdf`);
};
