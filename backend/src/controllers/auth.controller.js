
import bcrypt from "bcryptjs";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../config/prisma.js";
import {
    loginSchema,
    signupSchema,
} from "../validators/auth.validator.js";

// Cookie configurations
const accessCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
};

const refreshCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000,
};

// Helper: Generate access token
const generateAccessToken = (userId) => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not configured");
    }

    return jwt.sign(
        { userId },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "15m",
        }
    );
};

// Helper: Hash refresh token
const hashRefreshToken = (token) => {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
};

// ================= SIGNUP =================

export const signup = async (req, res) => {
    try {
        const result = signupSchema.safeParse(req.body);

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

        const { name, email, password } = result.data;
        const normalizedEmail = email.trim().toLowerCase();

        // Check whether user already exists
        const existingUser = await prisma.user.findUnique({
            where: { email: normalizedEmail },
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists",
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Find default Customer role
        const customerRole = await prisma.role.findFirst({
            where: { name: "Customer" },
        });

        if (!customerRole) {
            return res.status(500).json({
                success: false,
                message: "Customer role not found. Please seed roles first.",
            });
        }

        // Create user and assign Customer role
        const user = await prisma.user.create({
            data: {
                name,
                email: normalizedEmail,
                password: hashedPassword,
                is_Active: true,

                userRoles: {
                    create: {
                        roleId: customerRole.id,
                    },
                },
            },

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
                                name: true,
                            },
                        },
                    },
                },
            },
        });

        return res.status(201).json({
            success: true,
            message: "Account created successfully",
            user,
        });

    } catch (error) {
        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2002"
        ) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists",
            });
        }

        console.error("Signup error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong while creating your account",
        });
    }
};

// ================= LOGIN =================

export const login = async (req, res) => {
    try {
        const result = loginSchema.safeParse(req.body);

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

        const { email, password } = result.data;
        const normalizedEmail = email.trim().toLowerCase();

        const user = await prisma.user.findUnique({
            where: { email: normalizedEmail },
            select: {
                id: true,
                name: true,
                email: true,
                password: true,
                is_Active: true,
            },
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        if (!user.is_Active) {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive. Please contact administrator.",
            });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        // Generate access token
        const accessToken = generateAccessToken(user.id);

        // Generate refresh token
        const refreshToken = crypto.randomBytes(64).toString("hex");

        const refreshTokenHash = hashRefreshToken(refreshToken);

        // Store hashed refresh token
        await prisma.refreshToken.create({
            data: {
                tokenHash: refreshTokenHash,
                userId: user.id,
                expires_at: new Date(
                    Date.now() + 7 * 24 * 60 * 60 * 1000
                ),
            },
        });

        // Set cookies
        res.cookie("token", accessToken, accessCookieOptions);

        res.cookie(
            "refreshToken",
            refreshToken,
            refreshCookieOptions
        );

        return res.status(200).json({
            success: true,
            message: "Login successful",
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
            },
        });

    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Something went wrong during login",
        });
    }
};

// ================= REFRESH ACCESS TOKEN =================

export const refreshAccessToken = async (req, res) => {
    try {
        const refreshToken = req.cookies?.refreshToken;

        if (!refreshToken) {
            return res.status(401).json({
                success: false,
                message: "Refresh token missing. Please login again.",
            });
        }

        const tokenHash = hashRefreshToken(refreshToken);

        const storedToken = await prisma.refreshToken.findUnique({
            where: { tokenHash },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        is_Active: true,
                    },
                },
            },
        });

        if (
            !storedToken ||
            storedToken.revoked_at ||
            storedToken.expires_at <= new Date()
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired refresh token. Please login again.",
            });
        }

        if (!storedToken.user.is_Active) {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive.",
            });
        }

        // Generate new tokens
        const newAccessToken = generateAccessToken(
            storedToken.user.id
        );

        const newRefreshToken = crypto.randomBytes(64).toString("hex");

        const newTokenHash = hashRefreshToken(newRefreshToken);

        // Revoke old token and store new token
        await prisma.$transaction([
            prisma.refreshToken.update({
                where: { id: storedToken.id },
                data: {
                    revoked_at: new Date(),
                },
            }),

            prisma.refreshToken.create({
                data: {
                    tokenHash: newTokenHash,
                    userId: storedToken.user.id,
                    expires_at: new Date(
                        Date.now() + 7 * 24 * 60 * 60 * 1000
                    ),
                },
            }),
        ]);

        // Update cookies
        res.cookie("token", newAccessToken, accessCookieOptions);

        res.cookie(
            "refreshToken",
            newRefreshToken,
            refreshCookieOptions
        );

        return res.status(200).json({
            success: true,
            message: "Access token refreshed successfully",
        });

    } catch (error) {
        console.error("Refresh token error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to refresh access token",
        });
    }
};

// ================= GET CURRENT USER =================

export const getMe = async (req, res) => {
    try {
        return res.status(200).json({
            success: true,
            message: "User authenticated successfully",
            user: req.user,
        });

    } catch (error) {
        console.error("Get current user error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch user details",
        });
    }
};

// ================= LOGOUT =================

export const logout = async (req, res) => {
    try {
        const refreshToken = req.cookies?.refreshToken;

        // Revoke refresh token in database
        if (refreshToken) {
            const tokenHash = hashRefreshToken(refreshToken);

            await prisma.refreshToken.updateMany({
                where: {
                    tokenHash,
                    revoked_at: null,
                },
                data: {
                    revoked_at: new Date(),
                },
            });
        }

        // Clear access token cookie
        res.clearCookie("token", accessCookieOptions);

        // Clear refresh token cookie
        res.clearCookie("refreshToken", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/api/auth",
        });

        return res.status(200).json({
            success: true,
            message: "Logged out successfully",
        });

    } catch (error) {
        console.error("Logout error:", error);

        return res.status(500).json({
            success: false,
            message: "Logout failed",
        });
    }
};
