
import jwt from "jsonwebtoken";
import { prisma } from "../config/prisma.js";

export const protect = async (req, res, next) => {
    try {
        // 1. Get access token from HttpOnly cookie
        const token = req.cookies?.token;

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Authentication required. Please login.",
            });
        }

        // 2. Verify JWT
        let decoded;

        try {
            decoded = jwt.verify(token, process.env.JWT_SECRET);
        } catch (error) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired token. Please login again.",
            });
        }

        // 3. Fetch active user with roles and permissions
        const user = await prisma.user.findFirst({
            where: {
                id: decoded.userId,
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
                                rolePermissions: {
                                    select: {
                                        permission: {
                                            select: {
                                                name: true,
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
            },
        });

        // 4. Check user status
        if (!user || !user.is_Active) {
            return res.status(401).json({
                success: false,
                message: "User not found or account is inactive. Please login again.",
            });
        }

        // 5. Extract roles
        const roles = user.userRoles.map(
            (userRole) => userRole.role.name
        );

        // 6. Extract unique permissions
        const permissions = [
            ...new Set(
                user.userRoles.flatMap((userRole) =>
                    userRole.role.rolePermissions.map(
                        (rolePermission) => rolePermission.permission.name
                    )
                )
            ),
        ];

        // 7. Attach authenticated user to request
        req.user = {
            id: user.id,
            name: user.name,
            email: user.email,
            roles,
            permissions,
        };

        // 8. Continue to next middleware
        return next();

    } catch (error) {
        console.error("Authentication middleware error:", error);

        return res.status(500).json({
            success: false,
            message: "Authentication failed due to server error.",
        });
    }
};
