import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { apiGet } from '../../utils/api.js';
import { CATEGORIES, CATEGORY_LABELS } from '../../utils/format.js';
import TicketTypesEditor from './TicketTypesEditor.jsx';

const BLANK = {
  title: '',
  description: '',
  category: 'MUSIC',
  city: '',
  venue: '',
  latitude: '',
  longitude: '',
  startDate: '',
  endDate: '',
  imageUrl: '',
};

// API values -> form values (dates as YYYY-MM-DD, numbers as text)
function toForm(event) {
  const form = {};
  for (const key of Object.keys(BLANK)) form[key] = event[key] == null ? '' : String(event[key]);
  form.startDate = form.startDate.slice(0, 10);
  form.endDate = form.endDate.slice(0, 10);
  return form;
}

// Create (eventId null) or edit an event. Ticket types appear once it exists.
export default function EventEditor({ eventId, onSaved, onClose }) {
  const { authFetch } = useAuth();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(
    () =>
      apiGet(`/events/${eventId}`)
        .then(setEvent)
        .catch((err) => setError(err.message)),
    [eventId],
  );

  useEffect(() => {
    if (eventId) load();
  }, [eventId, load]);

  async function save(form) {
    const body = {
      ...form,
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      imageUrl: form.imageUrl.trim() || undefined,
    };
    const result = eventId
      ? await authFetch(`/events/${eventId}`, { method: 'PATCH', body })
      : await authFetch('/events', { method: 'POST', body });
    onSaved(result);
    return result;
  }

  if (eventId && !event) {
    return error ? <p className="alert">{error}</p> : <p className="muted">Loading…</p>;
  }

  return (
    <section className="admin-editor">
      <button type="button" className="button-ghost back-button" onClick={onClose}>
        ← All events
      </button>
      <h2>{eventId ? `Edit: ${event.title}` : 'New event'}</h2>
      <EventForm key={eventId ?? 'new'} initial={event ? toForm(event) : BLANK} onSave={save} />
      {eventId ? (
        <TicketTypesEditor eventId={eventId} ticketTypes={event.ticketTypes} onChange={load} />
      ) : (
        <p className="muted small">Save the event first, then add its ticket types.</p>
      )}
    </section>
  );
}

function EventForm({ initial, onSave }) {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const set = (name) => (e) => setForm({ ...form, [name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await onSave(form);
      setMessage('Saved ✔');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const field = (name, label, props = {}) => (
    <label className="form-field">
      {label}
      <input value={form[name]} onChange={set(name)} required {...props} />
    </label>
  );

  return (
    <form className="card admin-form" onSubmit={submit}>
      {field('title', 'Title', { maxLength: 120 })}
      <label className="form-field">
        Category
        <select value={form.category} onChange={set('category')}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
      </label>
      <label className="form-field wide">
        Description
        <textarea
          rows={4}
          value={form.description}
          onChange={set('description')}
          required
          maxLength={2000}
        />
      </label>
      {field('venue', 'Venue', { maxLength: 120 })}
      {field('city', 'City', { maxLength: 60 })}
      {field('latitude', 'Latitude', {
        type: 'number',
        step: 'any',
        min: -90,
        max: 90,
      })}
      {field('longitude', 'Longitude', {
        type: 'number',
        step: 'any',
        min: -180,
        max: 180,
      })}
      {field('startDate', 'Starts', { type: 'date' })}
      {field('endDate', 'Ends', { type: 'date', min: form.startDate })}
      {field('imageUrl', 'Image URL (optional)', {
        type: 'url',
        required: false,
      })}
      <div className="wide form-actions">
        {error && (
          <p className="alert" role="alert">
            {error}
          </p>
        )}
        {message && <span className="saved-note">{message}</span>}
        <button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save event'}
        </button>
      </div>
    </form>
  );
}
