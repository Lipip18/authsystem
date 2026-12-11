
import { useEffect, useState } from "react";

import {
    assignRoles,
    deleteUser,
    getRoles,
    getUsers,
    removeRole,
    updateUserStatus
} from "../services/user.service.js";
function Users() {
    const [users, setUsers] = useState([]);
    const [roles, setRoles] = useState([]);
    const [selectedRoleId, setSelectedRoleId] = useState({});

    const [pagination, setPagination] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);

    // Fetch users
    const fetchUsers = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getUsers({
                page,
                limit: 10,
                search
            });

            setUsers(response.data || []);
            setPagination(response.pagination || null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Fetch available roles
    const fetchRoles = async () => {
        try {
            const response = await getRoles();
            setRoles(response.data || []);
        } catch (err) {
            setError(err.message);
        }
    };

    // Fetch users whenever page or search changes
    useEffect(() => {
        fetchUsers();
    }, [page, search]);

    // Fetch roles when component loads
    useEffect(() => {
        fetchRoles();
    }, []);

    // Activate / Deactivate user
    const handleStatusChange = async (user) => {
        try {
            setError("");
            setSuccess("");

            await updateUserStatus(user.id, !user.is_Active);

            setSuccess("User status updated successfully.");

            fetchUsers();
        } catch (err) {
            setError(err.message);
        }
    };

    // Soft delete user
    const handleDelete = async (user) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete ${user.name}?`
        );

        if (!confirmed) return;

        try {
            setError("");
            setSuccess("");

            await deleteUser(user.id);

            setSuccess("User deleted successfully.");

            fetchUsers();
        } catch (err) {
            setError(err.message);
        }
    };

    // Assign role to user
    const handleAssignRole = async (user) => {
        const roleId = selectedRoleId[user.id];

        if (!roleId) {
            setError("Please select a role first.");
            return;
        }

        try {
            setError("");
            setSuccess("");

            await assignRoles(user.id, [roleId]);

            setSuccess("Role assigned successfully.");

            setSelectedRoleId((prev) => ({
                ...prev,
                [user.id]: ""
            }));

            fetchUsers();
        } catch (err) {
            setError(err.message);
        }
    };
    // Remove role from user
const handleRemoveRole = async (user, roleId, roleName) => {
    const confirmed = window.confirm(
        `Are you sure you want to remove ${roleName} from ${user.name}?`
    );

    if (!confirmed) return;

    try {
        setError("");
        setSuccess("");

        await removeRole(user.id, roleId);

        setSuccess(`${roleName} role removed successfully.`);

        fetchUsers();
    } catch (err) {
        setError(err.message);
    }
};

    return (
        <div style={{ padding: "24px" }}>
            <h2>User Management</h2>

            <input
                type="text"
                placeholder="Search by name or email..."
                value={search}
                onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                }}
                style={{
                    padding: "10px",
                    width: "300px",
                    marginBottom: "16px"
                }}
            />

            {error && (
                <p style={{ color: "red" }}>{error}</p>
            )}

            {success && (
                <p style={{ color: "green" }}>{success}</p>
            )}

            {loading ? (
                <p>Loading users...</p>
            ) : users.length === 0 ? (
                <p>No users found.</p>
            ) : (
                <table
                    border="1"
                    cellPadding="10"
                    cellSpacing="0"
                    style={{
                        width: "100%",
                        borderCollapse: "collapse"
                    }}
                >
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Roles</th>
                            <th>Status</th>
                            <th>Created Date</th>
                            <th>Actions</th>
                        </tr>
                    </thead>

                    <tbody>
                        {users.map((user) => (
                            <tr key={user.id}>
                                <td>{user.name}</td>

                                <td>{user.email}</td>

                                <td>
                                    <div>
    {user.userRoles?.length > 0 ? (
        user.userRoles.map((item) => (
            <div key={item.role.id} style={{ marginBottom: "5px" }}>
                <span>{item.role.name}</span>

                {" "}

                <button
                    onClick={() =>
                        handleRemoveRole(
                            user,
                            item.role.id,
                            item.role.name
                        )
                    }
                >
                    Remove
                </button>
            </div>
        ))
    ) : (
        "No Role"
    )}
</div>

                                    <select
                                        value={selectedRoleId[user.id] || ""}
                                        onChange={(e) =>
                                            setSelectedRoleId((prev) => ({
                                                ...prev,
                                                [user.id]: e.target.value
                                            }))
                                        }
                                    >
                                        <option value="">
                                            Select Role
                                        </option>

                                        {roles
                                            .filter(
                                                (role) =>
                                                    !user.userRoles?.some(
                                                        (item) =>
                                                            item.role.id === role.id
                                                    )
                                            )
                                            .map((role) => (
                                                <option
                                                    key={role.id}
                                                    value={role.id}
                                                >
                                                    {role.name}
                                                </option>
                                            ))}
                                    </select>

                                    <button
                                        onClick={() =>
                                            handleAssignRole(user)
                                        }
                                        disabled={!selectedRoleId[user.id]}
                                    >
                                        Assign
                                    </button>
                                </td>

                                <td>
                                    {user.is_Active
                                        ? "Active"
                                        : "Inactive"}
                                </td>

                                <td>
                                    {user.created_at
                                        ? new Date(
                                            user.created_at
                                        ).toLocaleDateString()
                                        : "-"}
                                </td>

                                <td>
                                    <button
                                        onClick={() =>
                                            handleStatusChange(user)
                                        }
                                    >
                                        {user.is_Active
                                            ? "Deactivate"
                                            : "Activate"}
                                    </button>

                                    {" "}

                                    <button
                                        onClick={() =>
                                            handleDelete(user)
                                        }
                                    >
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            {pagination && (
                <div style={{ marginTop: "20px" }}>
                    <button
                        disabled={page <= 1}
                        onClick={() => setPage((p) => p - 1)}
                    >
                        Previous
                    </button>

                    <span style={{ margin: "0 15px" }}>
                        Page {pagination.page} of{" "}
                        {pagination.totalPages}
                    </span>

                    <button
                        disabled={page >= pagination.totalPages}
                        onClick={() => setPage((p) => p + 1)}
                    >
                        Next
                    </button>
                </div>
            )}
        </div>
    );
}

export default Users;
