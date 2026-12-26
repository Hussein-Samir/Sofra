import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { Spinner, Alert } from '../../components/UI.jsx';

export default function SellerShell() {
  const { t } = useI18n(); const loc = useLocation();
  const [biz, setBiz] = useState(undefined);
  const load = () => api.get('/businesses/mine').then(setBiz).catch(() => setBiz(null));
  useEffect(() => { load(); }, []);
  if (biz === undefined) return <Spinner />;
  const ok = biz?.status === 'verified';
  const onBiz = loc.pathname.endsWith('/business');
  return (
    <div className="shell">
      <nav className="side" aria-label="seller">
        {[['/seller', 'seller.dashboard', true], ['/seller/listings', 'seller.listings'], ['/seller/new', 'seller.new'], ['/seller/orders', 'seller.orders'], ['/seller/business', 'seller.business']].map(([to, k, end]) =>
          <NavLink key={to} to={to} end={end}>{t(k)}</NavLink>)}
      </nav>
      <div className="stack" style={{ gap: 18 }}>
        {!biz && !onBiz && <Alert kind="info">{t('seller.needBusiness')} <Link to="/seller/business"><b>{t('seller.business')}</b></Link></Alert>}
        {biz && !ok && <Alert kind={biz.status === 'applied' ? 'info' : 'bad'}>{t('bizstatus.' + biz.status)} {biz.statusReason && `— ${biz.statusReason}`}</Alert>}
        {(ok || onBiz) && <Outlet context={{ biz, reload: load }} />}
      </div>
    </div>
  );
}
