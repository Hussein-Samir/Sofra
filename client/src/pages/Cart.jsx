import { Link, useNavigate } from 'react-router-dom';
import { useI18n } from '../lib/i18n.jsx';
import { useCart } from '../context/CartContext.jsx';
import { money, time, num, pick } from '../lib/format.js';
import { Empty, Stepper, Photo } from '../components/UI.jsx';

export default function Cart() {
  const { t, lang } = useI18n();
  const { items, total, setQty, remove } = useCart();
  const nav = useNavigate();
  if (!items.length) return <Empty icon="🛒">{t('cart.empty')} <Link to="/" className="btn sm" style={{ marginInlineStart: 8 }}>{t('nav.browse')}</Link></Empty>;
  return (
    <div className="stack" style={{ gap: 20 }}>
      <h1>{t('cart.title')}</h1>
      <div className="stack">
        {items.map(({ listing: l, quantity }) => (
          <div className="card row" key={l.id}>
            <div style={{ width: 84, height: 64, borderRadius: 10, overflow: 'hidden', background: 'var(--warn)', display: 'grid', placeItems: 'center' }}><Photo src={l.photoUrl} /></div>
            <div className="grow"><Link to={`/listing/${l.id}`}><b>{pick(l, 'title', lang)}</b></Link>
              <div className="muted small">{pick({ name: l.business, nameAr: l.businessAr }, 'name', lang)} · {time(l.pickupStart, lang)}–{time(l.pickupEnd, lang)}</div></div>
            <Stepper value={quantity} max={l.max} onChange={(q) => setQty(l.id, q)} label={t('listing.qty')} />
            <b>{money(l.price * quantity, lang)}</b>
            <button className="pill" onClick={() => remove(l.id)} aria-label={t('cart.remove')}>✕</button>
          </div>))}
      </div>
      <div className="card row between"><b>{t('cart.total')}</b><b style={{ fontSize: '1.4rem' }}>{money(total, lang)}</b></div>
      <p className="muted small">{t('checkout.cash')} · {num(items.length, lang)} {t('cart.lines')}</p>
      <button className="btn primary" onClick={() => nav('/checkout')}>{t('cart.checkout')}</button>
    </div>
  );
}
