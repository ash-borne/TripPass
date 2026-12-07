import { useSavedEvents } from '../context/SavedEventsContext.jsx';

// Heart toggle. `event` needs at least id, title and the card fields,
// because guests' saved lists are shown straight from what is stored.
export default function SaveButton({ event, withLabel = false }) {
  const { isSaved, toggle } = useSavedEvents();
  const saved = isSaved(event.id);
  const label = saved ? `Remove ${event.title} from saved` : `Save ${event.title}`;

  function handleClick(e) {
    // The button sits inside a card link, so do not follow the link
    e.preventDefault();
    e.stopPropagation();
    toggle(event);
  }

  return (
    <button
      type="button"
      className={`save-button${saved ? ' saved' : ''}${withLabel ? ' with-label' : ''}`}
      aria-pressed={saved}
      aria-label={label}
      title={label}
      onClick={handleClick}
    >
      <span aria-hidden="true">{saved ? '♥' : '♡'}</span>
      {withLabel && (saved ? 'Saved' : 'Save')}
    </button>
  );
}
