import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { money, num, dateTime, pick } from '../../lib/format.js';
import { Spinner, Alert, StatusBadge, Table } from '../../components/UI.jsx';

export default function AdminListings() {
  const { t, lang } = useI18n();
  const [rows, setRows] = useState(null), [status, setStatus] = useState(''), [error, setError] = useState(null);
  const load = useCallback(() => api.get('/admin/listings' + (status ? `?status=${status}` : '')).then(setRows).catch(setError), [status]);
  useEffect(() => { setRows(null); load(); }, [load]);
  const takedown = async (id) => { if (!window.confirm(t('admin.confirmTakedown'))) return; try { await api.post(`/listings/${id}/cancel`, { reason: 'removed_by_admin' }); load(); } catch (e) { setError(e); } };
  return (
    <div className="stack"><h1>{t('admin.listings')}</h1>
      <div className="tabs">{['', 'live', 'sold_out', 'expired', 'cancelled'].map((k) => <button key={k} className={`chip${status === k ? ' on' : ''}`} onClick={() => setStatus(k)}>{k ? t('status.' + k) : t('common.all')}</button>)}</div>
      <Alert>{errorText(error, t)}</Alert>
      {!rows ? <Spinner /> : <Table empty={t('common.none')} head={[t('f.title'), t('admin.seller'), t('f.price'), t('listing.left'), t('f.status'), t('f.date'), '']}
        rows={rows.map((l) => [<Link to={`/listing/${l._id}`}><b>{pick(l, 'title', lang)}</b></Link>, pick(l.businessId, 'name', lang), money(l.priceDiscounted, lang), `${num(l.quantityAvailable, lang)}/${num(l.quantityTotal, lang)}`, <StatusBadge status={l.status} />, dateTime(l.createdAt, lang),
          ['live', 'sold_out'].includes(l.status) && <button className="btn danger sm" onClick={() => takedown(l._id)}>{t('admin.takedown')}</button>])} />}
    </div>
  );
}
