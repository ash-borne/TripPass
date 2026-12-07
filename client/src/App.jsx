import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { SavedEventsProvider } from './context/SavedEventsContext.jsx';
import AdminPage from './pages/AdminPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import EventDetailPage from './pages/EventDetailPage.jsx';
import HomePage from './pages/HomePage.jsx';
import MyTripPage from './pages/MyTripPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import RentCarPage from './pages/RentCarPage.jsx';
import SavedPage from './pages/SavedPage.jsx';
import StaysPage from './pages/StaysPage.jsx';

export default function App() {
  return (
    // SavedEventsProvider sits inside AuthProvider because it needs the logged-in user
    <AuthProvider>
      <SavedEventsProvider>
        <Navbar />
        <main className="container">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/events/:id" element={<EventDetailPage />} />
            <Route path="/events/:id/stays" element={<StaysPage />} />
            <Route path="/events/:id/cars" element={<RentCarPage />} />
            <Route path="/saved" element={<SavedPage />} />
            <Route
              path="/my-trip"
              element={
                <ProtectedRoute>
                  <MyTripPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute role="ADMIN">
                  <AdminPage />
                </ProtectedRoute>
              }
            />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        <footer className="footer">TripPass · PLP Full Stack capstone</footer>
      </SavedEventsProvider>
    </AuthProvider>
  );
}
