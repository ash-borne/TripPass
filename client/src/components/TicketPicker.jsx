import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { formatKes } from '../utils/format.js';

const MAX_PER_ORDER = 10;

// Lets the user choose a ticket type and how many, then buys them.
// onBought(order) runs after a successful purchase.
export default function TicketPicker({ ticketTypes, onBought }) {
  const { token, authFetch } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const firstAvailable = ticketTypes.find((t) => t.available > 0);
  const [ticketTypeId, setTicketTypeId] = useState(firstAvailable?.id ?? null);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (ticketTypes.length === 0) {
    return <p className="muted">Tickets are not on sale yet.</p>;
  }

  const selected = ticketTypes.find((t) => t.id === ticketTypeId);
  const maxQuantity = Math.min(selected?.available ?? 0, MAX_PER_ORDER);

  function choose(id) {
    setTicketTypeId(id);
    setQuantity(1);
    setError('');
  }

  async function handleBuy() {
    // Logged-out users log in first and come back here
    if (!token) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const order = await authFetch('/orders', {
        method: 'POST',
        body: { ticketTypeId, quantity },
      });
      onBought(order);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="ticket-picker">
      <fieldset>
        <legend>Choose a ticket</legend>
        {ticketTypes.map((t) => {
          const soldOut = t.available === 0;
          return (
            <label
              key={t.id}
              className={`ticket-option${t.id === ticketTypeId ? ' selected' : ''}${soldOut ? ' sold-out' : ''}`}
            >
              <input
                type="radio"
                name="ticketType"
                value={t.id}
                checked={t.id === ticketTypeId}
                disabled={soldOut}
                onChange={() => choose(t.id)}
              />
              <span className="ticket-name">
                {t.name}
                {t.description && <small className="muted">{t.description}</small>}
              </span>
              <span className="ticket-price">
                {t.price === 0 ? 'Free' : formatKes(t.price)}
                <small className={t.available <= 10 ? 'low' : 'muted'}>
                  {soldOut ? 'Sold out' : t.available <= 10 ? `Only ${t.available} left` : 'Available'}
                </small>
              </span>
            </label>
          );
        })}
      </fieldset>

      {selected && maxQuantity > 0 && (
        <>
          <label className="form-field inline">
            <span>Tickets</span>
            <select value={quantity} onChange={(e) => setQuantity(Number(e.target.value))}>
              {Array.from({ length: maxQuantity }, (_, i) => i + 1).map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <p className="order-total">
            Total <strong>{formatKes(selected.price * quantity)}</strong>
          </p>
        </>
      )}

      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}

      <button
        type="button"
        className="full-width"
        disabled={submitting || !selected || maxQuantity === 0}
        onClick={handleBuy}
      >
        {submitting ? 'Booking…' : token ? 'Book tickets' : 'Log in to book'}
      </button>
    </div>
  );
}
