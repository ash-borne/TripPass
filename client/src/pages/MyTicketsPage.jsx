import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate, formatDateRange, formatKes } from '../utils/format.js';

export default function MyTicketsPage() {
  const { authFetch } = useAuth();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(null);
  // Today as YYYY-MM-DD, read once when the page opens
  const [today] = useState(() => new Date().toISOString().slice(0, 10));

  const load = useCallback(
    () =>
      authFetch('/orders/mine')
        .then(setOrders)
        .catch((err) => setError(err.message)),
    [authFetch],
  );

  useEffect(() => {
    load();
  }, [load]);

  async function cancel(order) {
    const ok = window.confirm(
      `Cancel ${order.quantity} × ${order.ticketType.name} for ${order.event.title}?`,
    );
    if (!ok) return;
    setCancelling(order.id);
    setError('');
    try {
      await authFetch(`/orders/${order.id}/cancel`, { method: 'PATCH' });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setCancelling(null);
    }
  }

  return (
    <>
      <h1>My tickets</h1>
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      {!orders && !error && <p className="muted">Loading…</p>}
      {orders?.length === 0 && (
        <div className="empty">
          <h2>No tickets yet</h2>
          <p className="muted">Find an event you like and book your first ticket.</p>
          <Link to="/" className="button">
            Browse events
          </Link>
        </div>
      )}
      <ul className="order-list">
        {orders?.map((order) => {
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
                  {order.quantity} × {order.ticketType.name} · <strong>{formatKes(order.total)}</strong>
                </p>
                <p className="muted small">
                  Order #{order.id} · booked {formatDate(order.createdAt)}
                </p>
              </div>
              <div className="order-actions">
                <span className={`status status-${order.status.toLowerCase()}`}>
                  {cancelled ? 'Cancelled' : 'Confirmed'}
                </span>
                {canCancel && (
                  <button
                    type="button"
                    className="button-ghost"
                    disabled={cancelling === order.id}
                    onClick={() => cancel(order)}
                  >
                    {cancelling === order.id ? 'Cancelling…' : 'Cancel'}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
