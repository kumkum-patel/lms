import React from "react";
import ExamDocumentListPage from "../examDocuments/ExamDocumentListPage";
import { FaCalendarAlt } from "react-icons/fa";

const TIMETABLE_TYPES = [
  "SPPU Timetable", "Internal Timetable", "Practical Exam",
  "Prelim Exam", "Unit Test 1", "Unit Test 2",
];

export default function ExamTimetable() {
  return (
    <ExamDocumentListPage
      title="Exam Timetable"
      icon={FaCalendarAlt}
      documentTypes={TIMETABLE_TYPES}
    />
  );
}
