const loc = (lang) => (lang === 'ar' ? 'ar-EG' : 'en-GB');
export const money = (piasters, lang) => new Intl.NumberFormat(loc(lang), { style: 'currency', currency: 'EGP', maximumFractionDigits: piasters % 100 ? 2 : 0 }).format((piasters || 0) / 100);
export const num = (n, lang) => new Intl.NumberFormat(loc(lang)).format(n ?? 0);
export const time = (d, lang) => new Date(d).toLocaleTimeString(loc(lang), { hour: 'numeric', minute: '2-digit' });
export const dateTime = (d, lang) => new Date(d).toLocaleString(loc(lang), { dateStyle: 'medium', timeStyle: 'short' });
export const distance = (m, lang) => (m == null ? '' : m < 1000 ? `${num(Math.round(m / 10) * 10, lang)} ${lang === 'ar' ? 'م' : 'm'}` : `${new Intl.NumberFormat(loc(lang), { maximumFractionDigits: 1 }).format(m / 1000)} ${lang === 'ar' ? 'كم' : 'km'}`);
export const toLocalInput = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };
export const pick = (obj, field, lang) => (lang === 'ar' && obj?.[field + 'Ar']) || obj?.[field] || '';
