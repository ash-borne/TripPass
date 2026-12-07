import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';

// Ticket types of one event: change price or quantity, add, remove
export default function TicketTypesEditor({ eventId, ticketTypes, onChange }) {
  const { authFetch } = useAuth();
  const [error, setError] = useState('');

  // Runs one API call, then reloads the event
  async function run(path, method, body) {
    setError('');
    try {
      await authFetch(path, { method, body });
      await onChange();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  return (
    <div className="card ticket-editor">
      <h3>Ticket types</h3>
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      {ticketTypes.length === 0 && (
        <p className="muted small">No tickets yet, so nobody can book this event.</p>
      )}
      <div className="ticket-rows">
        {ticketTypes.map((t) => (
          <TicketRow key={`${t.id}-${t.price}-${t.quantity}`} ticket={t} run={run} />
        ))}
        <NewTicketRow eventId={eventId} run={run} />
      </div>
    </div>
  );
}

function TicketRow({ ticket, run }) {
  const [price, setPrice] = useState(String(ticket.price));
  const [quantity, setQuantity] = useState(String(ticket.quantity));
  const changed = price !== String(ticket.price) || quantity !== String(ticket.quantity);

  return (
    <div className="ticket-row">
      <span className="ticket-name">
        <strong>{ticket.name}</strong>
        <span className="muted small">{ticket.sold} sold</span>
      </span>
      <label className="form-field">
        Price (KES)
        <input type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} />
      </label>
      <label className="form-field">
        Quantity
        <input
          type="number"
          min={1}
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
        />
      </label>
      <div className="row-actions">
        <button
          type="button"
          disabled={!changed}
          onClick={() =>
            run(`/ticket-types/${ticket.id}`, 'PATCH', {
              price: Number(price),
              quantity: Number(quantity),
            })
          }
        >
          Save
        </button>
        <button
          type="button"
          className="button-ghost danger"
          onClick={() =>
            window.confirm(`Remove the "${ticket.name}" ticket?`) &&
            run(`/ticket-types/${ticket.id}`, 'DELETE')
          }
        >
          Remove
        </button>
      </div>
    </div>
  );
}

function NewTicketRow({ eventId, run }) {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');

  async function add(e) {
    e.preventDefault();
    const ok = await run(`/events/${eventId}/ticket-types`, 'POST', {
      name: name.trim(),
      price: Number(price),
      quantity: Number(quantity),
    });
    if (ok) {
      setName('');
      setPrice('');
      setQuantity('');
    }
  }

  return (
    <form className="ticket-row new-ticket" onSubmit={add}>
      <label className="form-field">
        New ticket
        <input
          placeholder="e.g. Early bird"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={40}
        />
      </label>
      <label className="form-field">
        Price (KES)
        <input
          type="number"
          min={0}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          required
        />
      </label>
      <label className="form-field">
        Quantity
        <input
          type="number"
          min={1}
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          required
        />
      </label>
      <div className="row-actions">
        <button type="submit">Add</button>
      </div>
    </form>
  );
}
