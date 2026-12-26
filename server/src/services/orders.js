import crypto from 'node:crypto';
import mongoose from 'mongoose';
import {
  ORDER_STATUS as O, LISTING_STATUS as L, ORDER_TRANSITIONS, canTransition, ACTIVE_ORDER_STATUSES,
  CANCEL_CUTOFF_MINUTES, NO_SHOW_PAUSE, PAYMENT_STATUS,
} from '@sofra/shared';
import { Listing, Order, OrderEvent, User } from '../models.js';
import { AppError, badRequest, conflict, forbidden, notFound } from '../errors.js';
import { notify } from './notifier.js';

const makeCode = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');

export async function inTransaction(fn) {
  const session = await mongoose.startSession();
  try { let out; await session.withTransaction(async () => { out = await fn(session); }); return out; }
  finally { await session.endSession(); }
}

/**
 * Checkout: reserve every item in ONE transaction (all or nothing).
 * Each stock check and decrement is a single atomic update, so two customers can never take the last portion.
 */
export async function checkout({ customerId, items, phone, note, paymentMethod }) {
  const customer = await User.findById(customerId).lean();
  const recent = (customer.noShowTimes || []).filter((d) => d > new Date(Date.now() - NO_SHOW_PAUSE.days * 864e5));
  if (recent.length >= NO_SHOW_PAUSE.count) throw forbidden('order.paused');

  const merged = new Map();                     // the same listing twice in a cart becomes one line
  for (const it of items) merged.set(it.listingId, (merged.get(it.listingId) || 0) + it.quantity);
  const checkoutId = crypto.randomUUID();

  const orders = await inTransaction(async (session) => {
    const created = [];
    for (const [listingId, quantity] of [...merged].sort()) {   // fixed order avoids deadlocks
      const now = new Date();
      if (await Order.exists({ listingId, customerId, status: { $in: ACTIVE_ORDER_STATUSES } }).session(session)) {
        throw Object.assign(conflict('order.duplicate'), { details: { listingId } });
      }
      const listing = await Listing.findOneAndUpdate(
        { _id: listingId, status: L.LIVE, pickupEnd: { $gt: now }, quantityAvailable: { $gte: quantity }, $expr: { $lte: [quantity, '$maxPerCustomer'] } },
        { $inc: { quantityAvailable: -quantity } }, { session, new: true });
      if (!listing) throw Object.assign(conflict('order.unavailable'), { details: { listingId } });
      if (listing.quantityAvailable === 0) await Listing.updateOne({ _id: listingId }, { status: L.SOLD_OUT }, { session });

      let code = makeCode();
      for (let i = 0; i < 8 && (await Order.exists({ listingId, pickupCode: code }).session(session)); i++) code = makeCode();
      const [order] = await Order.create([{
        checkoutId, listingId, customerId, businessId: listing.businessId, quantity,
        unitPrice: listing.priceDiscounted, totalPrice: listing.priceDiscounted * quantity,
        contactPhone: phone, note, paymentMethod, paymentStatus: PAYMENT_STATUS.UNPAID,
        pickupCode: code, pickupStart: listing.pickupStart, pickupEnd: listing.pickupEnd,
        status: O.CONFIRMED, safetyAcknowledgedAt: now,          // auto-confirm (decision D3)
      }], { session });
      await OrderEvent.create([{ orderId: order._id, from: O.PENDING, to: O.CONFIRMED, actorId: customerId, actorRole: 'customer' }], { session });
      created.push(order);
    }
    return created;
  });
  notify(customer, 'order_confirmed', { codes: orders.map((o) => o.pickupCode) });
  return orders;
}

async function releasePortions(order, session) {
  const listing = await Listing.findOneAndUpdate(
    { _id: order.listingId, status: { $in: [L.LIVE, L.SOLD_OUT] }, pickupEnd: { $gt: new Date() } },
    { $inc: { quantityAvailable: order.quantity } }, { session, new: true });
  if (listing && listing.status === L.SOLD_OUT) await Listing.updateOne({ _id: listing._id }, { status: L.LIVE }, { session });
}

/** The only way an order changes status: checks the state machine, writes the audit event, returns portions. */
export async function transitionOrder(order, to, actor, { reason, session } = {}) {
  if (!canTransition(ORDER_TRANSITIONS, order.status, to)) throw new AppError(409, 'order.bad_transition');
  const from = order.status;
  order.status = to;
  if (reason) order.cancelReason = reason;
  if (to === O.COMPLETED) order.paymentStatus = PAYMENT_STATUS.PAID;
  await order.save({ session });
  await OrderEvent.create([{ orderId: order._id, from, to, actorId: actor.id || undefined, actorRole: actor.role, reason }], { session });
  if ([O.CANCELLED, O.REJECTED].includes(to)) await releasePortions(order, session);
  return order;
}

export async function cancelOrder(user, orderId, reason) {
  const order = await inTransaction(async (session) => {
    const o = await Order.findById(orderId).session(session);
    if (!o) throw notFound('order.not_found');
    const isCustomer = String(o.customerId) === user.id;
    const isSeller = user.businessId && String(o.businessId) === user.businessId;
    if (!isCustomer && !isSeller && user.role !== 'admin') throw forbidden();
    if (isCustomer && !isSeller) {
      const cutoff = new Date(o.pickupStart.getTime() - CANCEL_CUTOFF_MINUTES * 60000);
      if (new Date() > cutoff) throw conflict('order.late_cancel');
      return transitionOrder(o, O.CANCELLED, user, { reason, session });
    }
    if (!reason) throw badRequest('order.reason_required');
    return transitionOrder(o, O.REJECTED, user, { reason, session });           // seller or admin cancel = Rejected
  });
  const customer = await User.findById(order.customerId).lean();
  notify(customer, order.status === O.REJECTED ? 'order_rejected' : 'order_cancelled', { reason });
  return order;
}

export async function completeOrder(user, orderId, pickupCode) {
  return inTransaction(async (session) => {
    const o = await Order.findById(orderId).session(session);
    if (!o) throw notFound('order.not_found');
    if (!user.businessId || String(o.businessId) !== user.businessId) throw forbidden();   // owning seller only
    if (o.pickupCode !== pickupCode) throw badRequest('order.wrong_code');
    return transitionOrder(o, O.COMPLETED, user, { session });
  });
}

/** Withdraw a listing and cancel every active order on it. Owner or admin. */
export async function cancelListing(user, listingId, reason = 'listing_cancelled') {
  const listing = await Listing.findById(listingId);
  if (!listing) throw notFound('listing.not_found');
  const owns = user.businessId && String(listing.businessId) === user.businessId;
  if (!owns && user.role !== 'admin') throw forbidden();
  if (![L.LIVE, L.SOLD_OUT, L.DRAFT].includes(listing.status)) throw conflict('listing.bad_transition');
  const affected = await inTransaction(async (session) => {
    const l = await Listing.findById(listingId).session(session);
    l.status = L.CANCELLED; l.cancelReason = reason; await l.save({ session });
    const active = await Order.find({ listingId, status: { $in: ACTIVE_ORDER_STATUSES } }).session(session);
    for (const o of active) await transitionOrder(o, O.REJECTED, user, { reason, session });
    return active;
  });
  for (const o of affected) notify(await User.findById(o.customerId).lean(), 'order_rejected', { reason });
  return Listing.findById(listingId);
}
