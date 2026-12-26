// Single source of truth for roles, statuses and the allowed moves between them.
export const ROLES = { CUSTOMER: 'customer', SELLER: 'seller_staff', ADMIN: 'admin' };
export const BUSINESS_STATUS = { APPLIED: 'applied', VERIFIED: 'verified', REJECTED: 'rejected', SUSPENDED: 'suspended' };
export const LISTING_STATUS = { DRAFT: 'draft', LIVE: 'live', SOLD_OUT: 'sold_out', EXPIRED: 'expired', CANCELLED: 'cancelled' };
export const ORDER_STATUS = {
  PENDING: 'pending', CONFIRMED: 'confirmed', COMPLETED: 'completed', REJECTED: 'rejected',
  CANCELLED: 'cancelled', NO_SHOW: 'no_show', EXPIRED: 'expired',
};
export const PAYMENT_METHODS = { CASH: 'cash_on_pickup' };
export const PAYMENT_STATUS = { UNPAID: 'unpaid', PAID: 'paid' };

const O = ORDER_STATUS, L = LISTING_STATUS, B = BUSINESS_STATUS;

export const ORDER_TRANSITIONS = {
  [O.PENDING]: [O.CONFIRMED, O.EXPIRED, O.CANCELLED],
  [O.CONFIRMED]: [O.COMPLETED, O.REJECTED, O.CANCELLED, O.NO_SHOW],
  [O.COMPLETED]: [], [O.REJECTED]: [], [O.CANCELLED]: [], [O.NO_SHOW]: [], [O.EXPIRED]: [],
};
export const LISTING_TRANSITIONS = {
  [L.DRAFT]: [L.LIVE, L.CANCELLED],
  [L.LIVE]: [L.SOLD_OUT, L.EXPIRED, L.CANCELLED],
  [L.SOLD_OUT]: [L.LIVE, L.EXPIRED, L.CANCELLED],
  [L.EXPIRED]: [], [L.CANCELLED]: [],
};
export const BUSINESS_TRANSITIONS = {
  [B.APPLIED]: [B.VERIFIED, B.REJECTED],
  [B.VERIFIED]: [B.SUSPENDED],
  [B.REJECTED]: [B.APPLIED],
  [B.SUSPENDED]: [B.VERIFIED],
};
export const canTransition = (map, from, to) => (map[from] || []).includes(to);
export const ACTIVE_ORDER_STATUSES = [O.PENDING, O.CONFIRMED];
