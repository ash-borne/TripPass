import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext.jsx';

const SavedEventsContext = createContext(null);
const GUEST_KEY = 'trippass-saved:guest';
// One shared empty list, so `events` keeps the same identity between renders
const NONE = [];

// Guests' saves live in localStorage until they log in
function readGuestList() {
  try {
    const saved = JSON.parse(localStorage.getItem(GUEST_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

// Logged-in users: the list is stored by the API, so it follows them to any device.
// Guests: kept in the browser, then merged into the account on login.
export function SavedEventsProvider({ children }) {
  const { user, authFetch } = useAuth();
  const [guestEvents, setGuestEvents] = useState(readGuestList);
  // The server list, tagged with whose it is so a stale list is never shown
  const [server, setServer] = useState({ userId: null, events: [] });
  const [error, setError] = useState('');

  // Keep the guest list in localStorage
  useEffect(() => {
    localStorage.setItem(GUEST_KEY, JSON.stringify(guestEvents));
  }, [guestEvents]);

  // On login: merge any guest saves into the account, then load the account's list
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const ids = readGuestList().map((e) => e.id);
    const request = ids.length
      ? authFetch('/saved-events/merge', { method: 'POST', body: { eventIds: ids } })
      : authFetch('/saved-events');
    request
      .then((events) => {
        if (cancelled) return;
        setServer({ userId: user.id, events });
        if (ids.length) setGuestEvents([]);
      })
      .catch((err) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [user, authFetch]);

  const events = user
    ? server.userId === user.id
      ? server.events
      : NONE
    : guestEvents;
  const loading = Boolean(user) && server.userId !== user.id;

  const isSaved = useCallback((id) => events.some((e) => e.id === id), [events]);

  // Save or unsave. For logged-in users the change shows at once and is
  // undone if the API call fails.
  const toggle = useCallback(
    async (event) => {
      setError('');
      const saved = events.some((e) => e.id === event.id);
      const next = saved ? events.filter((e) => e.id !== event.id) : [...events, event];

      if (!user) {
        setGuestEvents(next);
        return;
      }
      const before = server;
      setServer({ userId: user.id, events: next });
      try {
        await authFetch(`/saved-events/${event.id}`, { method: saved ? 'DELETE' : 'PUT' });
      } catch (err) {
        setServer(before);
        setError(err.message);
      }
    },
    [events, user, server, authFetch],
  );

  const value = useMemo(
    () => ({ events, count: events.length, loading, error, isSaved, toggle }),
    [events, loading, error, isSaved, toggle],
  );

  return <SavedEventsContext.Provider value={value}>{children}</SavedEventsContext.Provider>;
}

export function useSavedEvents() {
  const context = useContext(SavedEventsContext);
  if (!context) throw new Error('useSavedEvents must be used inside <SavedEventsProvider>');
  return context;
}
