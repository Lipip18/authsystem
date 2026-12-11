
import { Link } from "react-router-dom";

function NotFound() {
    return (
        <div
            style={{
                minHeight: "80vh",
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: "center",
                textAlign: "center",
                padding: "20px",
            }}
        >
            

            <h2>Page Not Found</h2>

            <p>
                Sorry, the page you are looking for doesn't exist
                or may have been moved.
            </p>

            <Link
                to="/dashboard"
                style={{
                    marginTop: "15px",
                    padding: "10px 20px",
                    backgroundColor: "#1e3a8a",
                    color: "white",
                    textDecoration: "none",
                    borderRadius: "5px",
                }}
            >
                Go to Dashboard
            </Link>
        </div>
    );
}

export default NotFound;
