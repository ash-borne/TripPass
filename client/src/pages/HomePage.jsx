import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import EventCard from '../components/EventCard.jsx';
import { apiGet } from '../utils/api.js';
import { CATEGORIES, CATEGORY_LABELS } from '../utils/format.js';

// Filters live in the URL (?q=jazz&city=Mombasa), so a search can be shared
// and the back button restores it
const FILTERS = ['q', 'city', 'category', 'from', 'to'];

export default function HomePage() {
  const [params, setParams] = useSearchParams();
  const [form, setForm] = useState(() =>
    Object.fromEntries(FILTERS.map((k) => [k, params.get(k) ?? ''])),
  );
  const [cities, setCities] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const page = Number(params.get('page') ?? 1);

  useEffect(() => {
    apiGet('/events/cities').then(setCities).catch(() => setCities([]));
  }, []);

  // Fetch events whenever the URL changes. The AbortController cancels a
  // slower earlier request so its results never overwrite newer ones.
  useEffect(() => {
    const controller = new AbortController();
    apiGet(`/events?${params.toString()}`, { signal: controller.signal })
      .then((data) => {
        setResult(data);
        setError('');
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message || 'Could not load events.');
      });
    return () => controller.abort();
  }, [params]);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function applyFilters(next) {
    const clean = Object.fromEntries(Object.entries(next).filter(([, v]) => v));
    setParams(clean);
  }

  function handleSubmit(event) {
    event.preventDefault();
    applyFilters(form);
  }

  function clearFilters() {
    const empty = Object.fromEntries(FILTERS.map((k) => [k, '']));
    setForm(empty);
    setParams({});
  }

  function goToPage(n) {
    applyFilters({ ...Object.fromEntries(params), page: String(n) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const hasFilters = FILTERS.some((k) => params.get(k));

  return (
    <>
      <section className="hero">
        <h1>Your whole event trip, in one place</h1>
        <p>Book the ticket, find a place to stay near the venue, and rent a car for the dates.</p>
      </section>

      <form className="filters" onSubmit={handleSubmit} role="search">
        <input
          type="search"
          name="q"
          placeholder="Search events or venues"
          aria-label="Search events or venues"
          value={form.q}
          onChange={handleChange}
        />
        <select name="city" value={form.city} onChange={handleChange} aria-label="City">
          <option value="">All cities</option>
          {cities.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select name="category" value={form.category} onChange={handleChange} aria-label="Category">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
        <label className="date-filter">
          <span>From</span>
          <input type="date" name="from" value={form.from} onChange={handleChange} />
        </label>
        <label className="date-filter">
          <span>To</span>
          <input type="date" name="to" value={form.to} onChange={handleChange} />
        </label>
        <button type="submit">Search</button>
        {hasFilters && (
          <button type="button" className="button-ghost" onClick={clearFilters}>
            Clear
          </button>
        )}
      </form>

      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}

      {!result && !error && <p className="muted">Loading events…</p>}

      {result && result.items.length === 0 && (
        <div className="empty">
          <h2>No events found</h2>
          <p className="muted">Try another city, category or date range.</p>
        </div>
      )}

      {result && result.items.length > 0 && (
        <>
          <p className="muted small">
            {result.total} event{result.total === 1 ? '' : 's'}
          </p>
          <div className="event-grid">
            {result.items.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
          {result.totalPages > 1 && (
            <nav className="pagination" aria-label="Pages">
              <button type="button" disabled={page <= 1} onClick={() => goToPage(page - 1)}>
                Previous
              </button>
              <span>
                Page {page} of {result.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= result.totalPages}
                onClick={() => goToPage(page + 1)}
              >
                Next
              </button>
            </nav>
          )}
        </>
      )}
    </>
  );
}
