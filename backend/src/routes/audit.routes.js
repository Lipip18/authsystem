
import express from "express";
import {
    getAuditLogs,
    getEntityAuditLogs,
} from "../controllers/audit.controller.js";

import { protect } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/authorize.middleware.js";

const router = express.Router();

// Only authenticated Admin/Auditor with audit.read permission
router.use(protect, authorize("audit.read"));

// GET /api/audit
router.get("/", getAuditLogs);

// GET /api/audit/:entity/:entityId
router.get("/:entity/:entityId", getEntityAuditLogs);

export default router;
