
import { useEffect, useState } from "react";

import {
    getTrashBookings,
    restoreBooking
} from "../services/booking.services.js";

function TrashBookings() {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Fetch deleted bookings
    const fetchTrashBookings = async () => {
        try {
            setLoading(true);
            setError("");

            const data = await getTrashBookings();
            setBookings(data.bookings || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTrashBookings();
    }, []);

    // Restore booking
    const handleRestore = async (id) => {
        const confirmRestore = window.confirm(
            "Are you sure you want to restore this booking?"
        );

        if (!confirmRestore) return;

        try {
            setError("");
            setSuccess("");

            await restoreBooking(id);

            setSuccess("Booking restored successfully!");

            await fetchTrashBookings();
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div style={{ padding: "24px" }}>
            <h1>Recycle Bin</h1>

            <p>
                Here you can view and restore deleted bookings.
            </p>

            {success && (
                <p style={{ color: "green" }}>{success}</p>
            )}

            {error && (
                <p style={{ color: "red" }}>{error}</p>
            )}

            {loading ? (
                <p>Loading deleted bookings...</p>
            ) : (
                <table
                    border="1"
                    cellPadding="10"
                    cellSpacing="0"
                    width="100%"
                >
                    <thead>
                        <tr>
                            <th>Person Name</th>
                            <th>Age</th>
                            <th>Address</th>
                            <th>Contact</th>
                            <th>Booking Date</th>
                            <th>Status</th>
                            <th>Action</th>
                        </tr>
                    </thead>

                    <tbody>
                        {bookings.length === 0 ? (
                            <tr>
                                <td colSpan="7">
                                    No deleted bookings found.
                                </td>
                            </tr>
                        ) : (
                            bookings.map((booking) => (
                                <tr key={booking.id}>
                                    <td>{booking.personName}</td>
                                    <td>{booking.age}</td>
                                    <td>{booking.address}</td>
                                    <td>{booking.contactNumber}</td>
                                    <td>
                                        {new Date(
                                            booking.bookingDate
                                        ).toLocaleDateString()}
                                    </td>
                                    <td>{booking.status}</td>
                                    <td>
                                        <button
                                            onClick={() =>
                                                handleRestore(booking.id)
                                            }
                                        >
                                            Restore
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            )}
        </div>
    );
}

export default TrashBookings;
