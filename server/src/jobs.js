import cron from 'node-cron';
import { LISTING_STATUS as L, ORDER_STATUS as O } from '@sofra/shared';
import { Listing, Order, User } from './models.js';
import { transitionOrder, inTransaction } from './services/orders.js';
import { notify } from './services/notifier.js';

/** Expire listings and mark uncollected orders as no-show. Exported so tests can call it directly. */
export async function expireListingsAndNoShows(now = new Date()) {
  await Listing.updateMany({ status: { $in: [L.LIVE, L.SOLD_OUT] }, pickupEnd: { $lt: now } }, { status: L.EXPIRED });
  const late = await Order.find({ status: O.CONFIRMED, pickupEnd: { $lt: now } });
  for (const order of late) {
    await inTransaction((session) => transitionOrder(order, O.NO_SHOW, { role: 'system' }, { session }));
    await User.updateOne({ _id: order.customerId }, { $push: { noShowTimes: now } });
  }
  return late.length;
}

export async function sendPickupReminders(now = new Date()) {
  const soon = new Date(now.getTime() + 30 * 60000);
  const due = await Order.find({ status: O.CONFIRMED, reminderSentAt: null, pickupStart: { $lte: soon }, pickupEnd: { $gt: now } });
  for (const o of due) {
    notify(await User.findById(o.customerId).lean(), 'pickup_reminder', { code: o.pickupCode });
    o.reminderSentAt = now; await o.save();
  }
  return due.length;
}

export function startJobs() {
  cron.schedule('* * * * *', () => expireListingsAndNoShows().catch((e) => console.error('expire job failed', e)));
  cron.schedule('*/5 * * * *', () => sendPickupReminders().catch((e) => console.error('reminder job failed', e)));
}
