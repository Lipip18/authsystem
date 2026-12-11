
import { z } from "zod";
import { prisma } from "../config/prisma.js";

const uuidSchema = z.string().uuid();

// 1. Get all roles with assigned permissions
export const getRoles = async (req, res) => {
    try {
        const roles = await prisma.role.findMany({
            orderBy: { created_at: "asc" },
            include: {
                rolePermissions: {
                    include: {
                        permission: true,
                    },
                },
                _count: {
                    select: {
                        userRoles: true,
                    },
                },
            },
        });

        return res.status(200).json({
            success: true,
            data: roles,
        });
    } catch (error) {
        console.error("Get roles error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch roles",
        });
    }
};

// 2. Get all available permissions
export const getPermissions = async (req, res) => {
    try {
        const permissions = await prisma.permission.findMany({
            orderBy: { name: "asc" },
        });

        return res.status(200).json({
            success: true,
            data: permissions,
        });
    } catch (error) {
        console.error("Get permissions error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch permissions",
        });
    }
};

// 3. Create a new role
export const createRole = async (req, res) => {
    try {
        const schema = z.object({
            name: z.string().trim().min(2).max(50),
            Description: z.string().trim().max(250).optional(),
        });

        const result = schema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Invalid role data",
                errors: result.error.issues,
            });
        }

        const existingRole = await prisma.role.findFirst({
            where: {
                name: {
                    equals: result.data.name,
                    mode: "insensitive",
                },
            },
        });

        if (existingRole) {
            return res.status(409).json({
                success: false,
                message: "Role already exists",
            });
        }

        const role = await prisma.role.create({
            data: result.data,
        });

        return res.status(201).json({
            success: true,
            message: "Role created successfully",
            data: role,
        });
    } catch (error) {
        console.error("Create role error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to create role",
        });
    }
};

// 4. Update role details
export const updateRole = async (req, res) => {
    try {
        const { id } = req.params;

        if (!uuidSchema.safeParse(id).success) {
            return res.status(400).json({
                success: false,
                message: "Invalid role ID",
            });
        }

        const schema = z.object({
            name: z.string().trim().min(2).max(50).optional(),
            Description: z.string().trim().max(250).nullable().optional(),
        }).refine((data) => Object.keys(data).length > 0);

        const result = schema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Provide valid role details",
            });
        }

        const existingRole = await prisma.role.findUnique({
            where: { id },
        });

        if (!existingRole) {
            return res.status(404).json({
                success: false,
                message: "Role not found",
            });
        }

        if (result.data.name) {
            const duplicate = await prisma.role.findFirst({
                where: {
                    id: { not: id },
                    name: {
                        equals: result.data.name,
                        mode: "insensitive",
                    },
                },
            });

            if (duplicate) {
                return res.status(409).json({
                    success: false,
                    message: "Another role already uses this name",
                });
            }
        }

        const role = await prisma.role.update({
            where: { id },
            data: result.data,
        });

        return res.status(200).json({
            success: true,
            message: "Role updated successfully",
            data: role,
        });
    } catch (error) {
        console.error("Update role error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update role",
        });
    }
};

// 5. Delete a role
export const deleteRole = async (req, res) => {
    try {
        const { id } = req.params;

        if (!uuidSchema.safeParse(id).success) {
            return res.status(400).json({
                success: false,
                message: "Invalid role ID",
            });
        }

        if (id === req.user.id) {
            // Role IDs and user IDs are different identifiers.
            // This check is intentionally not used for role protection.
        }

        const role = await prisma.role.findUnique({
            where: { id },
            include: {
                _count: {
                    select: {
                        userRoles: true,
                    },
                },
            },
        });

        if (!role) {
            return res.status(404).json({
                success: false,
                message: "Role not found",
            });
        }

        if (role.name === "Admin" || role.name === "Customer") {
            return res.status(400).json({
                success: false,
                message: "System roles Admin and Customer cannot be deleted",
            });
        }

        if (role._count.userRoles > 0) {
            return res.status(409).json({
                success: false,
                message: "Remove this role from all users before deleting it",
            });
        }

        await prisma.role.delete({
            where: { id },
        });

        return res.status(200).json({
            success: true,
            message: "Role deleted successfully",
        });
    } catch (error) {
        console.error("Delete role error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete role",
        });
    }
};

// 6. Replace permissions assigned to a role
export const updateRolePermissions = async (req, res) => {
    try {
        const { id } = req.params;

        if (!uuidSchema.safeParse(id).success) {
            return res.status(400).json({
                success: false,
                message: "Invalid role ID",
            });
        }

        const schema = z.object({
            permissionIds: z.array(z.string().uuid()),
        });

        const result = schema.safeParse(req.body);

        if (!result.success) {
            return res.status(400).json({
                success: false,
                message: "Provide a valid permissionIds array",
            });
        }

        const role = await prisma.role.findUnique({
            where: { id },
        });

        if (!role) {
            return res.status(404).json({
                success: false,
                message: "Role not found",
            });
        }

        const permissionIds = [...new Set(result.data.permissionIds)];

        const permissions = await prisma.permission.findMany({
            where: {
                id: { in: permissionIds },
            },
            select: { id: true },
        });

        if (permissions.length !== permissionIds.length) {
            return res.status(400).json({
                success: false,
                message: "One or more permissions do not exist",
            });
        }

        await prisma.$transaction(async (tx) => {
            await tx.rolePermission.deleteMany({
                where: { roleId: id },
            });

            if (permissionIds.length > 0) {
                await tx.rolePermission.createMany({
                    data: permissionIds.map((permissionId) => ({
                        roleId: id,
                        permissionId,
                    })),
                });
            }
        });

        return res.status(200).json({
            success: true,
            message: "Role permissions updated successfully",
        });
    } catch (error) {
        console.error("Update role permissions error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update role permissions",
        });
    }
};
