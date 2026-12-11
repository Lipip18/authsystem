
const API_URL = import.meta.env.VITE_BOOKING_API_URL;

// Get bookings with pagination, search and filters
export const getBookings = async (params = {}) => {
    const queryParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
            queryParams.append(key, value);
        }
    });

    const query = queryParams.toString();

    const response = await fetch(
        `${API_URL}${query ? `?${query}` : ""}`,
        {
            method: "GET",
            credentials: "include",
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to fetch bookings");
    }

    return data;
};

// Create a new booking
export const createBooking = async (bookingData) => {
    const response = await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(bookingData),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to create booking");
    }

    return data;
};

// Update an existing booking
export const updateBooking = async (id, bookingData) => {
    const response = await fetch(`${API_URL}/${id}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(bookingData),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to update booking");
    }

    return data;
};
// Soft delete a booking
export const deleteBooking = async (id) => {
    const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        credentials: "include",
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to delete booking");
    }

    return data;
};
const handleDeleteBooking = async (id) => {
    const confirmDelete = window.confirm(
        "Are you sure you want to delete this booking?"
    );

    if (!confirmDelete) return;

    try {
        await deleteBooking(id);
        setSuccess("Booking deleted successfully!");
        setError("");
        fetchBookings();
    } catch (error) {
        setError(error.message);
        setSuccess("");
    }
};

// Get deleted bookings
export const getTrashBookings = async () => {
    const response = await fetch(`${API_URL}/trash`, {
        method: "GET",
        credentials: "include",
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to fetch deleted bookings");
    }

    return data;
};

// Restore deleted booking
export const restoreBooking = async (id) => {
    const response = await fetch(`${API_URL}/${id}/restore`, {
        method: "PATCH",
        credentials: "include",
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to restore booking");
    }

    return data;
};

// Get logged-in customer's own bookings
export const getMyBookings = async () => {
    const response = await fetch(`${API_URL}/my`, {
        method: "GET",
        credentials: "include",
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to fetch your bookings");
    }

    return data;
};

// Update logged-in customer's own booking
export const updateMyBooking = async (id, bookingData) => {
    const response = await fetch(`${API_URL}/my/${id}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(bookingData),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to update your booking");
    }

    return data;
};

// Cancel logged-in customer's own booking
export const cancelMyBooking = async (id) => {
    const response = await fetch(`${API_URL}/my/${id}/cancel`, {
        method: "PATCH",
        credentials: "include",
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to cancel your booking");
    }

    return data;
};
