import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { errorText, fieldErrors } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { homeFor } from '../components/Guard.jsx';
import { Alert, Field } from '../components/UI.jsx';

export default function Register() {
  const { t, lang } = useI18n(); const { register } = useAuth(); const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '', phone: '', role: 'customer' });
  const [error, setError] = useState(null), [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const fe = fieldErrors(error, t);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError(null);
    try { const u = await register({ ...f, phone: f.phone || undefined, language: lang }); nav(homeFor(u), { replace: true }); }
    catch (err) { setError(err); } finally { setBusy(false); }
  };
  return (
    <form className="card stack authbox" onSubmit={submit} noValidate>
      <h1>{t('auth.registerTitle')}</h1>
      <div className="tabs" role="radiogroup" aria-label={t('auth.iam')}>
        {['customer', 'seller_staff'].map((r) => <button type="button" key={r} role="radio" aria-checked={f.role === r} className={`chip${f.role === r ? ' on' : ''}`} onClick={() => setF({ ...f, role: r })}>{t('role.' + r)}</button>)}
      </div>
      {f.role === 'seller_staff' && <Alert kind="info">{t('auth.sellerNote')}</Alert>}
      <Alert>{!Object.keys(fe).length && errorText(error, t)}</Alert>
      <Field label={t('field.name')} error={fe.name}><input value={f.name} onChange={set('name')} autoComplete="name" /></Field>
      <Field label={t('field.email')} error={fe.email}><input type="email" value={f.email} onChange={set('email')} autoComplete="email" dir="ltr" /></Field>
      <Field label={t('field.phone')} error={fe.phone}><input type="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" dir="ltr" /></Field>
      <Field label={t('field.password')} error={fe.password} hint={t('auth.passwordHint')}><input type="password" value={f.password} onChange={set('password')} autoComplete="new-password" dir="ltr" /></Field>
      <button className="btn primary block" disabled={busy}>{t('nav.register')}</button>
      <p className="muted small center">{t('auth.haveAccount')} <Link to="/login"><b>{t('nav.login')}</b></Link></p>
    </form>
  );
}
