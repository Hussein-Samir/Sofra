import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { money, dateTime, time, pick } from '../lib/format.js';
import { Spinner, Alert, Empty, StatusBadge } from '../components/UI.jsx';

export default function MyOrders() {
  const { t, lang } = useI18n();
  const [orders, setOrders] = useState(null), [error, setError] = useState(null), [tab, setTab] = useState('active');
  const load = useCallback(() => api.get('/orders/mine').then(setOrders).catch(setError), []);
  useEffect(() => { load(); }, [load]);
  const cancel = async (id) => { if (!window.confirm(t('orders.confirmCancel'))) return; try { await api.post(`/orders/${id}/cancel`, {}); setError(null); load(); } catch (e) { setError(e); } };
  if (!orders) return <Spinner />;
  const list = orders.filter((o) => (tab === 'active') === (o.status === 'confirmed' || o.status === 'pending'));
  return (
    <div className="stack" style={{ gap: 16 }}>
      <h1>{t('nav.orders')}</h1>
      <div className="tabs">{['active', 'past'].map((k) => <button key={k} className={`chip${tab === k ? ' on' : ''}`} onClick={() => setTab(k)}>{t('orders.' + k)}</button>)}</div>
      <Alert>{errorText(error, t)}</Alert>
      {list.length === 0 ? <Empty icon="🧾">{t('orders.empty')} <Link to="/" className="btn sm">{t('nav.browse')}</Link></Empty> : list.map((o) => (
        <div className="card stack" key={o._id}>
          <div className="row between"><b>{o.quantity} × {pick(o.listingId, 'title', lang)}</b><StatusBadge status={o.status} /></div>
          <div className="muted small">{pick(o.businessId, 'name', lang)} · {dateTime(o.pickupStart, lang)} – {time(o.pickupEnd, lang)} · {money(o.totalPrice, lang)}</div>
          {o.status === 'confirmed' && (<><div className="code" aria-label={t('orders.code')}>{o.pickupCode}</div><p className="muted small">{t('orders.showCode')}</p>
            <div className="row"><button className="btn danger sm" onClick={() => cancel(o._id)}>{t('common.cancel')}</button></div></>)}
          {o.cancelReason && o.status !== 'cancelled' && <p className="muted small">{t('orders.reason')}: {o.cancelReason}</p>}
        </div>))}
    </div>
  );
}
