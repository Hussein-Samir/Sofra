import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { BUSINESS_TYPES } from '@sofra/shared';
import { api, errorText, fieldErrors } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { Alert, Field } from '../../components/UI.jsx';

export default function BusinessPage() {
  const { t } = useI18n(); const { biz, reload } = useOutletContext(); const { refresh } = useAuth();
  const b = biz || {}, br = b.branches?.[0] || {};
  const locked = b.status === 'verified' || b.status === 'suspended' || b.status === 'applied';
  const [f, setF] = useState({ name: b.name || '', nameAr: b.nameAr || '', type: b.type || 'cafe', phone: b.phone || '', licenseNumber: b.licenseNumber || '', registrationNumber: b.registrationNumber || '',
    branchName: br.name || '', address: br.address || '', lng: br.location?.coordinates?.[0] ?? 31.2357, lat: br.location?.coordinates?.[1] ?? 30.0444 });
  const [error, setError] = useState(null), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const fe = fieldErrors(error, t);
  const locate = () => navigator.geolocation?.getCurrentPosition((g) => setF({ ...f, lat: g.coords.latitude, lng: g.coords.longitude }));
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError(null);
    const body = { name: f.name, nameAr: f.nameAr || undefined, type: f.type, phone: f.phone, licenseNumber: f.licenseNumber, registrationNumber: f.registrationNumber,
      branches: [{ name: f.branchName || f.name, address: f.address, location: { type: 'Point', coordinates: [Number(f.lng), Number(f.lat)] } }] };
    try { await (biz ? api.put('/businesses/mine', body) : api.post('/businesses/apply', body)); setMsg(t('biz.sent')); await reload(); await refresh(); }
    catch (er) { setError(er); } finally { setBusy(false); }
  };
  return (
    <form className="stack" style={{ gap: 18 }} onSubmit={submit} noValidate>
      <h1>{t('seller.business')}</h1><p className="muted">{t('biz.intro')}</p>
      <Alert kind="ok">{msg}</Alert><Alert>{!Object.keys(fe).length && errorText(error, t)}</Alert>
      <fieldset disabled={locked} style={{ border: 0, padding: 0, margin: 0 }} className="card stack">
        <div className="grid2">
          <Field label={t('biz.name')} error={fe.name}><input value={f.name} onChange={set('name')} /></Field>
          <Field label={t('biz.nameAr')}><input dir="rtl" value={f.nameAr} onChange={set('nameAr')} /></Field>
          <Field label={t('biz.type')}><select value={f.type} onChange={set('type')}>{BUSINESS_TYPES.map((x) => <option key={x} value={x}>{t('bizType.' + x)}</option>)}</select></Field>
          <Field label={t('field.phone')} error={fe.phone}><input type="tel" dir="ltr" value={f.phone} onChange={set('phone')} /></Field>
          <Field label={t('biz.license')} error={fe.licenseNumber} hint={t('biz.licenseHint')}><input dir="ltr" value={f.licenseNumber} onChange={set('licenseNumber')} /></Field>
          <Field label={t('biz.registration')} error={fe.registrationNumber}><input dir="ltr" value={f.registrationNumber} onChange={set('registrationNumber')} /></Field>
          <Field label={t('biz.branch')}><input value={f.branchName} onChange={set('branchName')} /></Field>
          <Field label={t('biz.address')} error={fe['branches.0.address']}><input value={f.address} onChange={set('address')} /></Field>
          <Field label={t('biz.lat')}><input type="number" step="any" dir="ltr" value={f.lat} onChange={set('lat')} /></Field>
          <Field label={t('biz.lng')}><input type="number" step="any" dir="ltr" value={f.lng} onChange={set('lng')} /></Field>
        </div>
        <button type="button" className="btn alt" onClick={locate}>📍 {t('home.useLocation')}</button>
      </fieldset>
      {!locked && <button className="btn primary" disabled={busy}>{biz ? t('biz.resubmit') : t('biz.apply')}</button>}
    </form>
  );
}
