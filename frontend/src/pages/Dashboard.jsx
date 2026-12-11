
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    getCurrentUser,
    logoutUser
} from "../services/auth.service";

import { getDashboardStats } from "../services/dashboard.service";

import "./Auth.css";

function Dashboard() {
    const navigate = useNavigate();

    const [user, setUser] = useState(null);
    const [stats, setStats] = useState(null);

    const [loading, setLoading] = useState(true);
    const [statsLoading, setStatsLoading] = useState(true);

    const [error, setError] = useState("");
    const [statsError, setStatsError] = useState("");

    const fetchDashboard = async () => {
        try {
            setStatsLoading(true);
            setStatsError("");

            const result = await getDashboardStats();
            setStats(result.data);
        } catch (error) {
            setStatsError(error.message);
        } finally {
            setStatsLoading(false);
        }
    };

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const result = await getCurrentUser();
                setUser(result.user);
            } catch (error) {
                navigate("/login", { replace: true });
            } finally {
                setLoading(false);
            }
        };

        fetchUser();
        fetchDashboard();
    }, [navigate]);

    const handleLogout = async () => {
        try {
            await logoutUser();
            navigate("/login", { replace: true });
        } catch (error) {
            setError(error.message);
        }
    };

    if (loading) {
        return <p>Loading dashboard...</p>;
    }

    if (!user) {
        return null;
    }

    const permissions = user.permissions || [];

    const bookingStats = stats?.bookings;
    const userStats = stats?.users;
    const recentBookings = stats?.recentBookings || [];

    return (
        <div className="dashboard-container">
            <div className="dashboard-header">
                <h1>Dashboard</h1>

                <button
                    className="logout-button"
                    onClick={handleLogout}
                >
                    Logout
                </button>
            </div>

            <div className="dashboard-details">
                <h2>Welcome, {user.name}!</h2>

                <p><strong>Name:</strong> {user.name}</p>
                <p><strong>Email:</strong> {user.email}</p>

                <p>
                    <strong>Roles:</strong>{" "}
                    {user.roles?.join(", ")}
                </p>

                <hr />

                {/* Booking Statistics */}
                <h2>Booking Statistics</h2>

                {statsLoading ? (
                    <p>Loading booking statistics...</p>
                ) : statsError ? (
                    <p className="error-message">{statsError}</p>
                ) : bookingStats ? (
                    <div className="dashboard-menu">
                        <div>
                            <h3>Total Bookings</h3>
                            <p>{bookingStats.total}</p>
                        </div>

                        <div>
                            <h3>Pending</h3>
                            <p>{bookingStats.pending}</p>
                        </div>

                        <div>
                            <h3>Confirmed</h3>
                            <p>{bookingStats.confirmed}</p>
                        </div>

                        <div>
                            <h3>Completed</h3>
                            <p>{bookingStats.completed}</p>
                        </div>

                        <div>
                            <h3>Cancelled</h3>
                            <p>{bookingStats.cancelled}</p>
                        </div>

                        <div>
                            <h3>Deleted</h3>
                            <p>{bookingStats.deleted}</p>
                        </div>
                    </div>
                ) : null}

                {/* User Statistics */}
                <h2>User Statistics</h2>

                {!statsLoading && userStats && (
                    <div className="dashboard-menu">
                        <div>
                            <h3>Total Users</h3>
                            <p>{userStats.total}</p>
                        </div>

                        <div>
                            <h3>Active Users</h3>
                            <p>{userStats.active}</p>
                        </div>

                        <div>
                            <h3>Inactive Users</h3>
                            <p>{userStats.inactive}</p>
                        </div>
                    </div>
                )}

                {/* Recent Bookings */}
                <h2>Recent Bookings</h2>

                {statsLoading ? (
                    <p>Loading recent bookings...</p>
                ) : statsError ? (
                    <p className="error-message">{statsError}</p>
                ) : recentBookings.length === 0 ? (
                    <p>No recent bookings found.</p>
                ) : (
                    <table>
                        <thead>
                            <tr>
                                <th>Person Name</th>
                                <th>Booking Date</th>
                                <th>Status</th>
                                <th>Created At</th>
                            </tr>
                        </thead>

                        <tbody>
                            {recentBookings.map((booking) => (
                                <tr key={booking.id}>
                                    <td>{booking.personName}</td>

                                    <td>
                                        {new Date(
                                            booking.bookingDate
                                        ).toLocaleDateString()}
                                    </td>

                                    <td>{booking.status}</td>

                                    <td>
                                        {new Date(
                                            booking.created_at
                                        ).toLocaleString()}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}

                <button
                    type="button"
                    onClick={fetchDashboard}
                    disabled={statsLoading}
                >
                    {statsLoading
                        ? "Refreshing..."
                        : "Refresh Statistics"}
                </button>

                <hr />

                {/* Available Modules */}
                <h2>Available Modules</h2>

                <div className="dashboard-menu">
                    {permissions.includes("booking.read") && (
                        <Link to="/bookings">
                            Booking Management
                        </Link>
                    )}

                    {permissions.includes("booking.read.own") && (
                        <Link to="/my-bookings">
                            My Bookings
                        </Link>
                    )}

                    {permissions.includes("booking.delete") && (
                        <Link to="/bookings/trash">
                            Recycle Bin
                        </Link>
                    )}

                    {permissions.includes("user.manage") && (
                        <Link to="/users">
                            User Management
                        </Link>
                    )}

                    {permissions.includes("role.manage") && (
                        <Link to="/roles">
                            Role & Permission Management
                        </Link>
                    )}

                    {permissions.includes("audit.read") && (
                        <Link to="/audit-logs">
                            Audit Logs
                        </Link>
                    )}
                </div>

                {error && (
                    <p className="error-message">{error}</p>
                )}
            </div>
        </div>
    );
}

export default Dashboard;
    