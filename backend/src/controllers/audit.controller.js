
import { z } from "zod";
import { prisma } from "../config/prisma.js";

const uuidSchema = z.string().uuid();

// GET ALL AUDIT LOGS WITH FILTERS AND PAGINATION
export const getAuditLogs = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
        const skip = (page - 1) * limit;

        const { action, entity, userId } = req.query;

        if (userId && !uuidSchema.safeParse(userId).success) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }

        const where = {
            ...(action && { action }),
            ...(entity && { entity }),
            ...(userId && { userId }),
        };

        const [logs, total] = await prisma.$transaction([
            prisma.auditLog.findMany({
                where,
                skip,
                take: limit,
                orderBy: {
                    createdAt: "desc",
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                        },
                    },
                },
            }),
            prisma.auditLog.count({ where }),
        ]);

        return res.status(200).json({
            success: true,
            data: logs,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(total / limit),
                totalRecords: total,
                limit,
            },
        });

    } catch (error) {
        console.error("Get audit logs error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch audit logs",
        });
    }
};

// GET AUDIT LOGS FOR A SPECIFIC ENTITY
export const getEntityAuditLogs = async (req, res) => {
    try {
        const { entity, entityId } = req.params;

        if (!entity || !entityId || entityId.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Invalid entity or entity ID",
            });
        }

        const logs = await prisma.auditLog.findMany({
            where: {
                entity,
                entityId,
            },
            orderBy: {
                createdAt: "desc",
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
            },
        });

        return res.status(200).json({
            success: true,
            data: logs,
        });

    } catch (error) {
        console.error("Get entity audit logs error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch entity audit history",
        });
    }
};
