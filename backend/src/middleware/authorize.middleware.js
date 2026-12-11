
export const authorize = (...requiredPermissions) => {
    return (req, res, next) => {
        try {
            // Check authentication
            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    message: "Authentication required",
                });
            }

            // Check permissions
            const hasPermission = requiredPermissions.every(
                (permission) =>
                    req.user.permissions.includes(permission)
            );

            if (!hasPermission) {
                return res.status(403).json({
                    success: false,
                    message: "You do not have permission to perform this action",
                    requiredPermissions,
                });
            }

            next();

        } catch (error) {
            console.error("Authorization error:", error);

            return res.status(500).json({
                success: false,
                message: "Authorization failed",
            });
        }
    };
};
