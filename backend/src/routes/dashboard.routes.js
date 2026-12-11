
import express from "express";
import { getDashboardStats } from "../controllers/dashboard.controller.js";
import { protect } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/authorize.middleware.js";

const router = express.Router();

// Only users with booking.read permission can view dashboard statistics
router.use(protect, authorize("booking.read"));

router.get("/stats", getDashboardStats);

export default router;
