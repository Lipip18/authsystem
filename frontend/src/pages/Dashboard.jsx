
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    getCurrentUser,
    logoutUser
} from "../services/auth.service";
import "./Auth.css";

function Dashboard() {
    const navigate = useNavigate();

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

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

                <p>
                    <strong>Name:</strong> {user.name}
                </p>

                <p>
                    <strong>Email:</strong> {user.email}
                </p>

                <p>You are successfully logged in.</p>

                {error && (
                    <p className="error-message">{error}</p>
                )}
            </div>
        </div>
    );
}

export default Dashboard;
