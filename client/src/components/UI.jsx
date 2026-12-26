import { useState } from 'react';
import { useI18n } from '../lib/i18n.jsx';

export const Spinner = () => <div className="spin" role="status" aria-label="loading" />;
export const Empty = ({ icon = '🍽️', children }) => <div className="empty"><div style={{ fontSize: '2.5rem' }}>{icon}</div><p>{children}</p></div>;
export const Alert = ({ kind = 'bad', children }) => (children ? <div className={`banner ${kind}`} role={kind === 'bad' ? 'alert' : 'status'}>{children}</div> : null);

const KIND = { confirmed: 'ok', completed: 'ok', live: 'ok', verified: 'ok', paid: 'ok', resolved: 'ok', rejected: 'bad', cancelled: 'bad', no_show: 'bad', expired: 'bad', suspended: 'bad', sold_out: '', applied: 'info', open: '', unpaid: '' };
export function StatusBadge({ status }) {
  const { t } = useI18n();
  return <span className={`st ${KIND[status] ?? ''}`}>{t('status.' + status, {}, status)}</span>;
}
export const Field = ({ label, error, hint, children }) => (
  <div className="field"><label className="lab">{label}</label>{children}{hint && <span className="muted small">{hint}</span>}{error && <span className="err" role="alert">{error}</span>}</div>
);
export const Stepper = ({ value, min = 1, max = 99, onChange, label }) => (
  <div className="step" role="group" aria-label={label}>
    <button type="button" aria-label="−" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min}>−</button>
    <b aria-live="polite">{value}</b>
    <button type="button" aria-label="+" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max}>+</button>
  </div>
);
export function Photo({ src, alt = '', fallback = '🍽️' }) {
  const [bad, setBad] = useState(false);
  return bad || !src ? <span aria-hidden>{fallback}</span> : <img src={src} alt={alt} loading="lazy" onError={() => setBad(true)} />;
}
export function Chips({ options, value, onToggle, label }) {
  return <div className="chips" role="group" aria-label={label}>{options.map((o) => (
    <button type="button" key={o.value} className={`chip${value.includes(o.value) ? ' on' : ''}`} aria-pressed={value.includes(o.value)} onClick={() => onToggle(o.value)}>{o.label}</button>))}</div>;
}
export function Table({ head, rows, empty }) {
  return rows.length === 0 ? <Empty icon="📭">{empty}</Empty> : (
    <div className="tablewrap"><table><thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{rows.map((cells, i) => <tr key={i}>{cells.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>);
}
