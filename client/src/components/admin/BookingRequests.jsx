import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatDate, formatKes } from '../../utils/format.js';
import StatusPill from '../StatusPill.jsx';

const FILTERS = [
  ['PENDING', 'Pending'],
  ['CONFIRMED', 'Confirmed'],
  ['CANCELLED', 'Cancelled'],
  ['', 'All'],
];
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Stays and car rentals in one list, so they read the same way
function toRow(kind, b) {
  const stay = kind === 'stay';
  return {
    kind,
    key: `${kind}-${b.id}`,
    id: b.id,
    status: b.status,
    user: b.user,
    event: b.event,
    total: b.total,
    start: stay ? b.checkIn : b.startDate,
    end: stay ? b.checkOut : b.endDate,
    what: stay ? `${b.room.accommodation.name} · ${b.room.name}` : b.vehicle.name,
    detail: stay
      ? `${plural(b.nights, 'night')} · ${plural(b.guests, 'guest')}`
      : `${plural(b.days, 'day')} · ${b.withDriver ? 'with a driver' : 'self-drive'} · ${b.vehicle.city}`,
  };
}

export default function BookingRequests({ onChange }) {
  const { authFetch } = useAuth();
  const [status, setStatus] = useState('PENDING');
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);
  const [today] = useState(() => new Date().toISOString().slice(0, 10));

  const load = useCallback(() => {
    const query = status ? `?status=${status}` : '';
    return Promise.all([authFetch(`/stay-bookings${query}`), authFetch(`/rentals${query}`)])
      .then(([stays, rentals]) => {
        const all = [...stays.map((s) => toRow('stay', s)), ...rentals.map((r) => toRow('car', r))];
        setRows(all.sort((a, b) => a.start.localeCompare(b.start)));
        setError('');
      })
      .catch((err) => setError(err.message));
  }, [authFetch, status]);

  useEffect(() => {
    load();
  }, [load]);

  async function act(row, action) {
    if (action === 'cancel' && !window.confirm(`Cancel ${row.what} for ${row.user.name}?`)) return;
    setBusy(row.key);
    setError('');
    try {
      const base = row.kind === 'stay' ? '/stay-bookings' : '/rentals';
      await authFetch(`${base}/${row.id}/${action}`, { method: 'PATCH' });
      await load();
      onChange();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <section>
      <div className="admin-toolbar">
        <label className="date-filter">
          <span>Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {FILTERS.map(([value, label]) => (
              <option key={label} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {rows && <span className="muted small">{plural(rows.length, 'booking')}</span>}
      </div>

      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      {!rows && !error && <p className="muted">Loading…</p>}
      {rows?.length === 0 && <p className="empty muted">Nothing here. All caught up ✔</p>}

      <ul className="order-list">
        {rows?.map((row) => (
          <li
            key={row.key}
            className={`card order${row.status === 'CANCELLED' ? ' cancelled' : ''}`}
          >
            <div>
              <span className="order-title">
                {row.kind === 'stay' ? '🏨' : '🚗'} {row.what}
              </span>
              <p>
                {formatDate(row.start)} → {formatDate(row.end)} · {row.detail} ·{' '}
                <strong>{formatKes(row.total)}</strong>
              </p>
              <p className="muted small">
                {row.user.name} ({row.user.email}) · for{' '}
                <Link to={`/events/${row.event.id}`}>{row.event.title}</Link>
              </p>
            </div>
            <div className="order-actions">
              <StatusPill status={row.status} />
              <div className="actions">
                {row.status === 'PENDING' && (
                  <button
                    type="button"
                    disabled={busy === row.key}
                    onClick={() => act(row, 'approve')}
                  >
                    Approve
                  </button>
                )}
                {row.status !== 'CANCELLED' && row.start.slice(0, 10) > today && (
                  <button
                    type="button"
                    className="button-ghost"
                    disabled={busy === row.key}
                    onClick={() => act(row, 'cancel')}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
