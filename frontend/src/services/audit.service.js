
const API_URL = "http://localhost:5000/api/audit";

// Fetch audit logs with filters and pagination
export const getAuditLogs = async (params = {}) => {
    const query = new URLSearchParams(params).toString();

    const response = await fetch(`${API_URL}?${query}`, {
        method: "GET",
        credentials: "include",
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to fetch audit logs");
    }

    return data;
};

// Fetch audit history for a specific entity
export const getEntityAuditLogs = async (entity, entityId) => {
    const response = await fetch(
        `${API_URL}/${encodeURIComponent(entity)}/${encodeURIComponent(entityId)}`,
        {
            method: "GET",
            credentials: "include",
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Failed to fetch entity audit history");
    }

    return data;
};
