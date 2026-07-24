import React from "react";
import ExamDocumentListPage from "../examDocuments/ExamDocumentListPage";
import { FaBullhorn } from "react-icons/fa";

export default function ExamNotices() {
  return (
    <ExamDocumentListPage
      title="Exam Notices"
      icon={FaBullhorn}
      documentTypes={["General Notice", "Important Notice"]}
      showPriority
    />
  );
}
