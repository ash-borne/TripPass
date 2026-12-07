import { Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { SavedEventsProvider } from './context/SavedEventsContext.jsx';
import AuthPage from './pages/AuthPage.jsx';
import EventDetailPage from './pages/EventDetailPage.jsx';
import HomePage from './pages/HomePage.jsx';
import MyTicketsPage from './pages/MyTicketsPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import SavedPage from './pages/SavedPage.jsx';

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
            <Route path="/saved" element={<SavedPage />} />
            <Route
              path="/my-tickets"
              element={
                <ProtectedRoute>
                  <MyTicketsPage />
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
