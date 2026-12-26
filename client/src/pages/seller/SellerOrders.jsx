import { useCallback, useEffect, useState } from 'react';
import { api, errorText } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { money, time, dateTime, pick } from '../../lib/format.js';
import { Spinner, Alert, Empty, StatusBadge } from '../../components/UI.jsx';

function OrderCard({ o, onDone }) {
  const { t, lang } = useI18n();
  const [code, setCode] = useState(''), [reason, setReason] = useState(''), [rejecting, setRejecting] = useState(false), [error, setError] = useState(null);
  const run = async (fn) => { try { await fn(); setError(null); onDone(); } catch (e) { setError(e); } };
  return (
    <div className="card stack">
      <div className="row between"><b>{o.quantity} × {pick(o.listingId, 'title', lang)}</b><StatusBadge status={o.status} /></div>
      <div className="muted small">{o.customerId?.name} · {o.contactPhone} · {money(o.totalPrice, lang)} · {dateTime(o.pickupStart, lang)}–{time(o.pickupEnd, lang)}</div>
      {o.note && <div className="small">📝 {o.note}</div>}
      <Alert>{errorText(error, t)}</Alert>
      {o.status === 'confirmed' && !rejecting && (
        <div className="row"><input style={{ maxWidth: 160 }} inputMode="numeric" maxLength={6} dir="ltr" placeholder={t('orders.code')} aria-label={t('orders.code')} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
          <button className="btn sm" disabled={code.length !== 6} onClick={() => run(() => api.post(`/orders/${o._id}/complete`, { pickupCode: code }))}>{t('seller.complete')}</button>
          <button className="btn danger sm" onClick={() => setRejecting(true)}>{t('seller.reject')}</button></div>)}
      {rejecting && <div className="row"><input className="grow" placeholder={t('seller.rejectReason')} value={reason} onChange={(e) => setReason(e.target.value)} />
        <button className="btn danger sm" disabled={reason.trim().length < 2} onClick={() => run(() => api.post(`/orders/${o._id}/cancel`, { reason }))}>{t('seller.reject')}</button>
        <button className="btn alt sm" onClick={() => setRejecting(false)}>{t('common.cancel')}</button></div>}
    </div>
  );
}

export default function SellerOrders() {
  const { t } = useI18n(); const [rows, setRows] = useState(null), [tab, setTab] = useState('confirmed');
  const load = useCallback(() => api.get('/seller/orders').then(setRows), []);
  useEffect(() => { load(); }, [load]);
  if (!rows) return <Spinner />;
  const shown = rows.filter((o) => (tab === 'confirmed' ? o.status === 'confirmed' : o.status !== 'confirmed'));
  return (
    <div className="stack"><h1>{t('seller.orders')}</h1>
      <div className="tabs">{['confirmed', 'history'].map((k) => <button key={k} className={`chip${tab === k ? ' on' : ''}`} onClick={() => setTab(k)}>{t('seller.tab.' + k)}</button>)}</div>
      {shown.length === 0 ? <Empty icon="🧾">{t('seller.noOrders')}</Empty> : shown.map((o) => <OrderCard key={o._id} o={o} onDone={load} />)}
    </div>
  );
}
