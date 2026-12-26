import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createListingSchema, ALLERGENS, DIET_TAGS, FOOD_TYPES, STORAGE, PACKAGING, SAFETY_LIMITS, MIN_DISCOUNT } from '@sofra/shared';
import { api, errorText, fieldErrors } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { toLocalInput } from '../../lib/format.js';
import { Alert, Field, Chips, Photo } from '../../components/UI.jsx';

const plus = (h) => toLocalInput(new Date(Date.now() + h * 3600 * 1000));
const initial = () => ({ title: '', titleAr: '', description: '', descriptionAr: '', photoUrl: '', priceOriginal: '', priceDiscounted: '', quantityTotal: 10, maxPerCustomer: 3,
  pickupStart: plus(1), pickupEnd: plus(3), ingredients: '', allergens: [], noCommonAllergens: false, dietTags: [], foodType: 'cooked_hot', preparedAt: plus(-0.5), useBy: plus(3.5), storage: 'hot_held', reheating: '', packaging: 'covered_tray', declaration: false });

export default function ListingForm() {
  const { t } = useI18n(); const nav = useNavigate(); const fileRef = useRef();
  const [f, setF] = useState(initial), [errs, setErrs] = useState({}), [error, setError] = useState(null), [busy, setBusy] = useState(false), [up, setUp] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const toggle = (k, v) => setF((c) => { const a = c[k].includes(v) ? c[k].filter((x) => x !== v) : [...c[k], v]; return { ...c, [k]: a, ...(k === 'allergens' && a.length ? { noCommonAllergens: false } : {}) }; });
  const limit = SAFETY_LIMITS[f.foodType];

  const payload = () => ({
    title: f.title, titleAr: f.titleAr || undefined, description: f.description, descriptionAr: f.descriptionAr || undefined, photoUrl: f.photoUrl,
    priceOriginal: Math.round(Number(f.priceOriginal) * 100), priceDiscounted: Math.round(Number(f.priceDiscounted) * 100),
    quantityTotal: Number(f.quantityTotal), maxPerCustomer: Number(f.maxPerCustomer),
    pickupStart: new Date(f.pickupStart).toISOString(), pickupEnd: new Date(f.pickupEnd).toISOString(),
    foodSafety: { ingredients: f.ingredients, allergens: f.allergens, noCommonAllergens: f.noCommonAllergens, dietTags: f.dietTags, foodType: f.foodType,
      preparedAt: new Date(f.preparedAt).toISOString(), useBy: new Date(f.useBy).toISOString(), storage: f.storage, reheating: f.reheating || undefined, packaging: f.packaging, sellerDeclaration: f.declaration },
  });
  const upload = async (file) => { if (!file) return; setUp(true); try { setF({ ...f, photoUrl: (await api.upload(file)).url }); } catch (e) { setError(e); } finally { setUp(false); } };

  const submit = async (e) => {
    e.preventDefault(); setError(null);
    const body = payload();
    const local = createListingSchema.safeParse(body);            // same rules as the server, instant feedback
    if (!local.success) { setErrs(Object.fromEntries(local.error.issues.map((i) => [i.path.join('.'), t(i.message, {}, i.message)]))); return; }
    setErrs({}); setBusy(true);
    try { await api.post('/listings', body); nav('/seller/listings'); }
    catch (er) { setError(er); setErrs(fieldErrors(er, t)); } finally { setBusy(false); }
  };

  return (
    <form className="stack" style={{ gap: 18 }} onSubmit={submit} noValidate>
      <h1>{t('seller.new')}</h1>
      <Alert>{error && !Object.keys(errs).length && errorText(error, t)}</Alert>
      {Object.keys(errs).length > 0 && <Alert>{t('form.fixErrors')}</Alert>}
      <div className="card stack"><h2>{t('form.basics')}</h2>
        <div className="grid2">
          <Field label={t('f.titleEn')} error={errs.title}><input value={f.title} onChange={set('title')} maxLength={80} /></Field>
          <Field label={t('f.titleAr')}><input value={f.titleAr} onChange={set('titleAr')} maxLength={80} dir="rtl" /></Field>
          <Field label={t('f.descEn')}><textarea value={f.description} onChange={set('description')} maxLength={500} /></Field>
          <Field label={t('f.descAr')}><textarea value={f.descriptionAr} onChange={set('descriptionAr')} maxLength={500} dir="rtl" /></Field>
        </div>
        <Field label={t('f.photo')} error={errs.photoUrl} hint={t('f.photoHint')}>
          <div className="row"><input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => upload(e.target.files[0])} />{up && <span className="muted">…</span>}
            {f.photoUrl && <div style={{ width: 72, height: 54, borderRadius: 8, overflow: 'hidden', background: 'var(--warn)', display: 'grid', placeItems: 'center' }}><Photo src={f.photoUrl} /></div>}</div>
        </Field>
      </div>
      <div className="card stack"><h2>{t('form.pricing')}</h2>
        <div className="grid2">
          <Field label={t('f.priceOriginal')} error={errs.priceOriginal}><input type="number" min="1" step="0.5" value={f.priceOriginal} onChange={set('priceOriginal')} dir="ltr" /></Field>
          <Field label={t('f.priceDiscounted')} error={errs.priceDiscounted} hint={t('f.discountHint', { n: MIN_DISCOUNT * 100 })}><input type="number" min="1" step="0.5" value={f.priceDiscounted} onChange={set('priceDiscounted')} dir="ltr" /></Field>
          <Field label={t('f.quantity')} error={errs.quantityTotal}><input type="number" min="1" max="500" value={f.quantityTotal} onChange={set('quantityTotal')} dir="ltr" /></Field>
          <Field label={t('f.maxPer')}><input type="number" min="1" max="10" value={f.maxPerCustomer} onChange={set('maxPerCustomer')} dir="ltr" /></Field>
          <Field label={t('f.pickupStart')} error={errs.pickupStart}><input type="datetime-local" value={f.pickupStart} onChange={set('pickupStart')} dir="ltr" /></Field>
          <Field label={t('f.pickupEnd')} error={errs.pickupEnd}><input type="datetime-local" value={f.pickupEnd} onChange={set('pickupEnd')} dir="ltr" /></Field>
        </div>
      </div>
      <div className="card stack"><h2>{t('safety.title')}</h2><p className="muted small">{t('form.safetyIntro')}</p>
        <div className="grid2">
          <Field label={t('safety.type')}><select value={f.foodType} onChange={set('foodType')}>{FOOD_TYPES.map((x) => <option key={x} value={x}>{t('foodType.' + x)}</option>)}</select></Field>
          <Field label={t('safety.storage')}><select value={f.storage} onChange={set('storage')}>{STORAGE.map((x) => <option key={x} value={x}>{t('storage.' + x)}</option>)}</select></Field>
          <Field label={t('f.packaging')}><select value={f.packaging} onChange={set('packaging')}>{PACKAGING.map((x) => <option key={x} value={x}>{t('pack.' + x)}</option>)}</select></Field>
          <Field label={t('safety.ingredients')} error={errs['foodSafety.ingredients']}><input value={f.ingredients} onChange={set('ingredients')} /></Field>
          <Field label={t('safety.prepared')} error={errs['foodSafety.preparedAt']} hint={t('f.prepHint', { n: limit.maxListAfterPrepHours })}><input type="datetime-local" value={f.preparedAt} onChange={set('preparedAt')} dir="ltr" /></Field>
          <Field label={t('safety.eatBy')} error={errs['foodSafety.useBy']} hint={t('f.useByHint', { n: limit.maxUseByHours })}><input type="datetime-local" value={f.useBy} onChange={set('useBy')} dir="ltr" /></Field>
        </div>
        <Field label={t('safety.reheating')} error={errs['foodSafety.reheating']} hint={limit.needsReheatingNote ? t('f.reheatRequired') : ''}><input value={f.reheating} onChange={set('reheating')} /></Field>
        <Field label={t('safety.allergens')} error={errs['foodSafety.allergens'] || errs['foodSafety.noCommonAllergens']}>
          <Chips label={t('safety.allergens')} options={ALLERGENS.map((a) => ({ value: a, label: t('allergen.' + a) }))} value={f.allergens} onToggle={(v) => toggle('allergens', v)} />
          <label className="check" style={{ marginTop: 8 }}><input type="checkbox" checked={f.noCommonAllergens} onChange={(e) => setF({ ...f, noCommonAllergens: e.target.checked, allergens: e.target.checked ? [] : f.allergens })} /> {t('safety.noneConfirm')}</label>
        </Field>
        <Field label={t('safety.diet')}><Chips label={t('safety.diet')} options={DIET_TAGS.map((d) => ({ value: d, label: t('diet.' + d) }))} value={f.dietTags} onToggle={(v) => toggle('dietTags', v)} /></Field>
        <Field error={errs['foodSafety.sellerDeclaration']}><label className="check"><input type="checkbox" checked={f.declaration} onChange={(e) => setF({ ...f, declaration: e.target.checked })} /> {t('safety.declaration')}</label></Field>
      </div>
      <button className="btn primary" disabled={busy}>{busy ? '…' : t('seller.publish')}</button>
    </form>
  );
}
