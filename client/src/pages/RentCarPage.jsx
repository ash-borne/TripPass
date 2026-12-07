import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiGet } from '../utils/api.js';
import { formatDate, formatKes } from '../utils/format.js';

const CATEGORY_LABELS = { ECONOMY: 'Economy', SEDAN: 'Sedan', SUV: 'SUV', VAN: 'Van' };

// "2027-03-12T00:00:00.000Z" -> "2027-03-12" for <input type="date">
const dayOnly = (value) => String(value).slice(0, 10);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export default function RentCarPage() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const { token, authFetch } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [booking, setBooking] = useState(null); // vehicle id being rented
  const [bookError, setBookError] = useState('');
  const [booked, setBooked] = useState(null);

  const load = useCallback(
    (signal) =>
      apiGet(`/events/${id}/vehicles?${params.toString()}`, { signal })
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

  // Search settings live in the URL so the page can be shared
  function update(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
    setBookError('');
  }

  async function rent(vehicle) {
    if (!token) {
      navigate('/login', { state: { from: location.pathname + location.search } });
      return;
    }
    setBooking(vehicle.id);
    setBookError('');
    try {
      const rental = await authFetch('/rentals', {
        method: 'POST',
        body: {
          vehicleId: vehicle.id,
          eventId: Number(id),
          startDate: dayOnly(data.startDate),
          endDate: dayOnly(data.endDate),
          withDriver: data.withDriver,
        },
      });
      setBooked(rental);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setBookError(err.message);
      load(); // the car may have just been taken
    } finally {
      setBooking(null);
    }
  }

  if (error && !data) {
    return (
      <div className="message">
        <h1>Could not load cars</h1>
        <p>{error}</p>
        <Link to={`/events/${id}`}>Back to the event</Link>
      </div>
    );
  }
  if (!data) return <p className="muted">Finding cars…</p>;

  if (booked) {
    return (
      <div className="card booked-panel">
        <h1>Car requested ✔</h1>
        <p>
          <strong>{booked.vehicle.name}</strong> ·{' '}
          {booked.withDriver ? 'with a driver' : 'self-drive'}
        </p>
        <p>
          Pick up {formatDate(booked.startDate)} in {booked.vehicle.city} · return{' '}
          {formatDate(booked.endDate)} · {plural(booked.days, 'day')}
        </p>
        <p className="price-big">{formatKes(booked.total)}</p>
        <p className="notice">Pending: an admin confirms rentals, usually within a day.</p>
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

  const available = data.items.filter((v) => v.available).length;

  return (
    <>
      <Link to={`/events/${id}`} className="back-link">
        ← {data.event.title}
      </Link>
      <h1>Rent a car</h1>
      <p className="muted">
        Cars to pick up in {data.event.city} for your event dates. Rentals of 7 days or more
        get 10% off the car.
      </p>

      <div className="filters stay-filters">
        <label className="date-filter">
          <span>Pick-up</span>
          <input
            type="date"
            value={dayOnly(data.startDate)}
            onChange={(e) => update('startDate', e.target.value)}
          />
        </label>
        <label className="date-filter">
          <span>Return</span>
          <input
            type="date"
            value={dayOnly(data.endDate)}
            onChange={(e) => update('endDate', e.target.value)}
          />
        </label>
        <label className="date-filter">
          <span>Seats</span>
          <select value={data.seats} onChange={(e) => update('seats', e.target.value)}>
            {[1, 4, 5, 7, 11].map((n) => (
              <option key={n} value={n}>
                {n === 1 ? 'Any' : `${n}+`}
              </option>
            ))}
          </select>
        </label>
        <label className="toggle">
          <input
            type="checkbox"
            checked={data.withDriver}
            onChange={(e) => update('withDriver', e.target.checked ? 'true' : '')}
          />
          <span>With a driver</span>
        </label>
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
        {plural(data.days, 'day')} · {formatDate(data.startDate)} → {formatDate(data.endDate)}{' '}
        · {available} of {plural(data.items.length, 'car')} available
      </p>

      {data.items.length === 0 && (
        <div className="empty">
          <h2>No cars match</h2>
          <p className="muted">Try fewer seats{data.withDriver ? ' or self-drive' : ''}.</p>
        </div>
      )}

      <ul className="stay-list">
        {data.items.map((v) => (
          <li key={v.id} className={`card stay-card${v.available ? '' : ' unavailable'}`}>
            <div className="stay-main">
              <span className="badge badge-closest">{CATEGORY_LABELS[v.category]}</span>
              <h2>{v.name}</h2>
              <p className="stay-facts">
                <span>{v.seats} seats</span>
                <span>{v.automatic ? 'Automatic' : 'Manual'}</span>
                <span>
                  {v.driverPricePerDay === null
                    ? 'Self-drive only'
                    : `Driver available (+${formatKes(v.driverPricePerDay)}/day)`}
                </span>
              </p>
              <ul className="price-lines small">
                <li>
                  {formatKes(v.pricePerDay)} × {plural(data.days, 'day')}
                  <span>{formatKes(v.price.carTotal)}</span>
                </li>
                {v.price.discount > 0 && (
                  <li className="discount">
                    7+ days: 10% off
                    <span>−{formatKes(v.price.discount)}</span>
                  </li>
                )}
                {v.price.driverTotal > 0 && (
                  <li>
                    Driver × {plural(data.days, 'day')}
                    <span>{formatKes(v.price.driverTotal)}</span>
                  </li>
                )}
              </ul>
            </div>
            <div className="stay-price">
              <span className="muted small">{formatKes(v.pricePerDay)} / day</span>
              <span className="price-big">{formatKes(v.price.total)}</span>
              <span className="muted small">total for {plural(data.days, 'day')}</span>
              <button
                type="button"
                disabled={!v.available || booking !== null}
                onClick={() => rent(v)}
              >
                {!v.available
                  ? 'Booked for these dates'
                  : booking === v.id
                    ? 'Renting…'
                    : token
                      ? 'Rent this car'
                      : 'Log in to rent'}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
