const mongoose = require("mongoose");

const departmentSchema = new mongoose.Schema({
  departmentName: String,
  hodName: String,
  totalFaculty: Number,
  totalStudents: Number,
  status: {
    type: Boolean,
    default: true
  }
});

module.exports = mongoose.model(
  "Department",
  departmentSchema
);