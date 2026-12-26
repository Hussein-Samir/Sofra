import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { money, time, num, pick } from '../../lib/format.js';
import { Spinner, Alert, StatusBadge, Table } from '../../components/UI.jsx';

export default function SellerListings() {
  const { t, lang } = useI18n(); const [rows, setRows] = useState(null), [error, setError] = useState(null);
  const load = useCallback(() => api.get('/seller/listings').then(setRows).catch(setError), []);
  useEffect(() => { load(); }, [load]);
  const cancel = async (id) => { if (!window.confirm(t('seller.confirmWithdraw'))) return; try { await api.post(`/listings/${id}/cancel`, { reason: 'seller_withdrew' }); load(); } catch (e) { setError(e); } };
  if (!rows) return <Spinner />;
  return (
    <div className="stack"><div className="row between"><h1>{t('seller.listings')}</h1><Link className="btn" to="/seller/new">+ {t('seller.new')}</Link></div>
      <Alert>{errorText(error, t)}</Alert>
      <Table empty={t('seller.noListings')} head={[t('f.title'), t('f.price'), t('listing.left'), t('listing.pickup'), t('f.status'), '']}
        rows={rows.map((l) => [<Link to={`/listing/${l._id}`}><b>{pick(l, 'title', lang)}</b></Link>, money(l.priceDiscounted, lang), `${num(l.quantityAvailable, lang)}/${num(l.quantityTotal, lang)}`,
          `${time(l.pickupStart, lang)}–${time(l.pickupEnd, lang)}`, <StatusBadge status={l.status} />,
          ['live', 'sold_out'].includes(l.status) && <button className="btn danger sm" onClick={() => cancel(l._id)}>{t('seller.withdraw')}</button>])} />
    </div>
  );
}
