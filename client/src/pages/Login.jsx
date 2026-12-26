import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { errorText } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { homeFor } from '../components/Guard.jsx';
import { Alert, Field } from '../components/UI.jsx';

export default function Login() {
  const { t } = useI18n(); const { login } = useAuth(); const nav = useNavigate(); const loc = useLocation();
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [error, setError] = useState(null), [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError(null);
    try { const u = await login(email, password); nav(loc.state?.from && u.role === 'customer' ? loc.state.from : homeFor(u), { replace: true }); }
    catch (err) { setError(err); } finally { setBusy(false); }
  };
  return (
    <form className="card stack authbox" onSubmit={submit} noValidate>
      <h1>{t('auth.loginTitle')}</h1>
      <Alert>{errorText(error, t)}</Alert>
      <Field label={t('field.email')}><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" dir="ltr" /></Field>
      <Field label={t('field.password')}><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" dir="ltr" /></Field>
      <button className="btn primary block" disabled={busy}>{t('nav.login')}</button>
      <p className="muted small center">{t('auth.noAccount')} <Link to="/register"><b>{t('nav.register')}</b></Link></p>
    </form>
  );
}
