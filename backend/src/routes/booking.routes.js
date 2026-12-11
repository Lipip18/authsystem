
import express from "express";

import {
    cancelMyBooking,
    createBooking,
    deleteBooking,
    getBookingById,
    getBookings,
    getMyBookings,
    getTrashBookings,
    restoreBooking,
    updateBooking,
    updateMyBooking,
} from "../controllers/booking.controller.js";

import { protect } from "../middleware/auth.middleware.js";
import { authorize } from "../middleware/authorize.middleware.js";

const router = express.Router();

// CUSTOMER ROUTES

// Get logged-in customer's own bookings
router.get(
    "/my",
    protect,
    authorize("booking.read.own"),
    getMyBookings
);

// Update logged-in customer's own booking
router.patch(
    "/my/:id",
    protect,
    authorize("booking.update.own"),
    updateMyBooking
);

// Cancel logged-in customer's own booking
router.patch(
    "/my/:id/cancel",
    protect,
    authorize("booking.cancel.own"),
    cancelMyBooking
);

// ADMIN / MANAGER / STAFF ROUTES

// Get all active bookings
router.get(
    "/",
    protect,
    authorize("booking.read"),
    getBookings
);

// Get deleted bookings
router.get(
    "/trash",
    protect,
    authorize("booking.delete"),
    getTrashBookings
);

// Restore deleted booking
router.patch(
    "/:id/restore",
    protect,
    authorize("booking.update"),
    restoreBooking
);

// Get booking by ID
router.get(
    "/:id",
    protect,
    authorize("booking.read"),
    getBookingById
);

// Create booking
router.post(
    "/",
    protect,
    authorize("booking.create"),
    createBooking
);

// Update any booking
router.patch(
    "/:id",
    protect,
    authorize("booking.update"),
    updateBooking
);

// Soft delete booking
router.delete(
    "/:id",
    protect,
    authorize("booking.delete"),
    deleteBooking
);

export default router;
