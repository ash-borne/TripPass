import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// Shows its children only to logged-in users. Everyone else is sent to
// /login, which returns them to this page after they log in.
// With role="ADMIN", other logged-in users see a notice instead.
export default function ProtectedRoute({ children, role }) {
  const { token, user } = useAuth();
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (role && user?.role !== role) {
    return (
      <div className="message">
        <h1>Admins only</h1>
        <p>This page is for TripPass staff.</p>
      </div>
    );
  }

  return children;
}
