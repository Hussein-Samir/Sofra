import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { api, errorText } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { money, time, num, pick } from '../lib/format.js';
import SafetyPanel from '../components/SafetyPanel.jsx';
import { Spinner, Alert, Stepper, Photo, StatusBadge } from '../components/UI.jsx';

export default function ListingPage() {
  const { id } = useParams();
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const cart = useCart();
  const nav = useNavigate();
  const [l, setL] = useState(null), [error, setError] = useState(null), [qty, setQty] = useState(1);
  const [report, setReport] = useState({ open: false, text: '', done: false }), [added, setAdded] = useState(false);

  useEffect(() => { api.get('/listings/' + id).then(setL).catch(setError); }, [id]);
  if (error) return <Alert>{errorText(error, t)}</Alert>;
  if (!l) return <Spinner />;

  const open = l.status === 'live' && l.quantityAvailable > 0 && new Date(l.pickupEnd) > new Date();
  const max = Math.min(l.maxPerCustomer, l.quantityAvailable);
  const canBuy = open && (!user || user.role === 'customer');
  const off = Math.round((1 - l.priceDiscounted / l.priceOriginal) * 100);
  const submitReport = async () => { try { await api.post('/reports', { listingId: id, reason: report.text }); setReport({ open: false, text: '', done: true }); } catch (e) { setError(e); } };

  return (
    <div className="stack" style={{ gap: 20 }}>
      <Link to="/" className="muted">‹ {t('nav.browse')}</Link>
      <div className="detail">
        <div className="pic"><Photo src={l.photoUrl} alt={pick(l, 'title', lang)} /></div>
        <div className="stack">
          <div className="row between"><h1>{pick(l, 'title', lang)}</h1>{!open && <StatusBadge status={l.status === 'live' ? 'sold_out' : l.status} />}</div>
          <p className="muted">{pick(l, 'description', lang)}</p>
          <div className="price"><s>{money(l.priceOriginal, lang)}</s> <b style={{ fontSize: '1.6rem' }}>{money(l.priceDiscounted, lang)}</b> <span className="off">−{num(off, lang)}%</span></div>
          <div className="banner info">🕒 {t('listing.pickupBy')} {time(l.pickupEnd, lang)} ({time(l.pickupStart, lang)}–{time(l.pickupEnd, lang)}) · {num(l.quantityAvailable, lang)} {t('listing.left')}</div>
          <div className="muted small">📍 {pick(l.business, 'name', lang)}{l.business?.address && ` · ${l.business.address}`}</div>
          <SafetyPanel listing={l} />
          {canBuy ? (
            <div className="stack">
              <div className="row between"><span className="lab">{t('listing.qty')} <span className="muted small">({t('listing.max', { n: num(l.maxPerCustomer, lang) })})</span></span><Stepper value={qty} max={max} onChange={setQty} label={t('listing.qty')} /></div>
              <div className="row">
                <button className="btn grow" onClick={() => { cart.add(l, qty); nav('/checkout'); }}>{t('listing.reserve')}</button>
                <button className="btn alt" onClick={() => { cart.add(l, qty); setAdded(true); }}>{added ? '✓ ' + t('listing.added') : t('listing.addCart')}</button>
              </div>
              <p className="muted small">{t('checkout.cash')}</p>
            </div>
          ) : !open ? <Alert kind="info">{t('listing.closed')}</Alert> : <Alert kind="info">{t('listing.customersOnly')}</Alert>}
          {user && (report.done ? <Alert kind="ok">{t('report.thanks')}</Alert> : report.open ? (
            <div className="stack"><textarea aria-label={t('report.reason')} placeholder={t('report.reason')} value={report.text} onChange={(e) => setReport({ ...report, text: e.target.value })} />
              <div className="row"><button className="btn sm" onClick={submitReport} disabled={report.text.trim().length < 5}>{t('report.send')}</button><button className="btn alt sm" onClick={() => setReport({ ...report, open: false })}>{t('common.cancel')}</button></div></div>
          ) : <button className="pill" onClick={() => setReport({ ...report, open: true })}>🚩 {t('report.open')}</button>)}
        </div>
      </div>
    </div>
  );
}
