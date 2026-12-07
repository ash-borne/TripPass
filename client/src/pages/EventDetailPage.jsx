import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SaveButton from '../components/SaveButton.jsx';
import TicketPicker from '../components/TicketPicker.jsx';
import { apiGet } from '../utils/api.js';
import { CATEGORY_LABELS, formatDateRange, formatKes } from '../utils/format.js';

export default function EventDetailPage() {
  const { id } = useParams();
  // Remember which id the loaded data belongs to, so moving to another
  // event shows "Loading" instead of the previous event
  const [loaded, setLoaded] = useState({ id: null, event: null, error: '' });

  // The order just placed, to show a confirmation
  const [bought, setBought] = useState(null);

  const load = useCallback(
    (signal) =>
      apiGet(`/events/${id}`, { signal })
        .then((event) => setLoaded({ id, event, error: '' }))
        .catch((err) => {
          if (err.name !== 'AbortError') setLoaded({ id, event: null, error: err.message });
        }),
    [id],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  function handleBought(order) {
    setBought(order);
    load(); // refresh how many tickets are left
  }

  const current = loaded.id === id ? loaded : { event: null, error: '' };
  const { event, error } = current;

  if (error) {
    return (
      <div className="message">
        <h1>Event not available</h1>
        <p>{error}</p>
        <Link to="/">Back to events</Link>
      </div>
    );
  }
  if (!event) return <p className="muted">Loading…</p>;

  // What a saved list needs to show this event as a card
  const { ticketTypes, ...rest } = event;
  const prices = ticketTypes.map((t) => t.price);
  const summary = { ...rest, fromPrice: prices.length ? Math.min(...prices) : null };

  const mapUrl = `https://www.openstreetmap.org/?mlat=${event.latitude}&mlon=${event.longitude}#map=15/${event.latitude}/${event.longitude}`;

  return (
    <article className="event-detail">
      <Link to="/" className="back-link">
        ← All events
      </Link>
      <div
        className={`detail-banner cat-${event.category.toLowerCase()}`}
        style={event.imageUrl ? { backgroundImage: `url(${event.imageUrl})` } : undefined}
      >
        <span className="chip">{CATEGORY_LABELS[event.category]}</span>
        <h1>{event.title}</h1>
        <SaveButton event={summary} withLabel />
      </div>

      <div className="detail-layout">
        <section>
          <h2>About this event</h2>
          <p>{event.description}</p>
        </section>
        <div className="side-column">
          <aside className="card facts">
            <dl>
              <dt>When</dt>
              <dd>{formatDateRange(event.startDate, event.endDate)}</dd>
              <dt>Where</dt>
              <dd>
                {event.venue}, {event.city}
              </dd>
            </dl>
            <div className="trip-buttons">
              <Link to={`/events/${event.id}/stays`} className="button">
                🏨 Where to stay
              </Link>
              <Link to={`/events/${event.id}/cars`} className="button button-ghost">
                🚗 Rent a car
              </Link>
            </div>
            <a href={mapUrl} target="_blank" rel="noreferrer" className="map-link">
              View venue on map ↗
            </a>
          </aside>
          <aside className="card tickets-card">
            <h2>Tickets</h2>
            {bought && bought.eventId === event.id ? (
              <div className="success" role="status">
                <strong>You're going! 🎉</strong>
                <p>
                  {bought.quantity} × {bought.ticketType.name} · {formatKes(bought.total)}
                </p>
                <p className="small">Next, find a place to stay and a car for these dates.</p>
                <div className="actions">
                  <Link to={`/events/${event.id}/stays`} className="button">
                    Find a place to stay →
                  </Link>
                  <Link to={`/events/${event.id}/cars`}>Rent a car</Link>
                  <button type="button" className="button-ghost" onClick={() => setBought(null)}>
                    Book more
                  </button>
                </div>
              </div>
            ) : (
              <TicketPicker
                key={event.id}
                ticketTypes={event.ticketTypes}
                onBought={handleBought}
              />
            )}
          </aside>
        </div>
      </div>
    </article>
  );
}
