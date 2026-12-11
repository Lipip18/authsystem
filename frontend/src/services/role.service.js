
const API_URL = "http://localhost:5000/api/roles";

// Get all roles
export const getRoles = async () => {
    const response = await fetch(API_URL, {
        credentials: "include"
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to fetch roles");
    }

    return data;
};

// Get all permissions
export const getPermissions = async () => {
    const response = await fetch(`${API_URL}/permissions`, {
        credentials: "include"
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to fetch permissions");
    }

    return data;
};

// Create role
export const createRole = async (roleData) => {
    const response = await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify(roleData)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to create role");
    }

    return data;
};

// Update role
export const updateRole = async (id, roleData) => {
    const response = await fetch(`${API_URL}/${id}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify(roleData)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to update role");
    }

    return data;
};

// Delete role
export const deleteRole = async (id) => {
    const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        credentials: "include"
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to delete role");
    }

    return data;
};

// Update role permissions
export const updateRolePermissions = async (id, permissionIds) => {
    const response = await fetch(`${API_URL}/${id}/permissions`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        credentials: "include",
        body: JSON.stringify({ permissionIds })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to update permissions");
    }

    return data;
};
