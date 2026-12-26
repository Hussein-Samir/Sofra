import { useEffect, useState } from 'react';
import { CAIRO, ALLERGENS } from '@sofra/shared';
import { api, errorText } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import ListingCard from '../components/ListingCard.jsx';
import { Spinner, Empty, Alert, Chips } from '../components/UI.jsx';

export default function Home() {
  const { t } = useI18n();
  const [pos, setPos] = useState(() => { try { return JSON.parse(localStorage.getItem('sofra_pos')) || { ...CAIRO, own: false }; } catch { return { ...CAIRO, own: false }; } });
  const [q, setQ] = useState(''), [sort, setSort] = useState('distance'), [radius, setRadius] = useState(5000), [exclude, setExclude] = useState([]);
  const [data, setData] = useState(null), [error, setError] = useState(null);

  useEffect(() => {
    setData(null);
    const id = setTimeout(async () => {
      const p = new URLSearchParams({ lat: pos.lat, lng: pos.lng, radius, sort });
      if (q.trim()) p.set('q', q.trim());
      if (exclude.length) p.set('exclude', exclude.join(','));
      try { setData(await api.get('/listings?' + p)); setError(null); } catch (e) { setError(e); setData([]); }
    }, 250);
    return () => clearTimeout(id);
  }, [pos, q, sort, radius, exclude]);

  const locate = () => navigator.geolocation?.getCurrentPosition((g) => {
    const p = { lat: g.coords.latitude, lng: g.coords.longitude, own: true }; setPos(p);
    try { localStorage.setItem('sofra_pos', JSON.stringify(p)); } catch { /* ignore */ }
  });
  const toggle = (a) => setExclude((c) => (c.includes(a) ? c.filter((x) => x !== a) : [...c, a]));

  return (
    <div className="stack" style={{ gap: 20 }}>
      <section className="hero">
        <h1>{t('home.title')}</h1><p>{t('home.subtitle')}</p>
        <a className="btn" href="#results">{t('home.cta')}</a>
      </section>
      <section className="card stack" aria-label={t('home.filters')}>
        <div className="grid2">
          <div className="field"><label className="lab" htmlFor="q">{t('home.search')}</label><input id="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('home.searchPh')} /></div>
          <div className="field"><label className="lab" htmlFor="sort">{t('home.sort')}</label>
            <select id="sort" value={sort} onChange={(e) => setSort(e.target.value)}>{['distance', 'price', 'time'].map((s) => <option key={s} value={s}>{t('sort.' + s)}</option>)}</select></div>
          <div className="field"><label className="lab" htmlFor="rad">{t('home.radius')}</label>
            <select id="rad" value={radius} onChange={(e) => setRadius(Number(e.target.value))}>{[2000, 5000, 10000, 25000].map((r) => <option key={r} value={r}>{r / 1000} {t('unit.km')}</option>)}</select></div>
          <div className="field"><span className="lab">{t('home.location')}</span><button className="btn alt" onClick={locate}>📍 {pos.own ? t('home.located') : t('home.useLocation')}</button></div>
        </div>
        <div><span className="lab">{t('home.avoid')}</span><Chips label={t('home.avoid')} options={ALLERGENS.map((a) => ({ value: a, label: t('allergen.' + a) }))} value={exclude} onToggle={toggle} /></div>
      </section>
      <Alert>{errorText(error, t)}</Alert>
      <section id="results" aria-live="polite">
        {data === null ? <Spinner /> : data.length === 0 ? <Empty>{t('home.empty')}</Empty> : <div className="cards">{data.map((l) => <ListingCard key={l._id} l={l} />)}</div>}
      </section>
    </div>
  );
}
