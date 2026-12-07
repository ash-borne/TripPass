import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiPost } from '../utils/api.js';

// One form for both log in and sign up; mode="register" adds the name field
export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  // ProtectedRoute sends users here with the page they wanted
  const from = location.state?.from ?? '/';

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (isRegister && form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      const body = isRegister ? form : { email: form.email, password: form.password };
      const data = await apiPost(isRegister ? '/auth/register' : '/auth/login', body);
      login(data); // stores the returned JWT
      navigate(from, { replace: true });
    } catch (err) {
      if (err.status === 401) setError('Incorrect email or password.');
      else if (err.status) setError(err.message);
      else setError('Could not reach the TripPass server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const canSubmit = form.email && form.password && (!isRegister || form.name);

  return (
    <div className="form-page card">
      <h1>{isRegister ? 'Create your account' : 'Log in'}</h1>
      {location.state?.from && <p className="muted">Please log in to continue.</p>}

      <form className="form" onSubmit={handleSubmit} noValidate>
        {isRegister && (
          <label className="form-field">
            <span>Full name</span>
            <input name="name" value={form.name} onChange={handleChange} autoComplete="name" />
          </label>
        )}
        <label className="form-field">
          <span>Email</span>
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            autoComplete="email"
          />
        </label>
        <label className="form-field">
          <span>Password</span>
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            autoComplete={isRegister ? 'new-password' : 'current-password'}
          />
          {isRegister && <small className="muted">At least 8 characters</small>}
        </label>

        {error && (
          <p className="alert" role="alert">
            {error}
          </p>
        )}

        <button type="submit" disabled={submitting || !canSubmit}>
          {submitting ? 'Please wait…' : isRegister ? 'Sign up' : 'Log in'}
        </button>
      </form>

      <p className="muted">
        {isRegister ? 'Already have an account? ' : 'New to TripPass? '}
        <Link to={isRegister ? '/login' : '/register'} state={location.state}>
          {isRegister ? 'Log in' : 'Create an account'}
        </Link>
      </p>
    </div>
  );
}
