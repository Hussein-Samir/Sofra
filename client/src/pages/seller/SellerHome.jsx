import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { money, num } from '../../lib/format.js';
import { Spinner } from '../../components/UI.jsx';

export default function SellerHome() {
  const { t, lang } = useI18n(); const [s, setS] = useState(null);
  useEffect(() => { api.get('/seller/stats').then(setS); }, []);
  if (!s) return <Spinner />;
  const cards = [['liveListings', num(s.liveListings, lang)], ['confirmed', num(s.confirmed, lang)], ['completed', num(s.completed, lang)], ['noShows', num(s.noShows, lang)], ['portionsRescued', num(s.portionsRescued, lang)], ['revenue', money(s.revenue, lang)]];
  return <div className="stack"><h1>{t('seller.dashboard')}</h1><div className="stats">{cards.map(([k, v]) => <div className="card stat" key={k}><b>{v}</b><span>{t('sstat.' + k)}</span></div>)}</div></div>;
}
