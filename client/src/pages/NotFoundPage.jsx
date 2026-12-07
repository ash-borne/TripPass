import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="message">
      <h1>Page not found</h1>
      <p>That address does not match any page.</p>
      <Link to="/">Back to events</Link>
    </div>
  );
}
