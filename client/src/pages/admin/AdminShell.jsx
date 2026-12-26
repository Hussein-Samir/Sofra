import { NavLink, Outlet } from 'react-router-dom';
import { useI18n } from '../../lib/i18n.jsx';

export default function AdminShell() {
  const { t } = useI18n();
  return (
    <div className="shell">
      <nav className="side" aria-label="admin">
        {[['/admin', 'admin.dashboard', true], ['/admin/businesses', 'admin.businesses'], ['/admin/users', 'admin.users'], ['/admin/listings', 'admin.listings'], ['/admin/orders', 'admin.orders'], ['/admin/reports', 'admin.reports']].map(([to, k, end]) =>
          <NavLink key={to} to={to} end={end}>{t(k)}</NavLink>)}
      </nav>
      <div className="stack" style={{ gap: 18, minWidth: 0 }}><Outlet /></div>
    </div>
  );
}
