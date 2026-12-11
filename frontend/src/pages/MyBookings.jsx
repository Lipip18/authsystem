
import { useEffect, useState } from "react";

import {
    cancelMyBooking,
    createBooking,
    getMyBookings,
    updateMyBooking
} from "../services/booking.services.js";

function MyBookings() {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [editingBooking, setEditingBooking] = useState(null);
    const [showBookingForm, setShowBookingForm] = useState(false);

    const [newBooking, setNewBooking] = useState({
        personName: "",
        age: "",
        address: "",
        contactNumber: "",
        bookingDate: ""
    });

    // Fetch customer's bookings
    const fetchMyBookings = async () => {
        try {
            setLoading(true);

            const result = await getMyBookings();
            setBookings(result.bookings || result.data || []);
            setError("");
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMyBookings();
    }, []);

    // Handle new booking form input
    const handleNewBookingChange = (e) => {
        const { name, value } = e.target;

        setNewBooking((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    // Create customer's booking
    const handleCreateBooking = async (e) => {
        e.preventDefault();

        try {
            await createBooking({
                ...newBooking,
                age: Number(newBooking.age)
            });

            setSuccess("Booking created successfully!");
            setError("");

            setNewBooking({
                personName: "",
                age: "",
                address: "",
                contactNumber: "",
                bookingDate: ""
            });

            setShowBookingForm(false);

            await fetchMyBookings();
        } catch (error) {
            setError(error.message);
            setSuccess("");
        }
    };

    // Prepare booking details for editing
    const handleEdit = (booking) => {
        setEditingBooking({
            id: booking.id,
            personName: booking.personName || "",
            age: booking.age ?? "",
            address: booking.address || "",
            contactNumber: booking.contactNumber || "",
            bookingDate: booking.bookingDate
                ? booking.bookingDate.slice(0, 10)
                : ""
        });

        setShowBookingForm(false);
        setError("");
        setSuccess("");
    };

    // Update customer's booking
    const handleUpdate = async (e) => {
        e.preventDefault();

        try {
            const { id, ...bookingData } = editingBooking;

            await updateMyBooking(id, {
                ...bookingData,
                age: Number(bookingData.age)
            });

            setSuccess("Booking updated successfully!");
            setError("");
            setEditingBooking(null);

            await fetchMyBookings();
        } catch (error) {
            setError(error.message);
            setSuccess("");
        }
    };

    // Cancel customer's booking
    const handleCancel = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to cancel this booking?"
        );

        if (!confirmed) return;

        try {
            await cancelMyBooking(id);

            setSuccess("Booking cancelled successfully!");
            setError("");

            await fetchMyBookings();
        } catch (error) {
            setError(error.message);
            setSuccess("");
        }
    };

    if (loading) {
        return <p>Loading your bookings...</p>;
    }

    return (
        <div className="dashboard-container">
            <h1>My Bookings</h1>

            {error && (
                <p className="error-message">{error}</p>
            )}

            {success && <p>{success}</p>}

            {/* Add Booking Button */}
            {!showBookingForm && !editingBooking && (
                <button
                    type="button"
                    onClick={() => {
                        setShowBookingForm(true);
                        setError("");
                        setSuccess("");
                    }}
                >
                    Add Booking
                </button>
            )}

            {/* Add Booking Form */}
            {showBookingForm && (
                <form onSubmit={handleCreateBooking}>
                    <h2>Add New Booking</h2>

                    <div>
                        <label>Person Name</label>
                        <input
                            type="text"
                            name="personName"
                            value={newBooking.personName}
                            onChange={handleNewBookingChange}
                            required
                        />
                    </div>

                    <div>
                        <label>Age</label>
                        <input
                            type="number"
                            name="age"
                            min="1"
                            value={newBooking.age}
                            onChange={handleNewBookingChange}
                            required
                        />
                    </div>

                    <div>
                        <label>Address</label>
                        <textarea
                            name="address"
                            value={newBooking.address}
                            onChange={handleNewBookingChange}
                            required
                        />
                    </div>

                    <div>
                        <label>Contact Number</label>
                        <input
                            type="text"
                            name="contactNumber"
                            value={newBooking.contactNumber}
                            onChange={handleNewBookingChange}
                            required
                        />
                    </div>

                    <div>
                        <label>Booking Date</label>
                        <input
                            type="date"
                            name="bookingDate"
                            value={newBooking.bookingDate}
                            onChange={handleNewBookingChange}
                            min={new Date().toISOString().slice(0, 10)}
                            required
                        />
                    </div>

                    <button type="submit">
                        Create Booking
                    </button>

                    <button
                        type="button"
                        onClick={() => setShowBookingForm(false)}
                    >
                        Cancel
                    </button>
                </form>
            )}

            {/* Edit Booking Form */}
            {editingBooking && (
                <form onSubmit={handleUpdate}>
                    <h2>Edit My Booking</h2>

                    <div>
                        <label>Person Name</label>
                        <input
                            type="text"
                            value={editingBooking.personName}
                            onChange={(e) =>
                                setEditingBooking({
                                    ...editingBooking,
                                    personName: e.target.value
                                })
                            }
                            required
                        />
                    </div>

                    <div>
                        <label>Age</label>
                        <input
                            type="number"
                            min="1"
                            value={editingBooking.age}
                            onChange={(e) =>
                                setEditingBooking({
                                    ...editingBooking,
                                    age: e.target.value
                                })
                            }
                            required
                        />
                    </div>

                    <div>
                        <label>Address</label>
                        <textarea
                            value={editingBooking.address}
                            onChange={(e) =>
                                setEditingBooking({
                                    ...editingBooking,
                                    address: e.target.value
                                })
                            }
                            required
                        />
                    </div>

                    <div>
                        <label>Contact Number</label>
                        <input
                            type="text"
                            value={editingBooking.contactNumber}
                            onChange={(e) =>
                                setEditingBooking({
                                    ...editingBooking,
                                    contactNumber: e.target.value
                                })
                            }
                            required
                        />
                    </div>

                    <div>
                        <label>Booking Date</label>
                        <input
                            type="date"
                            value={editingBooking.bookingDate}
                            onChange={(e) =>
                                setEditingBooking({
                                    ...editingBooking,
                                    bookingDate: e.target.value
                                })
                            }
                            required
                        />
                    </div>

                    <button type="submit">
                        Save Changes
                    </button>

                    <button
                        type="button"
                        onClick={() => setEditingBooking(null)}
                    >
                        Cancel Edit
                    </button>
                </form>
            )}

            {/* Customer Booking List */}
            {bookings.length === 0 ? (
                <p>You have no bookings yet.</p>
            ) : (
                <table>
                    <thead>
                        <tr>
                            <th>Person Name</th>
                            <th>Booking Date</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>

                    <tbody>
                        {bookings.map((booking) => (
                            <tr key={booking.id}>
                                <td>{booking.personName}</td>

                                <td>
                                    {new Date(
                                        booking.bookingDate
                                    ).toLocaleDateString()}
                                </td>

                                <td>{booking.status}</td>

                                <td>
                                    {booking.status === "PENDING" && (
                                        <>
                                            <button
                                                onClick={() =>
                                                    handleEdit(booking)
                                                }
                                            >
                                                Edit
                                            </button>

                                            <button
                                                onClick={() =>
                                                    handleCancel(booking.id)
                                                }
                                            >
                                                Cancel Booking
                                            </button>
                                        </>
                                    )}

                                    {booking.status === "CONFIRMED" && (
                                        <button
                                            onClick={() =>
                                                handleCancel(booking.id)
                                            }
                                        >
                                            Cancel Booking
                                        </button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}

export default MyBookings;
