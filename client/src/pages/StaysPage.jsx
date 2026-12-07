import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiGet } from '../utils/api.js';
import { formatDate, formatKes } from '../utils/format.js';

const SORTS = [
  ['best', 'Best match'],
  ['distance', 'Closest'],
  ['price', 'Cheapest'],
];
const TYPE_LABELS = { HOTEL: 'Hotel', GUESTHOUSE: 'Guesthouse', APARTMENT: 'Apartment' };

// "2027-03-12T00:00:00.000Z" -> "2027-03-12" for <input type="date">
const dayOnly = (value) => String(value).slice(0, 10);

export default function StaysPage() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { token, authFetch } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [booking, setBooking] = useState(null); // room id being booked
  const [bookError, setBookError] = useState('');
  const [booked, setBooked] = useState(null);

  const load = useCallback(
    (signal) =>
      apiGet(`/events/${id}/stays?${params.toString()}`, { signal })
        .then((result) => {
          setData(result);
          setError('');
        })
        .catch((err) => {
          if (err.name !== 'AbortError') setError(err.message);
        }),
    [id, params],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  // Change one search setting; it lives in the URL so the page can be shared
  function update(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
    setBookError('');
  }

  async function book(result) {
    if (!token) {
      navigate('/login', { state: { from: location.pathname + location.search } });
      return;
    }
    setBooking(result.room.id);
    setBookError('');
    try {
      const stay = await authFetch('/stay-bookings', {
        method: 'POST',
        body: {
          roomId: result.room.id,
          eventId: Number(id),
          checkIn: dayOnly(data.checkIn),
          checkOut: dayOnly(data.checkOut),
          guests: data.guests,
        },
      });
      setBooked(stay);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setBookError(err.message);
    } finally {
      setBooking(null);
    }
  }

  if (error && !data) {
    return (
      <div className="message">
        <h1>Could not load places to stay</h1>
        <p>{error}</p>
        <Link to={`/events/${id}`}>Back to the event</Link>
      </div>
    );
  }
  if (!data) return <p className="muted">Finding places near the venue…</p>;

  if (booked) {
    return (
      <div className="card booked-panel">
        <h1>Stay requested ✔</h1>
        <p>
          <strong>{booked.room.accommodation.name}</strong> · {booked.room.name}
        </p>
        <p>
          {formatDate(booked.checkIn)} → {formatDate(booked.checkOut)} · {booked.nights} night
          {booked.nights === 1 ? '' : 's'} · {booked.guests} guest{booked.guests === 1 ? '' : 's'}
        </p>
        <p className="price-big">{formatKes(booked.total)}</p>
        <p className="notice">Pending: an admin confirms stays, usually within a day.</p>
        <div className="actions">
          <Link to="/my-trip" className="button">
            View my trip
          </Link>
          <Link to={`/events/${id}`} className="button button-ghost">
            Back to the event
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <Link to={`/events/${id}`} className="back-link">
        ← {data.event.title}
      </Link>
      <h1>Where to stay</h1>
      <p className="muted">
        Places within 40 km of {data.event.venue}, {data.event.city}, with a room free for
        your dates. <strong>Best match</strong> weighs distance (60%) and total price (40%).
      </p>

      <div className="filters stay-filters">
        <label className="date-filter">
          <span>Check-in</span>
          <input
            type="date"
            value={dayOnly(data.checkIn)}
            onChange={(e) => update('checkIn', e.target.value)}
          />
        </label>
        <label className="date-filter">
          <span>Check-out</span>
          <input
            type="date"
            value={dayOnly(data.checkOut)}
            onChange={(e) => update('checkOut', e.target.value)}
          />
        </label>
        <label className="date-filter">
          <span>Guests</span>
          <select value={data.guests} onChange={(e) => update('guests', e.target.value)}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <div className="segmented" role="group" aria-label="Sort by">
          {SORTS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={data.sort === value}
              className={data.sort === value ? 'active' : ''}
              onClick={() => update('sort', value === 'best' ? '' : value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      {bookError && (
        <p className="alert" role="alert">
          {bookError}{' '}
          {bookError.includes('ticket') && <Link to={`/events/${id}`}>Get a ticket →</Link>}
        </p>
      )}

      <p className="muted small">
        {data.nights} night{data.nights === 1 ? '' : 's'} · {formatDate(data.checkIn)} →{' '}
        {formatDate(data.checkOut)} · {data.results.length} place
        {data.results.length === 1 ? '' : 's'} available
      </p>

      {data.results.length === 0 && (
        <div className="empty">
          <h2>Nothing free for these dates</h2>
          <p className="muted">Try fewer guests or different dates.</p>
        </div>
      )}

      <ol className="stay-list">
        {data.results.map((r) => (
          <li key={r.accommodation.id} className="card stay-card">
            <div className="stay-main">
              <div className="stay-badges">
                {r.badges.map((b) => (
                  <span key={b} className={`badge badge-${b.split(' ')[0].toLowerCase()}`}>
                    {b}
                  </span>
                ))}
              </div>
              <h2>{r.accommodation.name}</h2>
              <p className="muted small">
                {TYPE_LABELS[r.accommodation.type]} · ★ {r.accommodation.rating.toFixed(1)} ·{' '}
                {r.accommodation.address}
              </p>
              <p className="small">{r.accommodation.description}</p>
              <p className="stay-facts">
                <span>📍 {r.distanceKm} km from the venue</span>
                <span>
                  Room: {r.room.name} · sleeps {r.room.capacity}
                </span>
              </p>
            </div>
            <div className="stay-price">
              <span className="muted small">{formatKes(r.room.pricePerNight)} / night</span>
              <span className="price-big">{formatKes(r.total)}</span>
              <span className="muted small">
                total for {data.nights} night{data.nights === 1 ? '' : 's'}
              </span>
              <button
                type="button"
                disabled={booking !== null}
                onClick={() => book(r)}
              >
                {booking === r.room.id ? 'Booking…' : token ? 'Book this room' : 'Log in to book'}
              </button>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}
