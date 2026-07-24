import React from "react";
import { Container, Alert } from "react-bootstrap";
import ExamDocumentListPage from "../examDocuments/ExamDocumentListPage";
import { FaListOl } from "react-icons/fa";

export default function RollNumberSheets() {
  return (
    <>
      <Container fluid className="pt-4 pb-0">
        <Alert variant="info" className="small mb-0">
          Search here matches the sheet's <strong>title</strong> (e.g. "Semester IV Roll List") — it
          doesn't search inside the uploaded file itself. You'll only see roll number sheets relevant
          to your department/semester; open one and use your browser/PDF viewer's own search (Ctrl+F)
          to find your specific PRN, name, or roll number within it.
        </Alert>
      </Container>
      <ExamDocumentListPage
        title="Roll Number Sheets"
        icon={FaListOl}
        documentTypes={["Roll Number Sheet"]}
      />
    </>
  );
}
