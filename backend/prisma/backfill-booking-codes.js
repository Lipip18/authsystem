
import { randomBytes } from "node:crypto";
import { prisma } from "../src/config/prisma.js";

const generateBookingCode = () => {
    return `BK-${randomBytes(5).toString("hex").toUpperCase()}`;
};

const backfillBookingCodes = async () => {
    try {
        const bookings = await prisma.booking.findMany({
            where: {
                bookingCode: null,
            },
            select: {
                id: true,
            },
        });

        console.log(`Found ${bookings.length} bookings without Booking Code.`);

        let updatedCount = 0;

        for (const booking of bookings) {
            let updated = false;

            while (!updated) {
                try {
                    await prisma.booking.update({
                        where: {
                            id: booking.id,
                        },
                        data: {
                            bookingCode: generateBookingCode(),
                        },
                    });

                    updated = true;
                    updatedCount++;
                } catch (error) {
                    // Retry only if generated Booking Code already exists
                    if (error.code !== "P2002") {
                        throw error;
                    }
                }
            }
        }

        console.log(`Successfully generated ${updatedCount} Booking Codes.`);
    } catch (error) {
        console.error("Booking Code backfill failed:", error);
        process.exitCode = 1;
    } finally {
        await prisma.$disconnect();
    }
};

backfillBookingCodes();
