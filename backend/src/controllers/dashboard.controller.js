
import { prisma } from "../config/prisma.js";

export const getDashboardStats = async (req, res) => {
    try {
        const [
            totalBookings,
            pendingBookings,
            confirmedBookings,
            completedBookings,
            cancelledBookings,
            totalUsers,
            activeUsers,
            deletedBookings,
            recentBookings,
        ] = await prisma.$transaction([
            prisma.booking.count({
                where: { deleted_at: null },
            }),

            prisma.booking.count({
                where: {
                    status: "PENDING",
                    deleted_at: null,
                },
            }),

            prisma.booking.count({
                where: {
                    status: "CONFIRMED",
                    deleted_at: null,
                },
            }),

            prisma.booking.count({
                where: {
                    status: "COMPLETED",
                    deleted_at: null,
                },
            }),

            prisma.booking.count({
                where: {
                    status: "CANCELLED",
                    deleted_at: null,
                },
            }),

            prisma.user.count({
                where: { deleted_at: null },
            }),

            prisma.user.count({
                where: {
                    is_Active: true,
                    deleted_at: null,
                },
            }),

            prisma.booking.count({
                where: { deleted_at: { not: null } },
            }),

            // Fetch latest 5 active bookings
            prisma.booking.findMany({
                where: { deleted_at: null },
                orderBy: {
                    created_at: "desc",
                },
                take: 5,
                select: {
                    id: true,
                    personName: true,
                    bookingDate: true,
                    status: true,
                    created_at: true,
                },
            }),
        ]);

        return res.status(200).json({
            success: true,
            message: "Dashboard statistics fetched successfully",

            data: {
                bookings: {
                    total: totalBookings,
                    pending: pendingBookings,
                    confirmed: confirmedBookings,
                    completed: completedBookings,
                    cancelled: cancelledBookings,
                    deleted: deletedBookings,
                },

                users: {
                    total: totalUsers,
                    active: activeUsers,
                    inactive: totalUsers - activeUsers,
                },

                recentBookings,
            },
        });

    } catch (error) {
        console.error("Dashboard statistics error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch dashboard statistics",
        });
    }
};
