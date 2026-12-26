import { useState } from 'react';
import { api, errorText, fieldErrors } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { Alert, Field } from '../components/UI.jsx';

export default function Profile() {
  const { t } = useI18n(); const { user, updateProfile } = useAuth();
  const [f, setF] = useState({ name: user.name, phone: user.phone || '', language: user.language });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState(''), [error, setError] = useState(null), [pwError, setPwError] = useState(null);
  const fe = fieldErrors(error, t);
  const save = async (e) => { e.preventDefault(); setError(null); try { await updateProfile({ ...f, phone: f.phone || undefined }); setMsg(t('profile.saved')); } catch (er) { setError(er); } };
  const change = async (e) => { e.preventDefault(); setPwError(null); try { await api.post('/auth/change-password', pw); setPw({ currentPassword: '', newPassword: '' }); setMsg(t('profile.pwChanged')); } catch (er) { setPwError(er); } };
  return (
    <div className="grid2" style={{ alignItems: 'start' }}>
      <form className="card stack" onSubmit={save} noValidate>
        <h2>{t('profile.title')}</h2><Alert kind="ok">{msg}</Alert><Alert>{!Object.keys(fe).length && errorText(error, t)}</Alert>
        <Field label={t('field.email')}><input value={user.email} readOnly dir="ltr" /></Field>
        <Field label={t('field.name')} error={fe.name}><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label={t('field.phone')} error={fe.phone}><input type="tel" dir="ltr" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label={t('profile.lang')}><select value={f.language} onChange={(e) => setF({ ...f, language: e.target.value })}><option value="ar">العربية</option><option value="en">English</option></select></Field>
        <button className="btn primary">{t('common.save')}</button>
      </form>
      <form className="card stack" onSubmit={change} noValidate>
        <h2>{t('profile.password')}</h2><Alert>{errorText(pwError, t)}</Alert>
        <Field label={t('profile.current')}><input type="password" dir="ltr" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} autoComplete="current-password" /></Field>
        <Field label={t('profile.new')} hint={t('auth.passwordHint')}><input type="password" dir="ltr" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} autoComplete="new-password" /></Field>
        <button className="btn primary">{t('profile.change')}</button>
      </form>
    </div>
  );
}
