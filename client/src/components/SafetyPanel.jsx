import { useI18n } from '../lib/i18n.jsx';
import { time, pick } from '../lib/format.js';

/** Gate 2 of the food safety rule: always shown above the reserve button. */
export default function SafetyPanel({ listing }) {
  const { t, lang } = useI18n();
  const fs = listing.foodSafety, biz = listing.business || {};
  const Row = ({ k, children }) => <div className="kv"><span>{t(k)}</span><span>{children}</span></div>;
  return (
    <section className="stack" aria-label={t('safety.title')}>
      <div className="banner">⏰ {t('safety.eatBy')} {time(fs.useBy, lang)}</div>
      <h3>{t('safety.title')}</h3>
      <div>
        <Row k="safety.allergens">{fs.noCommonAllergens ? t('safety.none') : fs.allergens.map((a) => <span className="tag" key={a}>{t('allergen.' + a)}</span>)}</Row>
        <Row k="safety.ingredients">{fs.ingredients}</Row>
        <Row k="safety.type">{t('foodType.' + fs.foodType)}</Row>
        <Row k="safety.prepared">{time(fs.preparedAt, lang)}</Row>
        <Row k="safety.storage">{t('storage.' + fs.storage)} · {t('pack.' + fs.packaging)}</Row>
        {fs.reheating && <Row k="safety.reheating">{fs.reheating}</Row>}
        {fs.dietTags?.length > 0 && <Row k="safety.diet">{fs.dietTags.map((d) => t('diet.' + d)).join('، ')}</Row>}
        <Row k="safety.seller">{biz.status === 'verified' ? '✓ ' + t('safety.verified') + ' · ' : ''}{pick(biz, 'name', lang)}</Row>
        <Row k="safety.license">{biz.licenseNumber}</Row>
      </div>
      <p className="muted small">{t('safety.asis')}</p>
    </section>
  );
}
