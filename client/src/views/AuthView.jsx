// Login e registrazione.
import { useState } from 'react';
import { api } from '../lib/api.js';

const EMPTY = { username: '', email: '', password: '' };

export default function AuthView({ onAuthenticated }) {
  const [signup, setSignup] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');

  const field = name => ({
    value: form[name],
    onChange: e => setForm({ ...form, [name]: e.target.value })
  });

  const toggleMode = () => {
    setSignup(!signup);
    setError('');
  };

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    const username = form.username.trim();
    const body = signup
      ? { username, email: form.email.trim(), password: form.password }
      : { identifier: username, password: form.password };
    try {
      const { token } = await api(signup ? '/auth/signup' : '/auth/login', { method: 'POST', body });
      onAuthenticated(token);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="card auth">
      <div className="auth__intro">
        <div className="logo logo--large">🧠</div>
        <h2 className="auth__title">DuoDIEF</h2>
        <p className="auth__tagline">Sfida i tuoi amici. Scala la classifica ELO.</p>
      </div>
      <form className="stack-sm" onSubmit={handleSubmit}>
        <input className="field" placeholder={signup ? 'Username' : 'Username o email'} autoComplete="username" required {...field('username')} />
        <input className="field" type="email" placeholder="Email" autoComplete="email" hidden={!signup} required={signup} {...field('email')} />
        <input className="field" type="password" placeholder="Password" autoComplete="current-password" required {...field('password')} />
        <p className="error">{error}</p>
        <button className="btn btn--primary btn--block auth__submit">{signup ? 'Registrati' : 'Accedi'}</button>
      </form>
      <button className="auth__toggle" onClick={toggleMode}>
        {signup ? 'Hai già un account? Accedi' : 'Non hai un account? Registrati'}
      </button>
    </main>
  );
}
