
import { z } from "zod";
export const BOOKING_STATUSES = [
    "PENDING",
    "CONFIRMED",
    "CANCELLED",
    "COMPLETED",
];
// Common booking fields
export const createBookingSchema = z.object({
    personName: z.string().trim().min(2, "Name must be at least 2 characters"),
    age: z.number().int().min(0, "Age cannot be negative"),
    address: z.string().trim().min(5, "Address is required"),
    contactNumber: z.string().trim().min(10, "Invalid contact number"),
    bookingDate: z.coerce.date(),
});

// Staff/Admin can update booking status
export const updateBookingSchema = createBookingSchema.extend({
    status: z.enum(BOOKING_STATUSES),
}).partial();

// Customer can update details, but cannot directly change status
export const updateMyBookingSchema = createBookingSchema.partial().strict();
