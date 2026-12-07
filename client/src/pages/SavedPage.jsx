import { Link } from 'react-router-dom';
import EventCard from '../components/EventCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSavedEvents } from '../context/SavedEventsContext.jsx';

export default function SavedPage() {
  const { user } = useAuth();
  const { events, loading, error } = useSavedEvents();

  return (
    <>
      <h1>Saved events</h1>
      {!user && events.length > 0 && (
        <p className="notice">
          These are saved in this browser only. <Link to="/login">Log in</Link> to keep them
          in your account.
        </p>
      )}
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      {loading && <p className="muted">Loading…</p>}
      {!loading && events.length === 0 && (
        <div className="empty">
          <h2>Nothing saved yet</h2>
          <p className="muted">Tap the ♡ on any event to keep it here for later.</p>
          <Link to="/" className="button">
            Browse events
          </Link>
        </div>
      )}
      <div className="event-grid">
        {events.map((event) => (
          <EventCard key={event.id} event={event} />
        ))}
      </div>
    </>
  );
}
