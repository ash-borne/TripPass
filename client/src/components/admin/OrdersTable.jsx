import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatDate, formatKes } from '../../utils/format.js';
import StatusPill from '../StatusPill.jsx';

// Every ticket order, newest first (read-only)
export default function OrdersTable() {
  const { authFetch } = useAuth();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    authFetch('/orders')
      .then(setOrders)
      .catch((err) => setError(err.message));
  }, [authFetch]);

  if (error) {
    return (
      <p className="alert" role="alert">
        {error}
      </p>
    );
  }
  if (!orders) return <p className="muted">Loading…</p>;
  if (orders.length === 0) return <p className="empty muted">No ticket orders yet.</p>;

  return (
    <div className="table-wrap card">
      <table className="admin-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Customer</th>
            <th>Event</th>
            <th>Tickets</th>
            <th className="num">Total</th>
            <th>Status</th>
            <th>Booked</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td>{o.id}</td>
              <td>
                {o.user.name}
                <div className="muted small">{o.user.email}</div>
              </td>
              <td>
                <Link to={`/events/${o.event.id}`}>{o.event.title}</Link>
              </td>
              <td>
                {o.quantity} × {o.ticketType.name}
              </td>
              <td className="num">{formatKes(o.total)}</td>
              <td>
                <StatusPill status={o.status} />
              </td>
              <td>{formatDate(o.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
