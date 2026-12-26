import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { money, num } from '../../lib/format.js';
import { Spinner, StatusBadge } from '../../components/UI.jsx';

export default function AdminHome() {
  const { t, lang } = useI18n(); const [s, setS] = useState(null);
  useEffect(() => { api.get('/admin/stats').then(setS); }, []);
  if (!s) return <Spinner />;
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const cards = [['users', num(sum(s.users), lang)], ['sellersPending', num(s.businesses.applied || 0, lang), '/admin/businesses'], ['liveListings', num(s.listings.live || 0, lang)], ['orders', num(sum(s.orders), lang)],
    ['revenue', money(s.revenue, lang)], ['portionsRescued', num(s.portionsRescued, lang)], ['openReports', num(s.openReports, lang), '/admin/reports']];
  const max = Math.max(1, ...s.ordersPerDay.map((d) => d.n));
  const Breakdown = ({ title, data }) => <div className="card stack"><h3>{title}</h3>{Object.entries(data).length === 0 ? <span className="muted">—</span> : Object.entries(data).map(([k, n]) => <div className="kv" key={k}><span><StatusBadge status={k} /></span><b>{num(n, lang)}</b></div>)}</div>;
  return (
    <div className="stack" style={{ gap: 18 }}>
      <h1>{t('admin.dashboard')}</h1>
      <div className="stats">{cards.map(([k, v, to]) => { const c = <div className="card stat" key={k}><b>{v}</b><span>{t('astat.' + k)}</span></div>; return to ? <Link to={to} key={k}>{c}</Link> : c; })}</div>
      <div className="card"><h3>{t('admin.ordersPerDay')}</h3>
        {s.ordersPerDay.length === 0 ? <p className="muted">—</p> : <div className="bars" role="img" aria-label={t('admin.ordersPerDay')}>{s.ordersPerDay.map((d) => <div key={d._id}><span>{num(d.n, lang)}</span><i style={{ height: `${(d.n / max) * 100}%` }} /><span>{d._id.slice(5)}</span></div>)}</div>}</div>
      <div className="grid2"><Breakdown title={t('admin.orders')} data={s.orders} /><Breakdown title={t('admin.listings')} data={s.listings} /><Breakdown title={t('admin.businesses')} data={s.businesses} /></div>
    </div>
  );
}
