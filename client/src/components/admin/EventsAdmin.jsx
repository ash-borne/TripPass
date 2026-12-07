import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { apiGet } from '../../utils/api.js';
import { CATEGORY_LABELS, formatDateRange, formatKes } from '../../utils/format.js';
import EventEditor from './EventEditor.jsx';

export default function EventsAdmin({ onChange }) {
  const { authFetch } = useAuth();
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');
  // null = the list, 'new' = blank form, a number = editing that event
  const [editing, setEditing] = useState(null);

  // Past events too, so they can still be edited
  const load = useCallback(
    () =>
      apiGet('/events?from=2000-01-01&pageSize=50')
        .then((page) => setEvents(page.items))
        .catch((err) => setError(err.message)),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  async function remove(event) {
    if (!window.confirm(`Remove "${event.title}" for good?`)) return;
    setError('');
    try {
      await authFetch(`/events/${event.id}`, { method: 'DELETE' });
      await load();
      onChange();
    } catch (err) {
      setError(err.message);
    }
  }

  function saved(event) {
    setEditing(event.id); // a new event stays open so tickets can be added
    load();
    onChange();
  }

  if (editing !== null) {
    return (
      <EventEditor
        key={editing}
        eventId={editing === 'new' ? null : editing}
        onSaved={saved}
        onClose={() => setEditing(null)}
      />
    );
  }

  return (
    <section>
      <div className="admin-toolbar">
        <span className="muted small">{events ? `${events.length} events` : ''}</span>
        <button type="button" onClick={() => setEditing('new')}>
          + New event
        </button>
      </div>
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      {!events && !error && <p className="muted">Loading…</p>}
      {events && (
        <div className="table-wrap card">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>When</th>
                <th>Where</th>
                <th className="num">From</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id}>
                  <td>
                    <Link to={`/events/${e.id}`}>{e.title}</Link>
                    <div className="muted small">{CATEGORY_LABELS[e.category]}</div>
                  </td>
                  <td>{formatDateRange(e.startDate, e.endDate)}</td>
                  <td>
                    {e.venue}, {e.city}
                  </td>
                  <td className="num">
                    {e.fromPrice === null ? (
                      <span className="muted">No tickets</span>
                    ) : (
                      formatKes(e.fromPrice)
                    )}
                  </td>
                  <td className="row-actions">
                    <button type="button" className="button-ghost" onClick={() => setEditing(e.id)}>
                      Edit
                    </button>
                    <button type="button" className="button-ghost danger" onClick={() => remove(e)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
