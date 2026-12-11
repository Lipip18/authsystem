
import { useEffect, useState } from "react";

import {
    createRole,
    deleteRole,
    getPermissions,
    getRoles,
    updateRole,
    updateRolePermissions
} from "../services/role.service.js";

function Roles() {
    const [roles, setRoles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");

    const [editingRoleId, setEditingRoleId] = useState(null);

    const [permissions, setPermissions] = useState([]);
    const [selectedPermissionIds, setSelectedPermissionIds] = useState([]);
    const [selectedRole, setSelectedRole] = useState(null);

    const [savingPermissions, setSavingPermissions] = useState(false);

    // Fetch all roles
    const fetchRoles = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await getRoles();

            setRoles(response.data || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Fetch all permissions
    const fetchPermissions = async () => {
        try {
            const response = await getPermissions();

            setPermissions(response.data || []);
        } catch (err) {
            setError(err.message);
        }
    };

    // Load roles and permissions when page opens
    useEffect(() => {
        fetchRoles();
        fetchPermissions();
    }, []);

    // Create or update role
    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            setError("");
            setSuccess("");

            if (!name.trim()) {
                setError("Role name is required");
                return;
            }

            const roleData = {
                name: name.trim(),
                Description: description.trim()
            };

            if (editingRoleId) {
                await updateRole(editingRoleId, roleData);
                setSuccess("Role updated successfully");
            } else {
                await createRole(roleData);
                setSuccess("Role created successfully");
            }

            setName("");
            setDescription("");
            setEditingRoleId(null);

            await fetchRoles();
        } catch (err) {
            setError(err.message);
        }
    };

    // Edit role
    const handleEdit = (role) => {
        setEditingRoleId(role.id);
        setName(role.name);
        setDescription(role.Description || "");

        setError("");
        setSuccess("");
    };

    // Open permission management
    const handleManagePermissions = (role) => {
        setSelectedRole(role);

        const assignedPermissionIds =
            role.rolePermissions?.map(
                (item) => item.permission.id
            ) || [];

        setSelectedPermissionIds(assignedPermissionIds);

        setError("");
        setSuccess("");
    };

    // Select or deselect permission
    const handlePermissionChange = (permissionId, checked) => {
        if (checked) {
            setSelectedPermissionIds((prev) =>
                prev.includes(permissionId)
                    ? prev
                    : [...prev, permissionId]
            );
        } else {
            setSelectedPermissionIds((prev) =>
                prev.filter((id) => id !== permissionId)
            );
        }
    };

    // Save role permissions
    const handleSavePermissions = async () => {
        if (!selectedRole) {
            setError("Please select a role first");
            return;
        }

        try {
            setSavingPermissions(true);
            setError("");
            setSuccess("");

            await updateRolePermissions(
                selectedRole.id,
                selectedPermissionIds
            );

            setSuccess(
                `Permissions updated successfully for ${selectedRole.name}`
            );

            setSelectedRole(null);
            setSelectedPermissionIds([]);

            await fetchRoles();
        } catch (err) {
            setError(err.message);
        } finally {
            setSavingPermissions(false);
        }
    };

    // Cancel permission management
    const handleCancelPermissions = () => {
        setSelectedRole(null);
        setSelectedPermissionIds([]);
        setError("");
    };

    // Delete role
    const handleDelete = async (role) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete ${role.name}?`
        );

        if (!confirmed) return;

        try {
            setError("");
            setSuccess("");

            await deleteRole(role.id);

            setSuccess("Role deleted successfully");

            await fetchRoles();
        } catch (err) {
            setError(err.message);
        }
    };

    // Cancel role editing
    const handleCancelEdit = () => {
        setEditingRoleId(null);
        setName("");
        setDescription("");
        setError("");
    };

    if (loading) {
        return <p>Loading roles...</p>;
    }

    return (
        <div style={{ padding: "20px" }}>
            <h2>Role Management</h2>

            {error && (
                <p style={{ color: "red" }}>{error}</p>
            )}

            {success && (
                <p style={{ color: "green" }}>{success}</p>
            )}

            {/* Create / Edit Role */}
            <h3>
                {editingRoleId ? "Edit Role" : "Create New Role"}
            </h3>

            <form onSubmit={handleSubmit}>
                <div>
                    <label>Role Name</label>
                    <br />

                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Enter role name"
                        required
                    />
                </div>

                <br />

                <div>
                    <label>Description</label>
                    <br />

                    <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Enter role description"
                    />
                </div>

                <br />

                <button type="submit">
                    {editingRoleId ? "Update Role" : "Create Role"}
                </button>

                {editingRoleId && (
                    <button
                        type="button"
                        onClick={handleCancelEdit}
                    >
                        Cancel
                    </button>
                )}
            </form>

            <hr />

            {/* Existing Roles */}
            <h3>Existing Roles</h3>

            <table border="1" cellPadding="10">
                <thead>
                    <tr>
                        <th>Role Name</th>
                        <th>Description</th>
                        <th>Assigned Users</th>
                        <th>Actions</th>
                    </tr>
                </thead>

                <tbody>
                    {roles.map((role) => (
                        <tr key={role.id}>
                            <td>{role.name}</td>

                            <td>{role.Description || "-"}</td>

                            <td>
                                {role._count?.userRoles ?? 0}
                            </td>

                            <td>
                                <button
                                    type="button"
                                    onClick={() => handleEdit(role)}
                                >
                                    Edit
                                </button>

                                {" "}

                                <button
                                    type="button"
                                    onClick={() =>
                                        handleManagePermissions(role)
                                    }
                                >
                                    Manage Permissions
                                </button>

                                {" "}

                                <button
                                    type="button"
                                    onClick={() => handleDelete(role)}
                                >
                                    Delete
                                </button>
                            </td>
                        </tr>
                    ))}

                    {roles.length === 0 && (
                        <tr>
                            <td colSpan="4">
                                No roles found
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>

            {/* Permission Management */}
            {selectedRole && (
                <div style={{ marginTop: "30px" }}>
                    <hr />

                    <h3>
                        Manage Permissions: {selectedRole.name}
                    </h3>

                    {permissions.length === 0 ? (
                        <p>No permissions available.</p>
                    ) : (
                        permissions.map((permission) => (
                            <div key={permission.id}>
                                <label>
                                    <input
                                        type="checkbox"
                                        checked={selectedPermissionIds.includes(
                                            permission.id
                                        )}
                                        onChange={(e) =>
                                            handlePermissionChange(
                                                permission.id,
                                                e.target.checked
                                            )
                                        }
                                    />

                                    {" "}

                                    {permission.name}
                                </label>
                            </div>
                        ))
                    )}

                    <br />

                    <button
                        type="button"
                        onClick={handleSavePermissions}
                        disabled={savingPermissions}
                    >
                        {savingPermissions
                            ? "Saving..."
                            : "Save Permissions"}
                    </button>

                    {" "}

                    <button
                        type="button"
                        onClick={handleCancelPermissions}
                        disabled={savingPermissions}
                    >
                        Cancel
                    </button>
                </div>
            )}
        </div>
    );
}

export default Roles;
