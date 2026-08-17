import React from "react";
import { Card, Row, Col } from "react-bootstrap";
import {
  FaUserGraduate,
  FaChalkboardTeacher,
  FaBook,
  FaClipboardCheck
} from "react-icons/fa";

function HODDepartment() {
  return (
    <div className="container-fluid">
      <h2 className="mb-4">HOD Department Dashboard</h2>

      <Row>
        <Col md={3}>
          <Card className="shadow-sm p-3">
            <h6>Total Faculty</h6>
            <h2>12</h2>
            <FaChalkboardTeacher size={30} />
          </Card>
        </Col>

        <Col md={3}>
          <Card className="shadow-sm p-3">
            <h6>Total Students</h6>
            <h2>250</h2>
            <FaUserGraduate size={30} />
          </Card>
        </Col>

        <Col md={3}>
          <Card className="shadow-sm p-3">
            <h6>Total Courses</h6>
            <h2>8</h2>
            <FaBook size={30} />
          </Card>
        </Col>

        <Col md={3}>
          <Card className="shadow-sm p-3">
            <h6>Attendance</h6>
            <h2>92%</h2>
            <FaClipboardCheck size={30} />
          </Card>
        </Col>
      </Row>

      <Card className="mt-4 p-3">
        <h4>Department Overview</h4>
        <p>
          Manage faculty, students, attendance,
          courses and department reports.
        </p>
      </Card>
    </div>
  );
}

export default HODDepartment;