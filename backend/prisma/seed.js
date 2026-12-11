
import { PrismaPg } from "@prisma/adapter-pg";
import "dotenv/config";
import { PrismaClient } from "../generated/prisma/client.js";

const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({ adapter });

// 1. Define all permissions
const permissions = [
    { name: "booking.read", description: "View all bookings" },
    { name: "booking.create", description: "Create bookings" },
    { name: "booking.update", description: "Update bookings" },
    { name: "booking.delete", description: "Delete bookings" },
    { name: "user.manage", description: "Manage users" },
    { name: "role.manage", description: "Manage roles and permissions" },
    { name: "booking.read.own", description: "View own bookings" },
    { name: "booking.update.own", description: "Update own bookings" },
    { name: "booking.cancel.own", description: "Cancel own bookings" },
    { name: "audit.read", description: "View audit history" },
];

// 2. Define roles and their permissions
const roles = [
    {
        name: "Admin",
        Description: "Full system access",
        permissions: [
            "booking.read",
            "booking.create",
            "booking.update",
            "booking.delete",
            "user.manage",
            "role.manage",
            "audit.read",
        ],
    },
    {
        name: "Manager",
        Description: "Manage all bookings",
        permissions: [
            "booking.read",
            "booking.create",
            "booking.update",
            "booking.delete",
        ],
    },
    {
        name: "Staff",
        Description: "Create, view and update bookings",
        permissions: [
            "booking.read",
            "booking.create",
            "booking.update",
        ],
    },
    {
        name: "Viewer",
        Description: "Read-only access to bookings",
        permissions: [
            "booking.read",
        ],
    },
    {
        name: "Customer",
        Description: "Manage own bookings",
        permissions: [
            "booking.create",
            "booking.read.own",
            "booking.update.own",
            "booking.cancel.own",
        ],
    },
    {
        name: "Auditor",
        Description: "View bookings and audit history",
        permissions: [
            "booking.read",
            "audit.read",
        ],
    },
];

async function main() {

    // 3. Create or update permissions
    const permissionRecords = {};

    for (const permission of permissions) {
        const record = await prisma.permission.upsert({
            where: {
                name: permission.name,
            },
            update: {
                description: permission.description,
            },
            create: permission,
        });

        permissionRecords[permission.name] = record;
    }

    // 4. Create roles and assign permissions
    for (const roleData of roles) {

        let role = await prisma.role.findFirst({
            where: {
                name: roleData.name,
            },
        });

        // Create role if it does not exist
        if (!role) {
            role = await prisma.role.create({
                data: {
                    name: roleData.name,
                    Description: roleData.Description,
                },
            });
        } else {
            // Update existing role description
            role = await prisma.role.update({
                where: {
                    id: role.id,
                },
                data: {
                    Description: roleData.Description,
                },
            });
        }

        // 5. Map permissions to roles
        const assignedPermissionIds = [];

        for (const permissionName of roleData.permissions) {

            const permission = permissionRecords[permissionName];

            if (!permission) {
                throw new Error(
                    `Permission not found: ${permissionName}`
                );
            }

            assignedPermissionIds.push(permission.id);

            await prisma.rolePermission.upsert({
                where: {
                    roleId_permissionId: {
                        roleId: role.id,
                        permissionId: permission.id,
                    },
                },
                update: {},
                create: {
                    roleId: role.id,
                    permissionId: permission.id,
                },
            });
        }

        // 6. Remove permissions no longer assigned to this role
        await prisma.rolePermission.deleteMany({
            where: {
                roleId: role.id,
                permissionId: {
                    notIn: assignedPermissionIds,
                },
            },
        });
    }

    console.log(
        "6 Roles, 10 Permissions and Role-Permission mappings seeded successfully!"
    );
}

main()
    .catch((error) => {
        console.error("Seeding error:", error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
