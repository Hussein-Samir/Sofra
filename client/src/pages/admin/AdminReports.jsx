import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { dateTime, pick } from '../../lib/format.js';
import { Spinner, Alert, StatusBadge, Table } from '../../components/UI.jsx';

export default function AdminReports() {
  const { t, lang } = useI18n();
  const [rows, setRows] = useState(null), [error, setError] = useState(null);
  const load = useCallback(() => api.get('/admin/reports').then(setRows).catch(setError), []);
  useEffect(() => { load(); }, [load]);
  const resolve = async (id) => { try { await api.patch(`/admin/reports/${id}`, {}); load(); } catch (e) { setError(e); } };
  if (!rows) return <Spinner />;
  return (
    <div className="stack"><h1>{t('admin.reports')}</h1><Alert>{errorText(error, t)}</Alert>
      <Table empty={t('admin.noReports')} head={[t('f.title'), t('admin.reason'), t('admin.reporter'), t('f.status'), t('f.date'), '']}
        rows={rows.map((r) => [r.listingId ? <Link to={`/listing/${r.listingId._id}`}><b>{pick(r.listingId, 'title', lang)}</b></Link> : '—', r.reason, r.reporterId?.name, <StatusBadge status={r.status} />, dateTime(r.createdAt, lang),
          r.status === 'open' && <button className="btn sm" onClick={() => resolve(r._id)}>{t('admin.resolve')}</button>])} />
    </div>
  );
}
