import { Link } from 'react-router-dom';
import { useI18n } from '../lib/i18n.jsx';
import { Empty } from '../components/UI.jsx';
export default function NotFound() { const { t } = useI18n(); return <Empty icon="🧭">{t('notfound')} <Link to="/" className="btn sm">{t('nav.browse')}</Link></Empty>; }
