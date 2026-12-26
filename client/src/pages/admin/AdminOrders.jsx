import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { money, dateTime, pick } from '../../lib/format.js';
import { Spinner, StatusBadge, Table } from '../../components/UI.jsx';

export default function AdminOrders() {
  const { t, lang } = useI18n();
  const [rows, setRows] = useState(null), [status, setStatus] = useState('');
  useEffect(() => { setRows(null); api.get('/admin/orders' + (status ? `?status=${status}` : '')).then(setRows); }, [status]);
  return (
    <div className="stack"><h1>{t('admin.orders')}</h1>
      <div className="tabs">{['', 'confirmed', 'completed', 'rejected', 'cancelled', 'no_show'].map((k) => <button key={k} className={`chip${status === k ? ' on' : ''}`} onClick={() => setStatus(k)}>{k ? t('status.' + k) : t('common.all')}</button>)}</div>
      {!rows ? <Spinner /> : <Table empty={t('common.none')} head={['#', t('f.title'), t('field.name'), t('admin.seller'), t('f.total'), t('f.status'), t('f.date')]}
        rows={rows.map((o) => [<span dir="ltr">{o._id.slice(-6)}</span>, `${o.quantity} × ${pick(o.listingId, 'title', lang)}`, o.customerId?.name, pick(o.businessId, 'name', lang), money(o.totalPrice, lang), <StatusBadge status={o.status} />, dateTime(o.createdAt, lang)])} />}
    </div>
  );
}
