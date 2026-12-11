
import express from "express";
import {
    assignRoles,
    deleteUser,
    getUserById,
    getUsers,
    removeRole,
    updateUserStatus,
} from "../controllers/user.controller.js";

import { protect } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/authorize.middleware.js";

const router = express.Router();

// All routes require authentication and user.manage permission
router.use(protect, authorize("user.manage"));

// GET all users
router.get("/", getUsers);

// GET single user
router.get("/:id", getUserById);

// UPDATE user active/inactive status
router.patch("/:id/status", updateUserStatus);

// SOFT DELETE user
router.delete("/:id", deleteUser);

// ASSIGN roles to user
router.post("/:id/roles", assignRoles);

// REMOVE role from user
router.delete("/:id/roles/:roleId", removeRole);

export default router;
