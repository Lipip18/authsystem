
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes
} from "react-router-dom";

import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AuditLogs from "./pages/AuditLogs.jsx";
import Bookings from "./pages/Bookings.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Loginn from "./pages/Loginn.jsx";
import MyBookings from "./pages/MyBookings.jsx";
import NotFound from "./pages/NotFound.jsx";
import Roles from "./pages/Roles.jsx";
import Signupp from "./pages/Signupp.jsx";
import TrashBookings from "./pages/TrashBookings.jsx";
import Users from "./pages/Users.jsx";

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route
                    path="/"
                    element={<Navigate to="/login" replace />}
                />

                <Route
                    path="/login"
                    element={<Loginn />}
                />

                <Route
                    path="/signup"
                    element={<Signupp />}
                />

                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute>
                            <Dashboard />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/bookings"
                    element={
                        <ProtectedRoute requiredPermission="booking.read">
                            <Bookings />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/bookings/trash"
                    element={
                        <ProtectedRoute requiredPermission="booking.delete">
                            <TrashBookings />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/users"
                    element={
                        <ProtectedRoute requiredPermission="user.manage">
                            <Users />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/roles"
                    element={
                        <ProtectedRoute requiredPermission="role.manage">
                            <Roles />
                        </ProtectedRoute>
                    }
                />
                <Route
    path="/my-bookings"
    element={
        <ProtectedRoute requiredPermission="booking.read.own">
            <MyBookings />
        </ProtectedRoute>
    }
/>
<Route
    path="/audit-logs"
    element={
        <ProtectedRoute requiredPermission="audit.read">
            <AuditLogs />
        </ProtectedRoute>
    }
/>
<Route path="*" element={<NotFound />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
// add error handling for wrong routes