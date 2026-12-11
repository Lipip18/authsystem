
import { useEffect, useState } from "react";
import { getAuditLogs } from "../services/audit.service.js";

function AuditLogs() {
    const [logs, setLogs] = useState([]);
    const [pagination, setPagination] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [page, setPage] = useState(1);

    const [filters, setFilters] = useState({
        action: "",
        entity: "",
        userId: ""
    });

    const [appliedFilters, setAppliedFilters] = useState({
        action: "",
        entity: "",
        userId: ""
    });

    // Fetch audit logs
    const fetchAuditLogs = async () => {
        try {
            setLoading(true);
            setError("");

            const result = await getAuditLogs({
                page,
                limit: 10,
                ...appliedFilters
            });

            setLogs(result.data || []);
            setPagination(result.pagination || null);
        } catch (error) {
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAuditLogs();
    }, [page, appliedFilters]);

    // Handle filter inputs
    const handleFilterChange = (e) => {
        const { name, value } = e.target;

        setFilters((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    // Apply filters
    const handleApplyFilters = (e) => {
        e.preventDefault();

        setPage(1);
        setAppliedFilters({ ...filters });
    };

    // Clear filters
    const handleClearFilters = () => {
        const emptyFilters = {
            action: "",
            entity: "",
            userId: ""
        };

        setFilters(emptyFilters);
        setAppliedFilters(emptyFilters);
        setPage(1);
    };

    return (
        <div className="dashboard-container">
            <h1>Audit Logs</h1>

            <p>
                View system activities and track user actions.
            </p>

            {error && (
                <p className="error-message">{error}</p>
            )}

            {/* Filters */}
            <form onSubmit={handleApplyFilters}>
                <div>
                    <label>Action</label>

                    <input
                        type="text"
                        name="action"
                        placeholder="Enter action"
                        value={filters.action}
                        onChange={handleFilterChange}
                    />
                </div>

                <div>
                    <label>Entity</label>

                    <select
                        name="entity"
                        value={filters.entity}
                        onChange={handleFilterChange}
                    >
                        <option value="">All Entities</option>
                        <option value="Booking">Booking</option>
                        <option value="User">User</option>
                        <option value="Role">Role</option>
                    </select>
                </div>

                <div>
                    <label>User ID</label>

                    <input
                        type="text"
                        name="userId"
                        placeholder="Enter User ID"
                        value={filters.userId}
                        onChange={handleFilterChange}
                    />
                </div>

                <button type="submit">
                    Apply Filters
                </button>

                <button
                    type="button"
                    onClick={handleClearFilters}
                >
                    Clear Filters
                </button>
            </form>

            <hr />

            {/* Audit Logs Table */}
            <h2>Activity History</h2>

            {loading ? (
                <p>Loading audit logs...</p>
            ) : logs.length === 0 ? (
                <p>No audit logs found.</p>
            ) : (
                <table>
                    <thead>
                        <tr>
                            <th>Action</th>
                            <th>Entity</th>
                            <th>Entity ID</th>
                            <th>User</th>
                            <th>Email</th>
                            <th>Date & Time</th>
                        </tr>
                    </thead>

                    <tbody>
                        {logs.map((log) => (
                            <tr key={log.id}>
                                <td>{log.action}</td>
                                <td>{log.entity}</td>
                                <td>{log.entityId}</td>

                                <td>
                                    {log.user?.name || "Unknown"}
                                </td>

                                <td>
                                    {log.user?.email || "N/A"}
                                </td>

                                <td>
                                    {new Date(
                                        log.createdAt
                                    ).toLocaleString()}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            {/* Pagination */}
            {!loading && pagination && (
                <div>
                    <p>
                        Total Records: {pagination.totalRecords}
                    </p>

                    <button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => setPage((previous) => previous - 1)}
                    >
                        Previous
                    </button>

                    <span>
                        {" "} Page {pagination.currentPage} of {pagination.totalPages} {" "}
                    </span>

                    <button
                        type="button"
                        disabled={page >= pagination.totalPages}
                        onClick={() => setPage((previous) => previous + 1)}
                    >
                        Next
                    </button>
                </div>
            )}
        </div>
    );
}

export default AuditLogs;
