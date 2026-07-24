import React from "react";
import ExamDocumentListPage from "../examDocuments/ExamDocumentListPage";
import { FaFileAlt } from "react-icons/fa";

export default function ExamCirculars() {
  return (
    <ExamDocumentListPage
      title="Exam Circulars"
      icon={FaFileAlt}
      documentTypes={["Exam Circular"]}
    />
  );
}
