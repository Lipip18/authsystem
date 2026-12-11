
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { createAuditLog } from "../utils/audit.js";

import {
    createBookingSchema,
    updateBookingSchema,
    updateMyBookingSchema,
} from "../validators/booking.validator.js";

const uuidSchema = z.string().uuid();

const isValidId = (id) => uuidSchema.safeParse(id).success;

const BOOKING_STATUS_TRANSITIONS = {
    PENDING: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["COMPLETED", "CANCELLED"],
    CANCELLED: [],
    COMPLETED: [],
};

const canTransitionBookingStatus = (currentStatus, nextStatus) => {
    return BOOKING_STATUS_TRANSITIONS[currentStatus]?.includes(nextStatus) ?? false;
};

const getPagination = (query) => {
    const page = Math.max(1, parseInt(query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 10));

    return {
        page,
        limit,
        skip: (page - 1) * limit,
    };
};

// Generate a readable booking code
const generateBookingCode = () => {
    return `BK-${randomBytes(5).toString("hex").toUpperCase()}`;
};

// Convert database values into JSON-safe audit details
const toAuditSnapshot = (booking) => {
    return JSON.parse(JSON.stringify(booking));
};

// CREATE BOOKING
export const createBooking = async (req, res) => {
    try {
        const result = createBookingSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: result.error.issues.map((issue) => ({
                    field: issue.path.join("."),
                    message: issue.message,
                })),
            });
        }

        const {
            personName,
            age,
            address,
            contactNumber,
            bookingDate,
        } = result.data;

        const booking = await prisma.$transaction(async (tx) => {
            const newBooking = await tx.booking.create({
                data: {
                    bookingCode: generateBookingCode(),
                    title: personName,
                    personName,
                    age,
                    address,
                    contactNumber,
                    bookingDate,
                    status: "PENDING",
                    userId: req.user.id,
                },
            });

            await createAuditLog(tx, {
                userId: req.user.id,
                action: "CREATE",
                entity: "Booking",
                entityId: newBooking.id,
                details: {
                    after: toAuditSnapshot(newBooking),
                },
            });

            return newBooking;
        });

        return res.status(201).json({
            success: true,
            message: "Booking created successfully",
            booking,
        });
    } catch (error) {
        console.error("Create booking error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong while creating booking",
        });
    }
};

// GET ALL ACTIVE BOOKINGS
export const getBookings = async (req, res) => {
    try {
        const { page, limit, skip } = getPagination(req.query);
        const search = req.query.search?.trim() || "";
        const status = req.query.status?.trim();

        const allowedSortFields = [
            "created_at",
            "bookingDate",
            "personName",
            "status",
        ];

        const sortBy = allowedSortFields.includes(req.query.sortBy)
            ? req.query.sortBy
            : "created_at";

        const sortOrder = req.query.sortOrder === "asc" ? "asc" : "desc";

        const where = {
            deleted_at: null,
            ...(status && { status }),
            ...(search && {
                OR: [
                    {
                        personName: {
                            contains: search,
                            mode: "insensitive",
                        },
                    },
                    {
                        contactNumber: {
                            contains: search,
                        },
                    },
                ],
            }),
        };

        const [bookings, totalBookings] = await prisma.$transaction([
            prisma.booking.findMany({
                where,
                skip,
                take: limit,
                orderBy: {
                    [sortBy]: sortOrder,
                },
            }),
            prisma.booking.count({ where }),
        ]);

        return res.status(200).json({
            success: true,
            message: "Bookings fetched successfully",
            bookings,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(totalBookings / limit),
                totalBookings,
                limit,
            },
        });
    } catch (error) {
        console.error("Get bookings error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch bookings",
        });
    }
};

// GET BOOKING BY ID
export const getBookingById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID",
            });
        }

        const booking = await prisma.booking.findFirst({
            where: {
                id,
                deleted_at: null,
            },
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Booking fetched successfully",
            booking,
        });
    } catch (error) {
        console.error("Get booking by ID error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch booking",
        });
    }
};

// UPDATE ANY BOOKING (ADMIN / MANAGER / STAFF)
export const updateBooking = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID",
            });
        }

        const result = updateBookingSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: result.error.issues.map((issue) => ({
                    field: issue.path.join("."),
                    message: issue.message,
                })),
            });
        }

        if (Object.keys(result.data).length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one field is required to update",
            });
        }

        const booking = await prisma.$transaction(async (tx) => {
            const existingBooking = await tx.booking.findFirst({
                where: {
                    id,
                    deleted_at: null,
                },
            });

            if (!existingBooking) {
                return null;
            }

            // Validate status transition only when status changes
            if (
                result.data.status &&
                result.data.status !== existingBooking.status &&
                !canTransitionBookingStatus(
                    existingBooking.status,
                    result.data.status
                )
            ) {
                throw new Error("INVALID_STATUS_TRANSITION");
            }

            const updatedBooking = await tx.booking.update({
                where: { id },
                data: {
                    ...result.data,
                    ...(result.data.personName && {
                        title: result.data.personName,
                    }),
                },
            });

            await createAuditLog(tx, {
                userId: req.user.id,
                action: "UPDATE",
                entity: "Booking",
                entityId: id,
                details: {
                    before: toAuditSnapshot(existingBooking),
                    after: toAuditSnapshot(updatedBooking),
                },
            });

            return updatedBooking;
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Booking updated successfully",
            booking,
        });
    } catch (error) {
        if (error.message === "INVALID_STATUS_TRANSITION") {
            return res.status(409).json({
                success: false,
                message: "Invalid booking status transition",
            });
        }

        console.error("Update booking error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update booking",
        });
    }
};

// SOFT DELETE BOOKING
export const deleteBooking = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID",
            });
        }

        const booking = await prisma.$transaction(async (tx) => {
            const existingBooking = await tx.booking.findFirst({
                where: {
                    id,
                    deleted_at: null,
                },
            });

            if (!existingBooking) {
                return null;
            }

            const deletedBooking = await tx.booking.update({
                where: { id },
                data: {
                    deleted_at: new Date(),
                },
            });

            await createAuditLog(tx, {
                userId: req.user.id,
                action: "DELETE",
                entity: "Booking",
                entityId: id,
                details: {
                    before: toAuditSnapshot(existingBooking),
                    after: toAuditSnapshot(deletedBooking),
                },
            });

            return deletedBooking;
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Booking deleted successfully",
            booking,
        });
    } catch (error) {
        console.error("Delete booking error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete booking",
        });
    }
};

// GET DELETED BOOKINGS
export const getTrashBookings = async (req, res) => {
    try {
        const { page, limit, skip } = getPagination(req.query);

        const where = {
            deleted_at: {
                not: null,
            },
        };

        const [bookings, totalBookings] = await prisma.$transaction([
            prisma.booking.findMany({
                where,
                skip,
                take: limit,
                orderBy: {
                    deleted_at: "desc",
                },
            }),
            prisma.booking.count({ where }),
        ]);

        return res.status(200).json({
            success: true,
            message: "Deleted bookings fetched successfully",
            bookings,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(totalBookings / limit),
                totalBookings,
                limit,
            },
        });
    } catch (error) {
        console.error("Get trash bookings error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch deleted bookings",
        });
    }
};

// RESTORE BOOKING
export const restoreBooking = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID",
            });
        }

        const booking = await prisma.$transaction(async (tx) => {
            const existingBooking = await tx.booking.findFirst({
                where: {
                    id,
                    deleted_at: {
                        not: null,
                    },
                },
            });

            if (!existingBooking) {
                return null;
            }

            const restoredBooking = await tx.booking.update({
                where: { id },
                data: {
                    deleted_at: null,
                },
            });

            await createAuditLog(tx, {
                userId: req.user.id,
                action: "RESTORE",
                entity: "Booking",
                entityId: id,
                details: {
                    before: toAuditSnapshot(existingBooking),
                    after: toAuditSnapshot(restoredBooking),
                },
            });

            return restoredBooking;
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Deleted booking not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Booking restored successfully",
            booking,
        });
    } catch (error) {
        console.error("Restore booking error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to restore booking",
        });
    }
};

// CUSTOMER: GET OWN BOOKINGS
export const getMyBookings = async (req, res) => {
    try {
        const { page, limit, skip } = getPagination(req.query);

        const where = {
            userId: req.user.id,
            deleted_at: null,
        };

        const [bookings, totalBookings] = await prisma.$transaction([
            prisma.booking.findMany({
                where,
                skip,
                take: limit,
                orderBy: {
                    created_at: "desc",
                },
            }),
            prisma.booking.count({ where }),
        ]);

        return res.status(200).json({
            success: true,
            message: "Your bookings fetched successfully",
            bookings,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(totalBookings / limit),
                totalBookings,
                limit,
            },
        });
    } catch (error) {
        console.error("Get my bookings error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch your bookings",
        });
    }
};

// CUSTOMER: UPDATE OWN BOOKING
export const updateMyBooking = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID",
            });
        }

        const result = updateMyBookingSchema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: result.error.issues.map((issue) => ({
                    field: issue.path.join("."),
                    message: issue.message,
                })),
            });
        }

        if (Object.keys(result.data).length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one field is required to update",
            });
        }

        const booking = await prisma.$transaction(async (tx) => {
            const existingBooking = await tx.booking.findFirst({
                where: {
                    id,
                    userId: req.user.id,
                    deleted_at: null,
                },
            });

            if (!existingBooking) {
                return { error: "NOT_FOUND" };
            }

            // Customer can edit only PENDING bookings
            if (existingBooking.status !== "PENDING") {
                return { error: "BOOKING_NOT_EDITABLE" };
            }

            const updatedBooking = await tx.booking.update({
                where: { id },
                data: {
                    ...result.data,
                    ...(result.data.personName && {
                        title: result.data.personName,
                    }),
                },
            });

            await createAuditLog(tx, {
                userId: req.user.id,
                action: "CUSTOMER_UPDATE",
                entity: "Booking",
                entityId: id,
                details: {
                    before: toAuditSnapshot(existingBooking),
                    after: toAuditSnapshot(updatedBooking),
                },
            });

            return { booking: updatedBooking };
        });

        if (booking.error === "NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Booking not found",
            });
        }

        if (booking.error === "BOOKING_NOT_EDITABLE") {
            return res.status(409).json({
                success: false,
                message: "Only pending bookings can be edited",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Your booking updated successfully",
            booking: booking.booking,
        });
    } catch (error) {
        console.error("Update my booking error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update your booking",
        });
    }
};

// CUSTOMER: CANCEL OWN BOOKING
export const cancelMyBooking = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID",
            });
        }

        const result = await prisma.$transaction(async (tx) => {
            const existingBooking = await tx.booking.findFirst({
                where: {
                    id,
                    userId: req.user.id,
                    deleted_at: null,
                },
            });

            if (!existingBooking) {
                return { error: "NOT_FOUND" };
            }

            if (!canTransitionBookingStatus(existingBooking.status, "CANCELLED")) {
                return {
                    error: existingBooking.status === "CANCELLED"
                        ? "ALREADY_CANCELLED"
                        : "INVALID_TRANSITION",
                };
            }

            const cancelledBooking = await tx.booking.update({
                where: { id },
                data: {
                    status: "CANCELLED",
                },
            });

            await createAuditLog(tx, {
                userId: req.user.id,
                action: "CANCEL",
                entity: "Booking",
                entityId: id,
                details: {
                    before: toAuditSnapshot(existingBooking),
                    after: toAuditSnapshot(cancelledBooking),
                },
            });

            return { booking: cancelledBooking };
        });

        if (result.error === "NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Booking not found",
            });
        }

        if (result.error === "ALREADY_CANCELLED") {
            return res.status(409).json({
                success: false,
                message: "Booking is already cancelled",
            });
        }

        if (result.error === "INVALID_TRANSITION") {
            return res.status(409).json({
                success: false,
                message: "This booking cannot be cancelled",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Your booking has been cancelled successfully",
            booking: result.booking,
        });
    } catch (error) {
        console.error("Cancel my booking error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to cancel booking",
        });
    }
};
