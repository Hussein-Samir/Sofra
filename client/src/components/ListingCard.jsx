import { Link } from 'react-router-dom';
import { useI18n } from '../lib/i18n.jsx';
import { money, time, distance, num, pick } from '../lib/format.js';
import { Photo } from './UI.jsx';

export default function ListingCard({ l }) {
  const { t, lang } = useI18n();
  const biz = l.business || {};
  const off = Math.round((1 - l.priceDiscounted / l.priceOriginal) * 100);
  return (
    <Link to={`/listing/${l._id}`} className="card lcard">
      <div className="pic"><Photo src={l.photoUrl} alt={pick(l, 'title', lang)} /></div>
      <div className="info">
        <div className="row between"><h3>{pick(l, 'title', lang)}</h3><span className="off">−{num(off, lang)}%</span></div>
        <span className="muted small">{pick(biz, 'name', lang)}{l.distance != null && ` · ${distance(l.distance, lang)}`}</span>
        <span className="price"><s>{money(l.priceOriginal, lang)}</s><b>{money(l.priceDiscounted, lang)}</b></span>
        <span className="small">🕒 {t('listing.pickup')} {time(l.pickupStart, lang)}–{time(l.pickupEnd, lang)} · {num(l.quantityAvailable, lang)} {t('listing.left')}</span>
        <div>{l.foodSafety?.noCommonAllergens ? <span className="tag">{t('safety.none')}</span> : l.foodSafety?.allergens?.map((a) => <span className="tag" key={a}>{t('allergen.' + a)}</span>)}</div>
      </div>
    </Link>
  );
}
