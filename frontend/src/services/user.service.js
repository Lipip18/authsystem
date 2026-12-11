
const API_URL = "http://localhost:5000/api/users";

// Get all users
export const getUsers = async (params = {}) => {
    const query = new URLSearchParams(params).toString();

    const response = await fetch(`${API_URL}?${query}`, {
        method: "GET",
        credentials: "include"
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to fetch users");
    }

    return data;
};

// Get single user
export const getUserById = async (id) => {
    const response = await fetch(`${API_URL}/${id}`, {
        method: "GET",
        credentials: "include"
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to fetch user");
    }

    return data;
};

// Update user status
export const updateUserStatus = async (id, isActive) => {
    const response = await fetch(`${API_URL}/${id}/status`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify({ is_Active: isActive })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to update user status");
    }

    return data;
};

// Delete user
export const deleteUser = async (id) => {
    const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        credentials: "include"
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to delete user");
    }

    return data;
};

// Assign roles
export const assignRoles = async (id, roleIds) => {
    const response = await fetch(`${API_URL}/${id}/roles`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify({ roleIds })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to assign roles");
    }

    return data;
};

// Remove role
export const removeRole = async (id, roleId) => {
    const response = await fetch(`${API_URL}/${id}/roles/${roleId}`, {
        method: "DELETE",
        credentials: "include"
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to remove role");
    }

    return data;
};

// Get all available roles
export const getRoles = async () => {
    const response = await fetch("http://localhost:5000/api/roles", {
        method: "GET",
        credentials: "include"
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to fetch roles");
    }

    return data;
};
