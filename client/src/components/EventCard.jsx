import { Link } from 'react-router-dom';
import SaveButton from './SaveButton.jsx';
import { CATEGORY_LABELS, dateBadge, formatDateRange, formatKes } from '../utils/format.js';

export default function EventCard({ event }) {
  const badge = dateBadge(event.startDate);
  return (
    <Link to={`/events/${event.id}`} className="event-card">
      {/* Coloured banner per category, or the event's own image */}
      <div
        className={`event-banner cat-${event.category.toLowerCase()}`}
        style={event.imageUrl ? { backgroundImage: `url(${event.imageUrl})` } : undefined}
      >
        <span className="date-badge">
          <strong>{badge.day}</strong>
          {badge.month}
        </span>
        <span className="chip">{CATEGORY_LABELS[event.category]}</span>
        <SaveButton event={event} />
      </div>
      <div className="event-body">
        <h3>{event.title}</h3>
        <p className="muted">
          {event.venue} · {event.city}
        </p>
        <p className="muted small">{formatDateRange(event.startDate, event.endDate)}</p>
        {event.fromPrice !== null && (
          <p className="from-price">
            {event.fromPrice === 0 ? 'Free' : `From ${formatKes(event.fromPrice)}`}
          </p>
        )}
      </div>
    </Link>
  );
}
