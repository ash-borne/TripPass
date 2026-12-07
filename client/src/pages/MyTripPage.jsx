import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate, formatDateRange, formatKes } from '../utils/format.js';

const STATUS_LABELS = { PENDING: 'Pending', CONFIRMED: 'Confirmed', CANCELLED: 'Cancelled' };

function StatusPill({ status }) {
  return <span className={`status status-${status.toLowerCase()}`}>{STATUS_LABELS[status]}</span>;
}

export default function MyTripPage() {
  const { authFetch } = useAuth();
  const [orders, setOrders] = useState(null);
  const [stays, setStays] = useState(null);
  const [rentals, setRentals] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null); // e.g. "order-3" while cancelling
  // Today as YYYY-MM-DD, read once when the page opens
  const [today] = useState(() => new Date().toISOString().slice(0, 10));

  const load = useCallback(
    () =>
      Promise.all([
        authFetch('/orders/mine'),
        authFetch('/stay-bookings/mine'),
        authFetch('/rentals/mine'),
      ])
        .then(([o, s, r]) => {
          setOrders(o);
          setStays(s);
          setRentals(r);
        })
        .catch((err) => setError(err.message)),
    [authFetch],
  );

  useEffect(() => {
    load();
  }, [load]);

  async function cancel(kind, item, question) {
    if (!window.confirm(question)) return;
    setBusy(`${kind}-${item.id}`);
    setError('');
    try {
      const base = { order: '/orders', stay: '/stay-bookings', rental: '/rentals' }[kind];
      await authFetch(`${base}/${item.id}/cancel`, { method: 'PATCH' });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  }

  const loading = !orders && !error;
  const nothing = orders?.length === 0 && stays?.length === 0 && rentals?.length === 0;

  return (
    <>
      <h1>My trip</h1>
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      {loading && <p className="muted">Loading…</p>}
      {nothing && (
        <div className="empty">
          <h2>No trips yet</h2>
          <p className="muted">Book a ticket for an event, then find a place to stay nearby.</p>
          <Link to="/" className="button">
            Browse events
          </Link>
        </div>
      )}

      {orders?.length > 0 && (
        <section>
          <h2 className="section-title">🎟 Tickets</h2>
          <ul className="order-list">
            {orders.map((order) => {
              const cancelled = order.status === 'CANCELLED';
              const canCancel = !cancelled && order.event.startDate.slice(0, 10) > today;
              return (
                <li key={order.id} className={`card order${cancelled ? ' cancelled' : ''}`}>
                  <div>
                    <Link to={`/events/${order.event.id}`} className="order-title">
                      {order.event.title}
                    </Link>
                    <p className="muted small">
                      {formatDateRange(order.event.startDate, order.event.endDate)} ·{' '}
                      {order.event.venue}, {order.event.city}
                    </p>
                    <p>
                      {order.quantity} × {order.ticketType.name} ·{' '}
                      <strong>{formatKes(order.total)}</strong>
                    </p>
                    <p className="muted small">
                      Order #{order.id} · booked {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <div className="order-actions">
                    <StatusPill status={order.status} />
                    {!cancelled && (
                      <Link to={`/events/${order.event.id}/stays`} className="small">
                        Find a place to stay →
                      </Link>
                    )}
                    {canCancel && (
                      <button
                        type="button"
                        className="button-ghost"
                        disabled={busy === `order-${order.id}`}
                        onClick={() =>
                          cancel(
                            'order',
                            order,
                            `Cancel ${order.quantity} × ${order.ticketType.name} for ${order.event.title}?`,
                          )
                        }
                      >
                        {busy === `order-${order.id}` ? 'Cancelling…' : 'Cancel'}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {stays?.length > 0 && (
        <section>
          <h2 className="section-title">🏨 Stays</h2>
          <ul className="order-list">
            {stays.map((stay) => {
              const cancelled = stay.status === 'CANCELLED';
              const canCancel = !cancelled && stay.checkIn.slice(0, 10) > today;
              return (
                <li key={stay.id} className={`card order${cancelled ? ' cancelled' : ''}`}>
                  <div>
                    <span className="order-title">{stay.room.accommodation.name}</span>
                    <p className="muted small">
                      {stay.room.accommodation.address}, {stay.room.accommodation.city} · for{' '}
                      <Link to={`/events/${stay.event.id}`}>{stay.event.title}</Link>
                    </p>
                    <p>
                      {stay.room.name} · {formatDate(stay.checkIn)} → {formatDate(stay.checkOut)} ·{' '}
                      {stay.nights} night{stay.nights === 1 ? '' : 's'} ·{' '}
                      <strong>{formatKes(stay.total)}</strong>
                    </p>
                    <p className="muted small">
                      Booking #{stay.id} · {stay.guests} guest{stay.guests === 1 ? '' : 's'}
                    </p>
                  </div>
                  <div className="order-actions">
                    <StatusPill status={stay.status} />
                    {canCancel && (
                      <button
                        type="button"
                        className="button-ghost"
                        disabled={busy === `stay-${stay.id}`}
                        onClick={() =>
                          cancel('stay', stay, `Cancel your stay at ${stay.room.accommodation.name}?`)
                        }
                      >
                        {busy === `stay-${stay.id}` ? 'Cancelling…' : 'Cancel'}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {rentals?.length > 0 && (
        <section>
          <h2 className="section-title">🚗 Cars</h2>
          <ul className="order-list">
            {rentals.map((rental) => {
              const cancelled = rental.status === 'CANCELLED';
              const canCancel = !cancelled && rental.startDate.slice(0, 10) > today;
              return (
                <li key={rental.id} className={`card order${cancelled ? ' cancelled' : ''}`}>
                  <div>
                    <span className="order-title">{rental.vehicle.name}</span>
                    <p className="muted small">
                      Pick up in {rental.vehicle.city} · for{' '}
                      <Link to={`/events/${rental.event.id}`}>{rental.event.title}</Link>
                    </p>
                    <p>
                      {formatDate(rental.startDate)} → {formatDate(rental.endDate)} · {rental.days}{' '}
                      day{rental.days === 1 ? '' : 's'} ·{' '}
                      <strong>{formatKes(rental.total)}</strong>
                    </p>
                    <p className="muted small">
                      Rental #{rental.id} · {rental.withDriver ? 'with a driver' : 'self-drive'}
                    </p>
                  </div>
                  <div className="order-actions">
                    <StatusPill status={rental.status} />
                    {canCancel && (
                      <button
                        type="button"
                        className="button-ghost"
                        disabled={busy === `rental-${rental.id}`}
                        onClick={() => cancel('rental', rental, `Cancel your ${rental.vehicle.name}?`)}
                      >
                        {busy === `rental-${rental.id}` ? 'Cancelling…' : 'Cancel'}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}
