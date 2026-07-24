import React from "react";
import ExamDocumentListPage from "../examDocuments/ExamDocumentListPage";
import { FaListOl } from "react-icons/fa";

export default function RollNumberSheets() {
  return (
    <ExamDocumentListPage
      title="Roll Number Sheets"
      icon={FaListOl}
      documentTypes={["Roll Number Sheet"]}
    />
  );
}
