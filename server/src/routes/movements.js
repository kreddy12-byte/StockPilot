import { Router } from "express";
import { listMovements } from "../controllers/movementController.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);
router.get("/", asyncHandler(listMovements));

export default router;
