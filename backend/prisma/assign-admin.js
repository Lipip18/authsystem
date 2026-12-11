
import { PrismaPg } from "@prisma/adapter-pg";
import "dotenv/config";
import { PrismaClient } from "../generated/prisma/client.js";

const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({ adapter });

async function main() {
    const email = "bob1123@gmail.com";

    const user = await prisma.user.findUnique({
        where: { email },
    });

    if (!user) {
        throw new Error("User not found");
    }

    const adminRole = await prisma.role.findFirst({
        where: { name: "Admin" },
    });

    if (!adminRole) {
        throw new Error("Admin role not found");
    }

    await prisma.userRole.upsert({
        where: {
            userId_roleId: {
                userId: user.id,
                roleId: adminRole.id,
            },
        },
        update: {},
        create: {
            userId: user.id,
            roleId: adminRole.id,
        },
    });

    console.log("Admin role assigned successfully!");
}

main()
    .catch((error) => {
        console.error("Error:", error);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
