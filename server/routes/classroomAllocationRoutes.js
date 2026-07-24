import express from "express";
import { protect, authorizeRoles } from "../middleware/authMiddleware.js";
import {
  listClassroomAllocations,
  createClassroomAllocation,
  updateClassroomAllocation,
  deleteClassroomAllocation,
  getMyClassroomAllocations,
} from "../controllers/classroomAllocationController.js";

const router = express.Router();

// "/mine" MUST be registered before "/:id" style routes if any were
// added later — kept here as a guardrail comment since this bit us
// once already with examDocumentRoutes.js's "/feed" vs "/:id".
router.get("/mine", protect, authorizeRoles("student", "faculty"), getMyClassroomAllocations);

router.get("/", protect, authorizeRoles("admin"), listClassroomAllocations);
router.post("/", protect, authorizeRoles("admin"), createClassroomAllocation);
router.put("/:id", protect, authorizeRoles("admin"), updateClassroomAllocation);
router.delete("/:id", protect, authorizeRoles("admin"), deleteClassroomAllocation);

export default router;
