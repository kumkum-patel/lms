import Student from "../models/Student.js";
import Faculty from "../models/Faculty.js";

// ─────────────────────────────────────────────────────────────
// getRequesterProfile(req)
// Loads the student/faculty profile for the logged-in user so the
// visibility filter has something concrete to match against.
// Returns { kind: "student"|"faculty", departmentId, semesterId,
//           section, studentId, facultyId }
// ─────────────────────────────────────────────────────────────
export const getRequesterProfile = async (req) => {
  if (req.user.role === "student") {
    const student = await Student.findOne({ userId: req.user.id })
      .populate("classRef", "section")
      .select("departmentRef semesterRef classRef")
      .lean();

    if (!student) return null;

    return {
      kind: "student",
      studentId: student._id,
      departmentId: student.departmentRef?.toString() || null,
      semesterId: student.semesterRef?.toString() || null,
      section: student.classRef?.section || null,
    };
  }

  if (req.user.role === "faculty") {
    const faculty = await Faculty.findOne({ userId: req.user.id }).select("department").lean();
    if (!faculty) return null;

    return {
      kind: "faculty",
      facultyId: faculty._id,
      departmentName: faculty.department || null,
    };
  }

  return null;
};

// ─────────────────────────────────────────────────────────────
// buildBaseVisibilityFilter(profile)
// The Mongo $or clause covering every visibility rule from the
// spec, given a resolved requester profile. Combined by the
// caller with { isPublished: true, isArchived: false, not-expired }.
//
// Rules (a document matches if ANY clause fires):
//   • visibility "all"                → always visible
//   • visibility "department"         → doc.departmentId matches
//   • visibility "semester"           → doc.departmentId (if set)
//                                        AND doc.semesterId match
//   • visibility "division"           → doc.departmentId/semesterId
//                                        (if set) AND doc.section match
//   • visibility "selected_students"  → student is in the list
//   • visibility "selected_teachers"  → faculty is in the list
// ─────────────────────────────────────────────────────────────
export const buildVisibilityFilter = (profile) => {
  if (!profile) return { _id: null }; // no profile → matches nothing, fail safe

  const clauses = [{ visibility: "all" }];

  if (profile.kind === "student") {
    if (profile.departmentId) {
      clauses.push({ visibility: "department", departmentId: profile.departmentId });

      if (profile.semesterId) {
        clauses.push({
          visibility: "semester",
          departmentId: profile.departmentId,
          semesterId: profile.semesterId,
        });

        if (profile.section) {
          clauses.push({
            visibility: "division",
            departmentId: profile.departmentId,
            semesterId: profile.semesterId,
            section: profile.section,
          });
        }
      }
    }
    if (profile.studentId) {
      clauses.push({ visibility: "selected_students", selectedStudentIds: profile.studentId });
    }
  }

  if (profile.kind === "faculty") {
    // Faculty are read-only viewers, generally department-wide rather
    // than tied to one semester/division — department match covers
    // "department"/"semester"/"division" visibility for them, since
    // Faculty.department is the only scope dimension actually stored
    // on a faculty profile (no semester/section on Faculty).
    if (profile.departmentName) {
      clauses.push({ visibility: { $in: ["department", "semester", "division"] } });
      // Narrowed further below via department NAME match against the
      // populated departmentId — done in the controller since it
      // requires a name lookup, not expressible as a plain filter here.
    }
    if (profile.facultyId) {
      clauses.push({ visibility: "selected_teachers", selectedTeacherIds: profile.facultyId });
    }
  }

  return { $or: clauses };
};

// ─────────────────────────────────────────────────────────────
// isDocumentVisibleToProfile(doc, profile, departmentNameById)
// Single-document access check (used by the /:id/view route) —
// mirrors buildVisibilityFilter's rules exactly but as a plain JS
// predicate, so a document fetched by id can't slip through with
// slightly different logic than the feed list uses.
// departmentNameById: Map of departmentId string -> department name,
// only needed for faculty (whose scope is stored as a name string).
// ─────────────────────────────────────────────────────────────
export const isDocumentVisibleToProfile = (doc, profile, departmentNameById = new Map()) => {
  if (!profile) return false;
  if (doc.visibility === "all") return true;

  const docDeptId = doc.departmentId?.toString() || null;

  if (profile.kind === "student") {
    if (doc.visibility === "department") {
      return !!docDeptId && docDeptId === profile.departmentId;
    }
    if (doc.visibility === "semester") {
      return (
        !!docDeptId &&
        docDeptId === profile.departmentId &&
        doc.semesterId?.toString() === profile.semesterId
      );
    }
    if (doc.visibility === "division") {
      return (
        !!docDeptId &&
        docDeptId === profile.departmentId &&
        doc.semesterId?.toString() === profile.semesterId &&
        doc.section === profile.section
      );
    }
    if (doc.visibility === "selected_students") {
      return (doc.selectedStudentIds || []).some((id) => id.toString() === profile.studentId?.toString());
    }
    return false;
  }

  if (profile.kind === "faculty") {
    if (["department", "semester", "division"].includes(doc.visibility)) {
      if (!docDeptId) return false;
      const docDeptName = departmentNameById.get(docDeptId);
      return docDeptName && docDeptName === profile.departmentName;
    }
    if (doc.visibility === "selected_teachers") {
      return (doc.selectedTeacherIds || []).some((id) => id.toString() === profile.facultyId?.toString());
    }
    return false;
  }

  return false;
};
