import { useState } from 'react';
import { Navigate, useNavigate, Link } from 'react-router-dom';
import { api, errorText } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { money, time, pick } from '../lib/format.js';
import { Alert, Field } from '../components/UI.jsx';

export default function Checkout() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const { items, total, clear, remove } = useCart();
  const nav = useNavigate();
  const [phone, setPhone] = useState(user?.phone || ''), [note, setNote] = useState(''), [ack, setAck] = useState(false);
  const [error, setError] = useState(null), [busy, setBusy] = useState(false);
  if (!items.length) return <Navigate to="/cart" replace />;

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError(null);
    try {
      const r = await api.post('/orders/checkout', { items: items.map((i) => ({ listingId: i.listing.id, quantity: i.quantity })), phone, note: note || undefined, paymentMethod: 'cash_on_pickup', safetyAcknowledged: ack });
      clear(); nav(`/orders/done/${r.checkoutId}`, { replace: true });
    } catch (err) {
      setError(err);
      if (err.details?.listingId && err.code === 'order.unavailable') remove(err.details.listingId);   // drop the line that no longer exists
    } finally { setBusy(false); }
  };
  return (
    <form className="stack" style={{ gap: 20 }} onSubmit={submit} noValidate>
      <h1>{t('checkout.title')}</h1>
      <div className="detail" style={{ alignItems: 'start' }}>
        <div className="stack">
          <div className="card stack">
            <h2>{t('checkout.contact')}</h2>
            <Field label={t('field.phone')} hint={t('checkout.phoneHint')}><input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" required autoComplete="tel" /></Field>
            <Field label={t('checkout.note')}><textarea value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} /></Field>
          </div>
          <div className="card stack">
            <h2>{t('checkout.payment')}</h2>
            <label className="check"><input type="radio" checked readOnly /> <span><b>{t('checkout.cashTitle')}</b><br /><span className="muted small">{t('checkout.cash')}</span></span></label>
          </div>
          <div className="card stack">
            <h2>{t('safety.title')}</h2>
            <p className="muted small">{t('checkout.safetyIntro')}</p>
            <label className="check"><input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} /> <span>{t('safety.ack')}</span></label>
          </div>
        </div>
        <div className="card stack">
          <h2>{t('checkout.summary')}</h2>
          {items.map(({ listing: l, quantity }) => (
            <div className="kv" key={l.id}><span>{quantity} × {pick(l, 'title', lang)}<br /><span className="small">{time(l.pickupStart, lang)}–{time(l.pickupEnd, lang)}</span></span><span>{money(l.price * quantity, lang)}</span></div>))}
          <div className="row between"><b>{t('cart.total')}</b><b style={{ fontSize: '1.4rem' }}>{money(total, lang)}</b></div>
          <Alert>{errorText(error, t)}</Alert>
          <button className="btn primary block" disabled={!ack || busy}>{busy ? '…' : t('checkout.confirm')}</button>
          <Link to="/cart" className="btn alt block">{t('checkout.back')}</Link>
        </div>
      </div>
    </form>
  );
}
