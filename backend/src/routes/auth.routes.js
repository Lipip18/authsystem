
import express from "express";

import {
    getMe,
    login,
    logout,
    refreshAccessToken,
    signup,
} from "../controllers/auth.controller.js";

import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.post("/logout", logout);
router.post("/refresh", refreshAccessToken);

router.get("/me", protect, getMe);

export default router;
