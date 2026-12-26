import { NavLink, Link, Outlet } from 'react-router-dom';
import { useI18n } from '../lib/i18n.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

export default function Layout() {
  const { t, lang, setLang } = useI18n();
  const { user, logout } = useAuth();
  const { count } = useCart();
  const isCustomer = !user || user.role === 'customer';
  return (
    <>
      <a href="#main" className="sr" style={{ position: 'absolute', insetInlineStart: -9999 }}>{t('nav.skip')}</a>
      <header className="header"><div className="container">
        <Link to="/" className="logo" aria-label="Sofra"><b>🍽️</b> {lang === 'ar' ? 'سفرة' : 'Sofra'}</Link>
        <nav className="nav" aria-label="main">
          <NavLink to="/" end>{t('nav.browse')}</NavLink>
          {user?.role === 'customer' && <NavLink to="/orders">{t('nav.orders')}</NavLink>}
          {user?.role === 'seller_staff' && <NavLink to="/seller">{t('nav.seller')}</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin">{t('nav.admin')}</NavLink>}
        </nav>
        <div className="row">
          <button className="pill" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} aria-label={t('nav.language')}>🌐 {lang === 'ar' ? 'English' : 'العربية'}</button>
          {isCustomer && <Link to="/cart" className="pill" aria-label={t('nav.cart')}>🛒 {count > 0 && <span className="badge-count">{count}</span>}</Link>}
          {user ? (<>
            <Link to="/profile" className="pill">👤 {user.name.split(' ')[0]}</Link>
            <button className="pill" onClick={logout}>{t('nav.logout')}</button>
          </>) : (<>
            <Link to="/login" className="pill">{t('nav.login')}</Link>
            <Link to="/register" className="btn sm">{t('nav.register')}</Link>
          </>)}
        </div>
      </div></header>
      <main id="main"><div className="container"><Outlet /></div></main>
      <footer className="footer"><div className="container row between"><span>© {new Date().getFullYear()} Sofra · {t('footer.tagline')}</span><span>{t('footer.safety')}</span></div></footer>
    </>
  );
}
