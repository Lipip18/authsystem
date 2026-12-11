
import { useEffect, useState } from "react";

import {
    createBooking,
    deleteBooking,
    getBookings,
    updateBooking
} from "../services/booking.services.js";

import { getCurrentUser } from "../services/auth.service.js";

// Allowed status transitions
const statusTransitions = {
    PENDING: ["CONFIRMED", "CANCELLED"],
    CONFIRMED: ["COMPLETED", "CANCELLED"],
    CANCELLED: [],
    COMPLETED: [],
};

// Format date as DD/MM/YYYY
const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
};

function Bookings() {
    const [bookings, setBookings] = useState([]);
    const [pagination, setPagination] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [currentUser, setCurrentUser] = useState(null);
    const [userLoading, setUserLoading] = useState(true);

    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");

    // Sorting states
    const [sortBy, setSortBy] = useState("created_at");
    const [sortOrder, setSortOrder] = useState("desc");

    const [page, setPage] = useState(1);
    const [showForm, setShowForm] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [formData, setFormData] = useState({
        personName: "",
        age: "",
        address: "",
        contactNumber: "",
        bookingDate: "",
        status: "PENDING",
    });

    // Fetch current user and permissions
    useEffect(() => {
        const fetchCurrentUser = async () => {
            try {
                const result = await getCurrentUser();
                setCurrentUser(result.user);
            } catch (error) {
                console.error("Failed to fetch current user:", error);
                setCurrentUser(null);
            } finally {
                setUserLoading(false);
            }
        };

        fetchCurrentUser();
    }, []);

    // Permission checks
    const canCreateBooking =
        currentUser?.permissions?.includes("booking.create");

    const canUpdateBooking =
        currentUser?.permissions?.includes("booking.update");

    const canDeleteBooking =
        currentUser?.permissions?.includes("booking.delete");

    const canShowActions = canUpdateBooking || canDeleteBooking;

    // Fetch bookings
    const fetchBookings = async () => {
        try {
            setLoading(true);
            setError("");

            const data = await getBookings({
                page,
                limit: 10,
                search,
                status,
                sortBy,
                sortOrder,
            });

            setBookings(data.bookings);
            setPagination(data.pagination);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Fetch when filters, sorting or page changes
    useEffect(() => {
        fetchBookings();
    }, [page, search, status, sortBy, sortOrder]);

    // Handle form changes
    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    // Edit booking
    const handleEditClick = (booking) => {
        setEditingId(booking.id);

        setFormData({
            personName: booking.personName || "",
            age: booking.age ?? "",
            address: booking.address || "",
            contactNumber: booking.contactNumber || "",
            bookingDate: booking.bookingDate
                ? new Date(booking.bookingDate)
                    .toISOString()
                    .slice(0, 10)
                : "",
            status: booking.status || "PENDING",
        });

        setShowForm(true);
        setError("");
        setSuccess("");
    };

    // Reset form
    const resetForm = () => {
        setFormData({
            personName: "",
            age: "",
            address: "",
            contactNumber: "",
            bookingDate: "",
            status: "PENDING",
        });

        setEditingId(null);
        setShowForm(false);
    };

    // Create or update booking
    const handleCreateBooking = async (e) => {
        e.preventDefault();

        try {
            setSubmitting(true);
            setError("");
            setSuccess("");

            const payload = {
                personName: formData.personName,
                age: Number(formData.age),
                address: formData.address,
                contactNumber: formData.contactNumber,
                bookingDate: formData.bookingDate,
            };

            if (editingId) {
                await updateBooking(editingId, {
                    ...payload,
                    status: formData.status,
                });

                setSuccess("Booking updated successfully!");
            } else {
                await createBooking(payload);

                setSuccess("Booking created successfully!");
            }

            resetForm();

            if (page !== 1) {
                setPage(1);
            } else {
                await fetchBookings();
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    };

    // Delete booking (Soft Delete)
    const handleDeleteBooking = async (id) => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this booking?"
        );

        if (!confirmDelete) return;

        try {
            setError("");
            setSuccess("");

            await deleteBooking(id);

            setSuccess("Booking deleted successfully!");

            await fetchBookings();
        } catch (err) {
            setError(err.message);
        }
    };

    // Pagination record range
    const totalRecords = pagination?.totalBookings || 0;
    const limit = pagination?.limit || 10;

    const startRecord = totalRecords === 0
        ? 0
        : (page - 1) * limit + 1;

    const endRecord = Math.min(page * limit, totalRecords);

    return (
        <div style={{ padding: "24px" }}>
            <h1>Booking Management</h1>

            {/* Add Booking - Only users with booking.create permission */}
            {!userLoading && canCreateBooking && (
                <button
                    onClick={() => {
                        if (showForm) {
                            resetForm();
                        } else {
                            setEditingId(null);

                            setFormData({
                                personName: "",
                                age: "",
                                address: "",
                                contactNumber: "",
                                bookingDate: "",
                                status: "PENDING",
                            });

                            setShowForm(true);
                        }

                        setError("");
                        setSuccess("");
                    }}
                >
                    {showForm ? "Close Form" : "Add Booking"}
                </button>
            )}

            {success && (
                <p style={{ color: "green" }}>{success}</p>
            )}

            {showForm && (
                <form
                    onSubmit={handleCreateBooking}
                    style={{
                        marginTop: "20px",
                        marginBottom: "20px",
                    }}
                >
                    <h2>
                        {editingId ? "Edit Booking" : "New Booking"}
                    </h2>

                    <div>
                        <input
                            name="personName"
                            placeholder="Person Name"
                            value={formData.personName}
                            onChange={handleChange}
                            required
                            minLength="2"
                        />
                    </div>

                    <div>
                        <input
                            name="age"
                            type="number"
                            placeholder="Age"
                            value={formData.age}
                            onChange={handleChange}
                            required
                            min="0"
                        />
                    </div>

                    <div>
                        <input
                            name="address"
                            placeholder="Address"
                            value={formData.address}
                            onChange={handleChange}
                            required
                            minLength="5"
                        />
                    </div>

                    <div>
                        <input
                            name="contactNumber"
                            type="tel"
                            placeholder="Contact Number"
                            value={formData.contactNumber}
                            onChange={handleChange}
                            required
                            minLength="10"
                        />
                    </div>

                    <div>
                        <input
                            name="bookingDate"
                            type="date"
                            value={formData.bookingDate}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    {/* Status Update - Edit Only */}
                    {editingId && (
                        <div style={{ marginTop: "10px" }}>
                            <label>
                                Booking Status:{" "}
                            </label>

                            <select
                                name="status"
                                value={formData.status}
                                onChange={handleChange}
                                disabled={
                                    statusTransitions[formData.status]?.length === 0
                                }
                            >
                                <option value={formData.status}>
                                    {formData.status}
                                </option>

                                {statusTransitions[formData.status]?.map(
                                    (nextStatus) => (
                                        <option
                                            key={nextStatus}
                                            value={nextStatus}
                                        >
                                            {nextStatus}
                                        </option>
                                    )
                                )}
                            </select>
                        </div>
                    )}

                    <div style={{ marginTop: "15px" }}>
                        <button
                            type="submit"
                            disabled={submitting}
                        >
                            {submitting
                                ? "Saving..."
                                : editingId
                                    ? "Update Booking"
                                    : "Save Booking"}
                        </button>

                        <button
                            type="button"
                            onClick={resetForm}
                            disabled={submitting}
                            style={{ marginLeft: "8px" }}
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            <hr />

            {/* Search */}
            <input
                type="text"
                placeholder="Search by name or contact..."
                value={search}
                onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                }}
                style={{
                    padding: "10px",
                    marginBottom: "20px",
                    width: "300px",
                }}
            />

            {/* Status Filter */}
            <select
                value={status}
                onChange={(e) => {
                    setStatus(e.target.value);
                    setPage(1);
                }}
                style={{
                    padding: "10px",
                    marginLeft: "10px",
                    marginBottom: "20px",
                }}
            >
                <option value="">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
            </select>

            {/* Sorting */}
            <select
                value={`${sortBy}-${sortOrder}`}
                onChange={(e) => {
                    const [field, order] = e.target.value.split("-");

                    setSortBy(field);
                    setSortOrder(order);
                    setPage(1);
                }}
                style={{
                    padding: "10px",
                    marginLeft: "10px",
                    marginBottom: "20px",
                }}
            >
                <option value="created_at-desc">
                    Newest First
                </option>

                <option value="created_at-asc">
                    Oldest First
                </option>

                <option value="personName-asc">
                    Person Name (A-Z)
                </option>

                <option value="personName-desc">
                    Person Name (Z-A)
                </option>

                <option value="bookingDate-desc">
                    Booking Date (Newest)
                </option>

                <option value="bookingDate-asc">
                    Booking Date (Oldest)
                </option>
            </select>

            {loading && <p>Loading bookings...</p>}

            {error && (
                <p style={{ color: "red" }}>{error}</p>
            )}

            {!loading && !error && (
                <>
                    <table
                        border="1"
                        cellPadding="10"
                        cellSpacing="0"
                        width="100%"
                    >
                        <thead>
                            <tr>
                                <th>Booking ID</th>
                                <th>Person Name</th>
                                <th>Age</th>
                                <th>Address</th>
                                <th>Contact</th>
                                <th>Booking Date</th>
                                <th>Created Date</th>
                                <th>Status</th>

                                {!userLoading && canShowActions && (
                                    <th>Actions</th>
                                )}
                            </tr>
                        </thead>

                        <tbody>
                            {bookings.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={
                                            canShowActions ? 9 : 8
                                        }
                                    >
                                        No bookings found
                                    </td>
                                </tr>
                            ) : (
                                bookings.map((booking) => (
                                    <tr key={booking.id}>
                                        <td>
                                            {booking.bookingCode || "-"}
                                        </td>

                                        <td>{booking.personName}</td>
                                        <td>{booking.age}</td>
                                        <td>{booking.address}</td>
                                        <td>{booking.contactNumber}</td>

                                        <td>
                                            {formatDate(booking.bookingDate)}
                                        </td>

                                        <td>
                                            {formatDate(booking.created_at)}
                                        </td>

                                        <td>{booking.status}</td>

                                        {!userLoading && canShowActions && (
                                            <td>
                                                {canUpdateBooking && (
                                                    <button
                                                        onClick={() =>
                                                            handleEditClick(booking)
                                                        }
                                                    >
                                                        Edit
                                                    </button>
                                                )}

                                                {canDeleteBooking && (
                                                    <button
                                                        onClick={() =>
                                                            handleDeleteBooking(
                                                                booking.id
                                                            )
                                                        }
                                                        style={{
                                                            marginLeft: "8px",
                                                        }}
                                                    >
                                                        Delete
                                                    </button>
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>

                    {/* Pagination */}
                    {pagination && (
                        <div style={{ marginTop: "20px" }}>
                            <p>
                                Showing {startRecord} to {endRecord} of{" "}
                                {totalRecords} records
                            </p>

                            <button
                                disabled={page <= 1}
                                onClick={() => setPage(page - 1)}
                            >
                                Previous
                            </button>

                            <span style={{ margin: "0 15px" }}>
                                Page {pagination.currentPage} of{" "}
                                {Math.max(1, pagination.totalPages)}
                            </span>

                            <button
                                disabled={
                                    page >= pagination.totalPages ||
                                    totalRecords === 0
                                }
                                onClick={() => setPage(page + 1)}
                            >
                                Next
                            </button>

                            <p>
                                Total Records: {totalRecords}
                            </p>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

export default Bookings;
