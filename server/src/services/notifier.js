// Sends email when SMTP_URL is set, otherwise prints to the console. Swap in an SMS provider here later.
let transport;
async function getTransport() {
  if (transport !== undefined) return transport;
  if (!process.env.SMTP_URL) return (transport = null);
  const nodemailer = (await import('nodemailer')).default;
  return (transport = nodemailer.createTransport(process.env.SMTP_URL));
}
export const sent = []; // kept in memory so tests can check what was sent

const T = {
  order_confirmed: (d) => ({ en: [`Your Sofra order is confirmed`, `Pickup code ${d.codes.join(', ')}. Pay at pickup.`], ar: [`تم تأكيد طلبك في سفرة`, `رمز الاستلام ${d.codes.join('، ')}. الدفع عند الاستلام.`] }),
  order_rejected: (d) => ({ en: [`Your Sofra order was cancelled by the seller`, d.reason || ''], ar: [`ألغى البائع طلبك في سفرة`, d.reason || ''] }),
  order_cancelled: (d) => ({ en: [`Your Sofra order was cancelled`, d.reason || ''], ar: [`تم إلغاء طلبك في سفرة`, d.reason || ''] }),
  pickup_reminder: (d) => ({ en: [`Pickup reminder`, `Your pickup starts soon. Code ${d.code}.`], ar: [`تذكير بالاستلام`, `يبدأ موعد الاستلام قريبًا. الرمز ${d.code}.`] }),
  business_status: (d) => ({ en: [`Your business status: ${d.status}`, d.reason || ''], ar: [`حالة نشاطك: ${d.status}`, d.reason || ''] }),
};

export async function notify(user, template, data = {}) {
  try {
    const lang = user.language === 'en' ? 'en' : 'ar';
    const [subject, text] = T[template](data)[lang];
    sent.push({ to: user.email, template, subject, text });
    if (sent.length > 200) sent.shift();
    const tr = await getTransport();
    if (tr) await tr.sendMail({ from: process.env.MAIL_FROM || 'Sofra <no-reply@sofra.local>', to: user.email, subject, text });
    else if (process.env.NODE_ENV !== 'test') console.log(`[mail] to=${user.email} | ${subject} | ${text}`);
  } catch (e) { console.error('notify failed', e.message); }
}
