const API_URL = import.meta.env.VITE_API_BASE_URL;

export const signupUser = async (formData) => {
    const response = await fetch(`${API_URL}/signup`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(formData),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Signup failed");
    }

    return data;
};
export const loginUser = async (formData) => {
    const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(formData),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Login failed");
    }

    return data;
};


export const getCurrentUser = async () => {
    let response = await fetch(`${API_URL}/me`, {
        method: "GET",
        credentials: "include",
    });

    // If access token expired, request a new one
    if (response.status === 401) {
        const refreshResponse = await fetch(`${API_URL}/refresh`, {
            method: "POST",
            credentials: "include",
        });

        if (!refreshResponse.ok) {
            throw new Error("Session expired. Please login again.");
        }

        // Retry current user request with new access token
        response = await fetch(`${API_URL}/me`, {
            method: "GET",
            credentials: "include",
        });
    }

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Authentication required");
    }

    return data;
};

export const logoutUser = async () => {
    const response = await fetch(`${API_URL}/logout`, {
        method: "POST",
        credentials: "include",
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Logout failed");
    }

    return data;
};