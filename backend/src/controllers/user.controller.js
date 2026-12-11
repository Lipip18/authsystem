
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { createAuditLog } from "../utils/audit.js";

const uuidSchema = z.string().uuid();

// 1. Get all users with pagination and search
export const getUsers = async (req, res) => {
    try {
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
        const search = req.query.search?.trim() || "";

        const where = {
            deleted_at: null,
            ...(search && {
                OR: [
                    { name: { contains: search, mode: "insensitive" } },
                    { email: { contains: search, mode: "insensitive" } },
                ],
            }),
        };

        const [users, total] = await prisma.$transaction([
            prisma.user.findMany({
                where,
                select: {
                    id: true,
                    name: true,
                    email: true,
                    is_Active: true,
                    created_at: true,
                    userRoles: {
                        select: {
                            role: {
                                select: {
                                    id: true,
                                    name: true,
                                },
                            },
                        },
                    },
                },
                orderBy: { created_at: "desc" },
                skip: (page - 1) * limit,
                take: limit,
            }),
            prisma.user.count({ where }),
        ]);

        return res.status(200).json({
            success: true,
            data: users,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error) {
        console.error("Get users error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch users",
        });
    }
};

// 2. Get single user
export const getUserById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!uuidSchema.safeParse(id).success) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }

        const user = await prisma.user.findFirst({
            where: { id, deleted_at: null },
            select: {
                id: true,
                name: true,
                email: true,
                is_Active: true,
                created_at: true,
                updated_at: true,
                userRoles: {
                    select: {
                        role: {
                            select: {
                                id: true,
                                name: true,
                            },
                        },
                    },
                },
            },
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        return res.status(200).json({
            success: true,
            data: user,
        });
    } catch (error) {
        console.error("Get user error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch user",
        });
    }
};

// 3. Activate or deactivate user
export const updateUserStatus = async (req, res) => {
    try {
        const { id } = req.params;

        const schema = z.object({
            is_Active: z.boolean(),
        });

        if (!uuidSchema.safeParse(id).success) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }

        const result = schema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "is_Active must be true or false",
            });
        }

        const user = await prisma.$transaction(async (tx) => {
            const existingUser = await tx.user.findFirst({
                where: {
                    id,
                    deleted_at: null,
                },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    is_Active: true,
                    userRoles: {
                        select: {
                            role: {
                                select: {
                                    name: true,
                                },
                            },
                        },
                    },
                },
            });

            if (!existingUser) {
                return null;
            }

            const isAdmin = existingUser.userRoles.some(
                (userRole) => userRole.role.name === "Admin"
            );

            // Protect the last active Admin
            if (
                isAdmin &&
                existingUser.is_Active &&
                result.data.is_Active === false
            ) {
                const activeAdminCount = await tx.user.count({
                    where: {
                        is_Active: true,
                        deleted_at: null,
                        userRoles: {
                            some: {
                                role: {
                                    name: "Admin",
                                },
                            },
                        },
                    },
                });

                if (activeAdminCount <= 1) {
                    throw new Error("LAST_ACTIVE_ADMIN");
                }
            }

            const updatedUser = await tx.user.update({
                where: { id },
                data: {
                    is_Active: result.data.is_Active,
                },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    is_Active: true,
                },
            });

            // Create audit log only when status actually changes
            if (existingUser.is_Active !== updatedUser.is_Active) {
                await createAuditLog(tx, {
                    userId: req.user.id,
                    action: updatedUser.is_Active
                        ? "USER_ACTIVATED"
                        : "USER_DEACTIVATED",
                    entity: "USER",
                    entityId: updatedUser.id,
                    details: {
                        previousStatus: existingUser.is_Active,
                        newStatus: updatedUser.is_Active,
                        targetUserEmail: updatedUser.email,
                    },
                });
            }

            return updatedUser;
        }, {
            isolationLevel: "Serializable",
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        return res.status(200).json({
            success: true,
            message: "User status updated successfully",
            data: user,
        });
    } catch (error) {
        if (error.message === "LAST_ACTIVE_ADMIN") {
            return res.status(400).json({
                success: false,
                message: "The last active Admin cannot be deactivated",
            });
        }

        console.error("Update user status error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update user status",
        });
    }
};

// 4. Soft delete user
export const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;

        if (!uuidSchema.safeParse(id).success) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }

        // Prevent self-deletion
        if (id === req.user.id) {
            return res.status(400).json({
                success: false,
                message: "You cannot delete your own account",
            });
        }

        await prisma.$transaction(async (tx) => {
            const existingUser = await tx.user.findFirst({
                where: {
                    id,
                    deleted_at: null,
                },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    is_Active: true,
                    userRoles: {
                        select: {
                            role: {
                                select: {
                                    name: true,
                                },
                            },
                        },
                    },
                },
            });

            if (!existingUser) {
                throw new Error("USER_NOT_FOUND");
            }

            const isAdmin = existingUser.userRoles.some(
                (userRole) => userRole.role.name === "Admin"
            );

            // Protect the last active Admin
            if (isAdmin && existingUser.is_Active) {
                const activeAdminCount = await tx.user.count({
                    where: {
                        is_Active: true,
                        deleted_at: null,
                        userRoles: {
                            some: {
                                role: {
                                    name: "Admin",
                                },
                            },
                        },
                    },
                });

                if (activeAdminCount <= 1) {
                    throw new Error("LAST_ACTIVE_ADMIN");
                }
            }

            const deletedUser = await tx.user.update({
                where: { id },
                data: {
                    deleted_at: new Date(),
                    is_Active: false,
                },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    is_Active: true,
                },
            });

            await createAuditLog(tx, {
                userId: req.user.id,
                action: "USER_DELETED",
                entity: "USER",
                entityId: deletedUser.id,
                details: {
                    name: deletedUser.name,
                    email: deletedUser.email,
                    previousStatus: existingUser.is_Active,
                    newStatus: false,
                    deletionType: "SOFT_DELETE",
                },
            });
        }, {
            isolationLevel: "Serializable",
        });

        return res.status(200).json({
            success: true,
            message: "User deleted successfully",
        });
    } catch (error) {
        if (error.message === "USER_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        if (error.message === "LAST_ACTIVE_ADMIN") {
            return res.status(400).json({
                success: false,
                message: "The last active Admin cannot be deleted",
            });
        }

        console.error("Delete user error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete user",
        });
    }
};

// 5. Assign roles to user
export const assignRoles = async (req, res) => {
    try {
        const { id } = req.params;

        const schema = z.object({
            roleIds: z.array(z.string().uuid()).min(1),
        });

        if (!uuidSchema.safeParse(id).success) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID",
            });
        }

        const result = schema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Provide a valid roleIds array",
            });
        }

        const uniqueRoleIds = [...new Set(result.data.roleIds)];

        await prisma.$transaction(async (tx) => {
            const user = await tx.user.findFirst({
                where: {
                    id,
                    deleted_at: null,
                },
                select: {
                    id: true,
                    name: true,
                    email: true,
                },
            });

            if (!user) {
                throw new Error("USER_NOT_FOUND");
            }

            const roles = await tx.role.findMany({
                where: {
                    id: { in: uniqueRoleIds },
                },
                select: {
                    id: true,
                    name: true,
                },
            });

            if (roles.length !== uniqueRoleIds.length) {
                throw new Error("INVALID_ROLE_IDS");
            }

            // Find existing role assignments to avoid duplicate audit logs
            const existingAssignments = await tx.userRole.findMany({
                where: {
                    userId: id,
                    roleId: { in: uniqueRoleIds },
                },
                select: {
                    roleId: true,
                },
            });

            const existingRoleIds = new Set(
                existingAssignments.map((assignment) => assignment.roleId)
            );

            const newRoles = roles.filter(
                (role) => !existingRoleIds.has(role.id)
            );

            if (newRoles.length > 0) {
                await tx.userRole.createMany({
                    data: newRoles.map((role) => ({
                        userId: id,
                        roleId: role.id,
                    })),
                    skipDuplicates: true,
                });

                for (const role of newRoles) {
                    await createAuditLog(tx, {
                        userId: req.user.id,
                        action: "USER_ROLE_ASSIGNED",
                        entity: "USER",
                        entityId: id,
                        details: {
                            targetUserEmail: user.email,
                            roleId: role.id,
                            roleName: role.name,
                        },
                    });
                }
            }
        });

        return res.status(200).json({
            success: true,
            message: "Roles assigned successfully",
        });
    } catch (error) {
        if (error.message === "USER_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        if (error.message === "INVALID_ROLE_IDS") {
            return res.status(400).json({
                success: false,
                message: "One or more roles do not exist",
            });
        }

        console.error("Assign roles error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to assign roles",
        });
    }
};

// 6. Remove a role from user
export const removeRole = async (req, res) => {
    try {
        const { id, roleId } = req.params;

        if (
            !uuidSchema.safeParse(id).success ||
            !uuidSchema.safeParse(roleId).success
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid user ID or role ID",
            });
        }

        await prisma.$transaction(async (tx) => {
            const userRole = await tx.userRole.findUnique({
                where: {
                    userId_roleId: {
                        userId: id,
                        roleId,
                    },
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            is_Active: true,
                            deleted_at: true,
                        },
                    },
                    role: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                },
            });

            if (!userRole) {
                throw new Error("ROLE_ASSIGNMENT_NOT_FOUND");
            }

            const isActiveAdmin =
                userRole.role.name === "Admin" &&
                userRole.user.is_Active &&
                userRole.user.deleted_at === null;

            // Protect the last active Admin
            if (isActiveAdmin) {
                const activeAdminCount = await tx.user.count({
                    where: {
                        is_Active: true,
                        deleted_at: null,
                        userRoles: {
                            some: {
                                role: {
                                    name: "Admin",
                                },
                            },
                        },
                    },
                });

                if (activeAdminCount <= 1) {
                    throw new Error("LAST_ACTIVE_ADMIN");
                }
            }

            await tx.userRole.delete({
                where: {
                    userId_roleId: {
                        userId: id,
                        roleId,
                    },
                },
            });

            await createAuditLog(tx, {
                userId: req.user.id,
                action: "USER_ROLE_REMOVED",
                entity: "USER",
                entityId: id,
                details: {
                    targetUserEmail: userRole.user.email,
                    roleId: userRole.role.id,
                    roleName: userRole.role.name,
                },
            });
        }, {
            isolationLevel: "Serializable",
        });

        return res.status(200).json({
            success: true,
            message: "Role removed successfully",
        });
    } catch (error) {
        if (error.message === "ROLE_ASSIGNMENT_NOT_FOUND") {
            return res.status(404).json({
                success: false,
                message: "Role assignment not found",
            });
        }

        if (error.message === "LAST_ACTIVE_ADMIN") {
            return res.status(400).json({
                success: false,
                message: "The last active Admin role cannot be removed",
            });
        }

        console.error("Remove role error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to remove role",
        });
    }
};
