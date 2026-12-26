import { useCallback, useEffect, useState } from 'react';
import { api, errorText } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { dateTime, pick } from '../../lib/format.js';
import { Spinner, Alert, StatusBadge, Table } from '../../components/UI.jsx';

export default function AdminBusinesses() {
  const { t, lang } = useI18n();
  const [rows, setRows] = useState(null), [filter, setFilter] = useState(''), [error, setError] = useState(null), [asking, setAsking] = useState(null), [reason, setReason] = useState('');
  const load = useCallback(() => api.get('/admin/businesses' + (filter ? `?status=${filter}` : '')).then(setRows).catch(setError), [filter]);
  useEffect(() => { setRows(null); load(); }, [load]);
  const set = async (id, status, why) => { try { await api.patch(`/admin/businesses/${id}/status`, { status, reason: why || undefined }); setAsking(null); setReason(''); setError(null); load(); } catch (e) { setError(e); } };
  const actions = (b) => {
    if (asking?.id === b._id) return <div className="row"><input placeholder={t('admin.reason')} value={reason} onChange={(e) => setReason(e.target.value)} style={{ minWidth: 150 }} /><button className="btn danger sm" onClick={() => set(b._id, asking.status, reason)}>{t('common.confirm')}</button><button className="btn alt sm" onClick={() => setAsking(null)}>{t('common.cancel')}</button></div>;
    return <div className="row">
      {['applied', 'suspended'].includes(b.status) && <button className="btn sm" onClick={() => set(b._id, 'verified')}>{t('admin.verify')}</button>}
      {b.status === 'applied' && <button className="btn danger sm" onClick={() => setAsking({ id: b._id, status: 'rejected' })}>{t('admin.reject')}</button>}
      {b.status === 'verified' && <button className="btn danger sm" onClick={() => setAsking({ id: b._id, status: 'suspended' })}>{t('admin.suspend')}</button>}</div>;
  };
  return (
    <div className="stack"><h1>{t('admin.businesses')}</h1>
      <div className="tabs">{['', 'applied', 'verified', 'rejected', 'suspended'].map((k) => <button key={k} className={`chip${filter === k ? ' on' : ''}`} onClick={() => setFilter(k)}>{k ? t('status.' + k) : t('common.all')}</button>)}</div>
      <Alert>{errorText(error, t)}</Alert>
      {!rows ? <Spinner /> : <Table empty={t('common.none')} head={[t('biz.name'), t('biz.type'), t('biz.license'), t('biz.registration'), t('f.status'), t('f.date'), '']}
        rows={rows.map((b) => [<b>{pick(b, 'name', lang)}</b>, t('bizType.' + b.type), b.licenseNumber, b.registrationNumber, <><StatusBadge status={b.status} />{b.statusReason && <div className="muted small">{b.statusReason}</div>}</>, dateTime(b.createdAt, lang), actions(b)])} />}
    </div>
  );
}
