import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import BookingRequests from '../components/admin/BookingRequests.jsx';
import EventsAdmin from '../components/admin/EventsAdmin.jsx';
import OrdersTable from '../components/admin/OrdersTable.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatKes } from '../utils/format.js';

const TABS = [
  ['requests', 'Stays & cars'],
  ['orders', 'Ticket orders'],
  ['events', 'Events'],
];

export default function AdminPage() {
  const { authFetch } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') ?? 'requests';
  const [summary, setSummary] = useState(null);

  // The numbers at the top; refreshed after any change below
  const loadSummary = useCallback(
    () =>
      authFetch('/admin/summary')
        .then(setSummary)
        .catch(() => setSummary(null)),
    [authFetch],
  );

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  return (
    <>
      <h1>Admin</h1>

      {summary && (
        <div className="admin-stats">
          <div className="card stat">
            <span className="muted small">Upcoming events</span>
            <strong>{summary.upcomingEvents}</strong>
          </div>
          <div className="card stat">
            <span className="muted small">Tickets sold</span>
            <strong>{summary.ticketsSold}</strong>
          </div>
          <div className={`card stat${summary.pendingRequests ? ' stat-alert' : ''}`}>
            <span className="muted small">Waiting for approval</span>
            <strong>{summary.pendingRequests}</strong>
          </div>
          <div className="card stat">
            <span className="muted small">Bookings value</span>
            <strong>{formatKes(summary.sales.total)}</strong>
            <span className="muted small">
              Tickets {formatKes(summary.sales.tickets)} · Stays {formatKes(summary.sales.stays)} ·
              Cars {formatKes(summary.sales.rentals)}
            </span>
          </div>
        </div>
      )}

      <div className="segmented admin-tabs" role="tablist">
        {TABS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            className={tab === value ? 'active' : ''}
            onClick={() =>
              setParams(value === 'requests' ? {} : { tab: value }, {
                replace: true,
              })
            }
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'requests' && <BookingRequests onChange={loadSummary} />}
      {tab === 'orders' && <OrdersTable />}
      {tab === 'events' && <EventsAdmin onChange={loadSummary} />}
    </>
  );
}
