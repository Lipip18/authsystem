
import express from "express";

import {
    createRole,
    deleteRole,
    getPermissions,
    getRoles,
    updateRole,
    updateRolePermissions,
} from "../controllers/role.controller.js";

import { protect } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/authorize.middleware.js";

const router = express.Router();

// Authentication + role management permission
router.use(protect, authorize("role.manage"));

// GET all roles
router.get("/", getRoles);

// GET all permissions
router.get("/permissions", getPermissions);

// CREATE role
router.post("/", createRole);

// UPDATE role details
router.patch("/:id", updateRole);

// DELETE role
router.delete("/:id", deleteRole);

// REPLACE permissions assigned to a role
router.put("/:id/permissions", updateRolePermissions);

export default router;
