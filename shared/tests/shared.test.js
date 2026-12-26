import test from 'node:test';
import assert from 'node:assert/strict';
import { ORDER_STATUS as O, ORDER_TRANSITIONS, LISTING_STATUS as L, LISTING_TRANSITIONS, BUSINESS_STATUS as B, BUSINESS_TRANSITIONS, canTransition, createListingSchema, checkoutSchema, registerSchema } from '../src/index.js';

test('order state machine', () => {
  assert.ok(canTransition(ORDER_TRANSITIONS, O.CONFIRMED, O.COMPLETED));
  assert.ok(!canTransition(ORDER_TRANSITIONS, O.COMPLETED, O.CANCELLED));
  assert.ok(!canTransition(ORDER_TRANSITIONS, O.PENDING, O.COMPLETED));
  for (const s of [O.COMPLETED, O.REJECTED, O.CANCELLED, O.NO_SHOW, O.EXPIRED]) assert.deepEqual(ORDER_TRANSITIONS[s], []);
});
test('listing and business state machines', () => {
  assert.ok(canTransition(LISTING_TRANSITIONS, L.SOLD_OUT, L.LIVE));
  assert.ok(!canTransition(LISTING_TRANSITIONS, L.EXPIRED, L.LIVE));
  assert.ok(canTransition(BUSINESS_TRANSITIONS, B.APPLIED, B.VERIFIED));
  assert.ok(!canTransition(BUSINESS_TRANSITIONS, B.APPLIED, B.SUSPENDED));
});

const h = (n) => new Date(Date.now() + n * 3600 * 1000);
const valid = () => ({
  title: 'Vegetable samosas', photoUrl: '/uploads/a.jpg', priceOriginal: 12000, priceDiscounted: 6000, quantityTotal: 12,
  pickupStart: h(1), pickupEnd: h(2),
  foodSafety: { ingredients: 'Potato, peas, flour', allergens: ['gluten'], foodType: 'cooked_hot', preparedAt: h(-1), useBy: h(3),
    storage: 'hot_held', reheating: 'Eat warm', packaging: 'covered_tray', sellerDeclaration: true },
});
test('a complete listing passes', () => assert.ok(createListingSchema.safeParse(valid()).success));
const messages = (mutate) => { const v = valid(); mutate(v); const r = createListingSchema.safeParse(v); return r.success ? [] : r.error.issues.map((i) => i.message); };
test('unsafe or incomplete listings fail with translation keys', () => {
  assert.ok(messages((v) => { v.foodSafety.allergens = []; }).includes('err.allergens_required'));
  assert.ok(messages((v) => { v.foodSafety.sellerDeclaration = false; }).includes('err.declaration_required'));
  assert.ok(messages((v) => { delete v.foodSafety.reheating; }).includes('err.reheating_required'));
  assert.ok(messages((v) => { v.foodSafety.preparedAt = h(-10); }).includes('err.too_long_since_prep'));
  assert.ok(messages((v) => { v.foodSafety.useBy = h(20); }).includes('err.useby_too_long'));
  assert.ok(messages((v) => { v.priceDiscounted = 11000; }).includes('err.discount_min'));
  assert.ok(messages((v) => { v.pickupEnd = h(0.5); }).includes('err.pickup_order'));
  assert.ok(messages((v) => { v.photoUrl = 'http://x.com/a.jpg'; }).includes('err.photo_required'));
});
test('checkout needs the acknowledgement and a phone', () => {
  const ok = { items: [{ listingId: 'a', quantity: 1 }], phone: '+201001234567', safetyAcknowledged: true };
  assert.ok(checkoutSchema.safeParse(ok).success);
  assert.ok(!checkoutSchema.safeParse({ ...ok, safetyAcknowledged: false }).success);
  assert.ok(!checkoutSchema.safeParse({ ...ok, phone: 'abc' }).success);
  assert.ok(!checkoutSchema.safeParse({ ...ok, items: [] }).success);
});
test('register cannot create admins', () => {
  assert.ok(!registerSchema.safeParse({ name: 'Ann', email: 'a@b.co', password: 'password1', role: 'admin' }).success);
});
