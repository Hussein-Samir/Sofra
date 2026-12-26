import { useCallback, useEffect, useState } from 'react';
import { api, errorText } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { dateTime } from '../../lib/format.js';
import { Spinner, Alert, Table } from '../../components/UI.jsx';

export default function AdminUsers() {
  const { t, lang } = useI18n(); const { user: me } = useAuth();
  const [rows, setRows] = useState(null), [role, setRole] = useState(''), [error, setError] = useState(null);
  const load = useCallback(() => api.get('/admin/users' + (role ? `?role=${role}` : '')).then(setRows).catch(setError), [role]);
  useEffect(() => { setRows(null); load(); }, [load]);
  const toggle = async (u) => { try { await api.patch(`/admin/users/${u._id}`, { isActive: !u.isActive }); setError(null); load(); } catch (e) { setError(e); } };
  return (
    <div className="stack"><h1>{t('admin.users')}</h1>
      <div className="tabs">{['', 'customer', 'seller_staff', 'admin'].map((k) => <button key={k} className={`chip${role === k ? ' on' : ''}`} onClick={() => setRole(k)}>{k ? t('role.' + k) : t('common.all')}</button>)}</div>
      <Alert>{errorText(error, t)}</Alert>
      {!rows ? <Spinner /> : <Table empty={t('common.none')} head={[t('field.name'), t('field.email'), t('f.role'), t('f.status'), t('f.date'), '']}
        rows={rows.map((u) => [<b>{u.name}</b>, <span dir="ltr">{u.email}</span>, t('role.' + u.role), <span className={`st ${u.isActive ? 'ok' : 'bad'}`}>{u.isActive ? t('admin.active') : t('admin.disabled')}</span>, dateTime(u.createdAt, lang),
          u._id !== me.id && <button className={`btn sm ${u.isActive ? 'danger' : ''}`} onClick={() => toggle(u)}>{u.isActive ? t('admin.disable') : t('admin.enable')}</button>])} />}
    </div>
  );
}
