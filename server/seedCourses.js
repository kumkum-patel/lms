/**
 * COURSE SEED SCRIPT
 * ──────────────────────────────────────────────
 * Adds all 7 courses with years, semesters and
 * subjects directly into MongoDB in one run.
 *
 * Usage:
 *   cd server
 *   node seedCourses.js
 * ──────────────────────────────────────────────
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

import Department from "./models/Department.js";
import Year       from "./models/Year.js";
import Semester   from "./models/Semester.js";
import Subject    from "./models/Subject.js";

// ─────────────────────────────────────────────
// COURSE DATA — edit subjects as needed
// ─────────────────────────────────────────────
const courses = [
  {
    name: "BCA",
    years: [
      {
        name: "First Year",
        semesters: [
          { name: "Semester 1", subjects: ["Fundamentals of IT", "Mathematics I", "Communication Skills", "Programming in C", "Digital Electronics"] },
          { name: "Semester 2", subjects: ["Data Structures", "Mathematics II", "Operating Systems", "Web Development Basics", "PC Software"] },
        ],
      },
      {
        name: "Second Year",
        semesters: [
          { name: "Semester 3", subjects: ["Object Oriented Programming (Java)", "Database Management Systems", "Computer Networks", "Software Engineering", "Numerical Methods"] },
          { name: "Semester 4", subjects: ["Advanced Java", "Python Programming", "Linux Administration", "Computer Graphics", "Discrete Mathematics"] },
        ],
      },
      {
        name: "Third Year",
        semesters: [
          { name: "Semester 5", subjects: ["Artificial Intelligence", "Cloud Computing", "Cyber Security", "Mobile Application Development", "Project I"] },
          { name: "Semester 6", subjects: ["Machine Learning", "Big Data Analytics", "Internet of Things", "Project II", "Professional Ethics"] },
        ],
      },
    ],
  },

  {
    name: "BBA",
    years: [
      {
        name: "First Year",
        semesters: [
          { name: "Semester 1", subjects: ["Principles of Management", "Business Communication", "Financial Accounting", "Business Economics", "Business Mathematics"] },
          { name: "Semester 2", subjects: ["Organizational Behaviour", "Marketing Management", "Cost Accounting", "Business Law", "Statistics"] },
        ],
      },
      {
        name: "Second Year",
        semesters: [
          { name: "Semester 3", subjects: ["Human Resource Management", "Financial Management", "Production Management", "Business Environment", "Research Methodology"] },
          { name: "Semester 4", subjects: ["Strategic Management", "International Business", "Entrepreneurship", "Consumer Behaviour", "Project Management"] },
        ],
      },
      {
        name: "Third Year",
        semesters: [
          { name: "Semester 5", subjects: ["E-Commerce", "Supply Chain Management", "Investment Management", "Advertising & Sales", "Project I"] },
          { name: "Semester 6", subjects: ["Brand Management", "Retail Management", "Corporate Governance", "Project II", "Professional Ethics"] },
        ],
      },
    ],
  },

  {
    name: "BBA (CA)",
    years: [
      {
        name: "First Year",
        semesters: [
          { name: "Semester 1", subjects: ["Principles of Management", "Fundamentals of IT", "Financial Accounting", "Business Communication", "Programming in C"] },
          { name: "Semester 2", subjects: ["Data Structures", "Marketing Management", "Cost Accounting", "Web Technologies", "Business Statistics"] },
        ],
      },
      {
        name: "Second Year",
        semesters: [
          { name: "Semester 3", subjects: ["Database Management Systems", "Human Resource Management", "Financial Management", "Java Programming", "E-Commerce"] },
          { name: "Semester 4", subjects: ["Python Programming", "Strategic Management", "Computer Networks", "ERP Systems", "Research Methodology"] },
        ],
      },
      {
        name: "Third Year",
        semesters: [
          { name: "Semester 5", subjects: ["Cloud Computing", "International Business", "Cyber Security", "Mobile Development", "Project I"] },
          { name: "Semester 6", subjects: ["Artificial Intelligence", "Entrepreneurship", "Big Data", "Project II", "Professional Ethics"] },
        ],
      },
    ],
  },

  {
    name: "BCom (CA)",
    years: [
      {
        name: "First Year",
        semesters: [
          { name: "Semester 1", subjects: ["Financial Accounting", "Business Communication", "Fundamentals of IT", "Business Economics", "Programming in C"] },
          { name: "Semester 2", subjects: ["Advanced Accounting", "Data Structures", "Business Law", "Web Development", "Business Statistics"] },
        ],
      },
      {
        name: "Second Year",
        semesters: [
          { name: "Semester 3", subjects: ["Cost Accounting", "Database Management Systems", "Auditing", "Java Programming", "Financial Management"] },
          { name: "Semester 4", subjects: ["Corporate Accounting", "Computer Networks", "Taxation", "Python Programming", "E-Commerce"] },
        ],
      },
      {
        name: "Third Year",
        semesters: [
          { name: "Semester 5", subjects: ["Advanced Taxation", "Cloud Computing", "Investment Management", "Cyber Security", "Project I"] },
          { name: "Semester 6", subjects: ["Tally & GST", "Artificial Intelligence", "Corporate Law", "Project II", "Professional Ethics"] },
        ],
      },
    ],
  },

  {
    name: "BSc (CS)",
    years: [
      {
        name: "First Year",
        semesters: [
          { name: "Semester 1", subjects: ["Mathematics I", "Programming in C", "Digital Electronics", "Communication Skills", "Environmental Science"] },
          { name: "Semester 2", subjects: ["Mathematics II", "Data Structures", "Computer Organisation", "Discrete Mathematics", "Physics"] },
        ],
      },
      {
        name: "Second Year",
        semesters: [
          { name: "Semester 3", subjects: ["Operating Systems", "Object Oriented Programming", "Database Management", "Computer Networks", "Numerical Methods"] },
          { name: "Semester 4", subjects: ["Advanced Java", "Software Engineering", "Computer Graphics", "Linux", "Theory of Computation"] },
        ],
      },
      {
        name: "Third Year",
        semesters: [
          { name: "Semester 5", subjects: ["Artificial Intelligence", "Cloud Computing", "Compiler Design", "Information Security", "Project I"] },
          { name: "Semester 6", subjects: ["Machine Learning", "Big Data", "Internet of Things", "Project II", "Professional Ethics"] },
        ],
      },
    ],
  },

  {
    name: "BSc (AI & ML)",
    years: [
      {
        name: "First Year",
        semesters: [
          { name: "Semester 1", subjects: ["Mathematics I", "Programming in Python", "Statistics I", "Communication Skills", "Introduction to AI"] },
          { name: "Semester 2", subjects: ["Mathematics II", "Data Structures", "Statistics II", "Linear Algebra", "Introduction to ML"] },
        ],
      },
      {
        name: "Second Year",
        semesters: [
          { name: "Semester 3", subjects: ["Machine Learning Algorithms", "Database Management", "Computer Vision", "Probability Theory", "Deep Learning I"] },
          { name: "Semester 4", subjects: ["Deep Learning II", "Natural Language Processing", "Big Data Analytics", "Cloud Computing", "Research Methods"] },
        ],
      },
      {
        name: "Third Year",
        semesters: [
          { name: "Semester 5", subjects: ["Reinforcement Learning", "Computer Networks", "AI Ethics", "Generative AI", "Project I"] },
          { name: "Semester 6", subjects: ["Advanced NLP", "MLOps", "Robotics", "Project II", "Professional Ethics"] },
        ],
      },
    ],
  },

  {
    name: "MSc (CS)",
    years: [
      {
        name: "First Year",
        semesters: [
          { name: "Semester 1", subjects: ["Advanced Algorithms", "Advanced Database Systems", "Computer Networks", "Research Methodology", "Software Engineering"] },
          { name: "Semester 2", subjects: ["Machine Learning", "Cloud Computing", "Information Security", "Distributed Systems", "Seminar I"] },
        ],
      },
      {
        name: "Second Year",
        semesters: [
          { name: "Semester 3", subjects: ["Artificial Intelligence", "Big Data Analytics", "Internet of Things", "Deep Learning", "Dissertation I"] },
          { name: "Semester 4", subjects: ["Advanced Topics in CS", "Blockchain Technology", "Cyber Security", "Dissertation II", "Professional Ethics"] },
        ],
      },
    ],
  },
];

// ─────────────────────────────────────────────
// SEED FUNCTION
// ─────────────────────────────────────────────
async function seedCourses() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✅ Connected to MongoDB\n");

    let totalCreated = 0;
    let totalSkipped = 0;

    for (const course of courses) {
      // Skip if department already exists
      const exists = await Department.findOne({ name: course.name });
      if (exists) {
        console.log(`⏭  Skipping "${course.name}" — already exists`);
        totalSkipped++;
        continue;
      }

      // Create Department
      const department = await Department.create({ name: course.name });

      // Create Years → Semesters → Subjects
      for (const yearData of course.years) {
        const year = await Year.create({
          name:         yearData.name,
          departmentId: department._id,
        });

        for (const semData of yearData.semesters) {
          const semester = await Semester.create({
            name:   semData.name,
            yearId: year._id,
          });

          for (const subName of semData.subjects) {
            if (subName.trim()) {
              await Subject.create({
                name:     subName.trim(),
                semester: semester._id,
              });
            }
          }
        }
      }

      console.log(`✅ Created course: ${course.name} (${course.years.length} years, ${course.years.reduce((t, y) => t + y.semesters.length, 0)} semesters)`);
      totalCreated++;
    }

    console.log(`\n🎉 Seed complete!`);
    console.log(`   Created: ${totalCreated} courses`);
    console.log(`   Skipped: ${totalSkipped} (already existed)`);

  } catch (err) {
    console.error("❌ Seed failed:", err.message);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

seedCourses();