import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, errorText } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { money, time, dateTime, pick } from '../lib/format.js';
import { Spinner, Alert } from '../components/UI.jsx';

export default function OrderDone() {
  const { checkoutId } = useParams();
  const { t, lang } = useI18n();
  const [orders, setOrders] = useState(null), [error, setError] = useState(null);
  useEffect(() => { api.get('/orders/mine?checkoutId=' + checkoutId).then(setOrders).catch(setError); }, [checkoutId]);
  if (error) return <Alert>{errorText(error, t)}</Alert>;
  if (!orders) return <Spinner />;
  return (
    <div className="stack" style={{ gap: 20, maxWidth: 640, marginInline: 'auto' }}>
      <div className="banner ok center" style={{ fontSize: '1.2rem' }}>✅ {t('done.title')}</div>
      <p className="muted center">{t('done.sub')}</p>
      {orders.map((o) => (
        <div className="card stack" key={o._id}>
          <div className="row between"><b>{o.quantity} × {pick(o.listingId, 'title', lang)}</b><b>{money(o.totalPrice, lang)}</b></div>
          <div className="code" aria-label={t('orders.code')}>{o.pickupCode}</div>
          <div className="kv"><span>{t('orders.seller')}</span><span>{pick(o.businessId, 'name', lang)}</span></div>
          <div className="kv"><span>{t('orders.window')}</span><span>{dateTime(o.pickupStart, lang)} – {time(o.pickupEnd, lang)}</span></div>
          <div className="kv"><span>{t('checkout.payment')}</span><span>{t('checkout.cashTitle')}</span></div>
        </div>))}
      <div className="row" style={{ justifyContent: 'center' }}><Link className="btn primary" to="/orders">{t('nav.orders')}</Link><Link className="btn alt" to="/">{t('nav.browse')}</Link></div>
    </div>
  );
}
