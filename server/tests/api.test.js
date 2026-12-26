import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { startMongo, Client } from './helpers.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-test-secret';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const mongo = await startMongo();
if (!mongo) { console.log('SKIP: mongod not found (set MONGOD_BIN). Integration tests need MongoDB.'); }
const t = mongo ? test : test.skip;

let server, base, M, jobs;
const h = (n) => new Date(Date.now() + n * 3600 * 1000);
const listingBody = (over = {}) => ({
  title: 'Vegetable samosas', titleAr: 'سمبوسة', photoUrl: '/uploads/x.jpg', priceOriginal: 12000, priceDiscounted: 6000,
  quantityTotal: 5, maxPerCustomer: 3, pickupStart: h(1), pickupEnd: h(3),
  foodSafety: { ingredients: 'Potato, peas, flour', allergens: ['gluten'], foodType: 'cooked_hot', preparedAt: h(-1), useBy: h(3),
    storage: 'hot_held', reheating: 'Eat warm', packaging: 'covered_tray', sellerDeclaration: true }, ...over,
});
const PHONE = '+201001234567';
const state = {};
const login = async (email, password) => { const c = new Client(base); const r = await c.post('/api/auth/login', { email, password }); assert.equal(r.status, 200, `login ${email}`); return c; };
const register = async (email, role = 'customer') => { const c = new Client(base); const r = await c.post('/api/auth/register', { name: 'User ' + email, email, password: 'Password@1', role, language: 'en' }); assert.equal(r.status, 201); return c; };

before(async () => {
  if (!mongo) return;
  process.env.MONGODB_URI = mongo.uri;
  const { createApp } = await import('../src/app.js');
  const { connect } = await import('../src/db.js');
  M = await import('../src/models.js');
  jobs = await import('../src/jobs.js');
  await connect();
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  if (!mongo) return;
  server.close();
  const { disconnect } = await import('../src/db.js');
  await disconnect(); mongo.stop();
});

t('authentication and authorization', async (tt) => {
  await tt.test('anonymous users are refused (401)', async () => {
    assert.equal((await new Client(base).get('/api/orders/mine')).status, 401);
    assert.equal((await new Client(base).get('/api/admin/stats')).status, 401);
  });
  await tt.test('register, duplicate email, bad input, no self-made admins', async () => {
    state.cust = await register('cust@x.com');
    assert.equal((await new Client(base).post('/api/auth/register', { name: 'A B', email: 'cust@x.com', password: 'Password@1' })).body.error, 'auth.email_taken');
    const bad = await new Client(base).post('/api/auth/register', { name: 'A', email: 'nope', password: '1' });
    assert.equal(bad.status, 400); assert.ok(bad.body.issues.some((i) => i.message === 'err.password_short'));
    assert.equal((await new Client(base).post('/api/auth/register', { name: 'Eve X', email: 'e@x.com', password: 'Password@1', role: 'admin' })).status, 400);
  });
  await tt.test('login, me, wrong password, logout', async () => {
    assert.equal((await state.cust.get('/api/auth/me')).body.email, 'cust@x.com');
    assert.equal((await new Client(base).post('/api/auth/login', { email: 'cust@x.com', password: 'wrong-pass' })).body.error, 'auth.invalid');
    await state.cust.post('/api/auth/logout');
    assert.equal((await state.cust.get('/api/auth/me')).status, 401);
    state.cust = await login('cust@x.com', 'Password@1');
  });
  await tt.test('roles are enforced', async () => {
    assert.equal((await state.cust.get('/api/admin/stats')).status, 403);
    assert.equal((await state.cust.get('/api/seller/orders')).status, 403);
    assert.equal((await state.cust.post('/api/listings', listingBody())).status, 403);
  });
});

t('seller verification and listing rules', async (tt) => {
  const admin = await M.User.create({ role: 'admin', name: 'Admin', email: 'admin@x.com', passwordHash: await bcrypt.hash('Admin@12345', 10) });
  state.admin = await login('admin@x.com', 'Admin@12345');
  state.seller = await register('seller@x.com', 'seller_staff');
  await tt.test('an unverified business cannot publish (A1)', async () => {
    assert.equal((await state.seller.post('/api/listings', listingBody())).body.error, 'business.required');
    const apply = await state.seller.post('/api/businesses/apply', {
      name: 'Test Café', type: 'cafe', phone: PHONE, licenseNumber: 'L-100', registrationNumber: 'R-100',
      branches: [{ name: 'Main', address: '12 Nile St', location: { type: 'Point', coordinates: [31.2357, 30.0444] } }] });
    assert.equal(apply.status, 201); state.bizId = apply.body._id;
    assert.equal((await state.seller.post('/api/listings', listingBody())).body.error, 'business.not_verified');
  });
  await tt.test('only an admin can verify; invalid moves are refused', async () => {
    assert.equal((await state.seller.patch(`/api/admin/businesses/${state.bizId}/status`, { status: 'verified' })).status, 403);
    assert.equal((await state.admin.patch(`/api/admin/businesses/${state.bizId}/status`, { status: 'suspended' })).body.error, 'business.bad_transition');
    assert.equal((await state.admin.patch(`/api/admin/businesses/${state.bizId}/status`, { status: 'verified' })).body.status, 'verified');
  });
  await tt.test('unsafe listings are rejected with translation keys (A2)', async () => {
    const noAllergen = listingBody(); noAllergen.foodSafety.allergens = [];
    const r = await state.seller.post('/api/listings', noAllergen);
    assert.equal(r.status, 400); assert.ok(r.body.issues.some((i) => i.message === 'err.allergens_required'));
    const noDecl = listingBody(); noDecl.foodSafety.sellerDeclaration = false;
    assert.ok((await state.seller.post('/api/listings', noDecl)).body.issues.some((i) => i.message === 'err.declaration_required'));
  });
  await tt.test('a complete listing goes live and shows in nearby search', async () => {
    const r = await state.seller.post('/api/listings', listingBody());
    assert.equal(r.status, 201); state.listingId = r.body._id;
    const list = await new Client(base).get('/api/listings?lat=30.0444&lng=31.2357&radius=5000');
    assert.ok(list.body.some((l) => l._id === state.listingId && typeof l.distance === 'number'));
    assert.equal((await new Client(base).get('/api/listings?lat=30.0444&lng=31.2357&exclude=gluten')).body.length, 0);
    assert.equal((await new Client(base).get('/api/listings?lat=30.0444&lng=31.2357&q=سمبوسة')).body.length, 1);
  });
});

t('checkout, stock and the order lifecycle', async (tt) => {
  await tt.test('checkout needs the acknowledgement and a valid phone', async () => {
    const items = [{ listingId: state.listingId, quantity: 1 }];
    assert.ok((await state.cust.post('/api/orders/checkout', { items, phone: PHONE, safetyAcknowledged: false })).body.issues.some((i) => i.message === 'err.ack_required'));
    assert.equal((await state.cust.post('/api/orders/checkout', { items, phone: 'abc', safetyAcknowledged: true })).status, 400);
  });
  await tt.test('cap and stock limits (A5)', async () => {
    const over = await state.cust.post('/api/orders/checkout', { items: [{ listingId: state.listingId, quantity: 4 }], phone: PHONE, safetyAcknowledged: true });
    assert.equal(over.body.error, 'order.unavailable');
    assert.equal((await M.Listing.findById(state.listingId)).quantityAvailable, 5);
  });
  await tt.test('a successful checkout creates a confirmed order with a code (A7)', async () => {
    const r = await state.cust.post('/api/orders/checkout', { items: [{ listingId: state.listingId, quantity: 2 }], phone: PHONE, note: 'Please bag it', safetyAcknowledged: true });
    assert.equal(r.status, 201);
    const o = r.body.orders[0]; state.order = o;
    assert.equal(o.status, 'confirmed'); assert.match(o.pickupCode, /^\d{6}$/); assert.equal(o.totalPrice, 12000); assert.equal(o.paymentStatus, 'unpaid');
    assert.equal((await M.Listing.findById(state.listingId)).quantityAvailable, 3);
    assert.equal((await state.cust.get(`/api/orders/mine?checkoutId=${r.body.checkoutId}`)).body.length, 1);
    const { sent } = await import('../src/services/notifier.js');
    assert.ok(sent.some((s) => s.template === 'order_confirmed' && s.to === 'cust@x.com'));
  });
  await tt.test('only one active order per listing per customer', async () => {
    const r = await state.cust.post('/api/orders/checkout', { items: [{ listingId: state.listingId, quantity: 1 }], phone: PHONE, safetyAcknowledged: true });
    assert.equal(r.body.error, 'order.duplicate');
  });
  await tt.test('customers cannot see other customers orders', async () => {
    const other = await register('other@x.com');
    assert.equal((await other.get(`/api/orders/${state.order._id}`)).status, 403);
    assert.equal((await other.get('/api/orders/mine')).body.length, 0);
  });
  await tt.test('only the owning seller can complete, and only with the right code', async () => {
    const stranger = await register('seller2@x.com', 'seller_staff');
    assert.equal((await stranger.post(`/api/orders/${state.order._id}/complete`, { pickupCode: state.order.pickupCode })).status, 403);
    assert.equal((await state.seller.post(`/api/orders/${state.order._id}/complete`, { pickupCode: '000000' === state.order.pickupCode ? '111111' : '000000' })).body.error, 'order.wrong_code');
    const ok = await state.seller.post(`/api/orders/${state.order._id}/complete`, { pickupCode: state.order.pickupCode });
    assert.equal(ok.body.status, 'completed'); assert.equal(ok.body.paymentStatus, 'paid');
    assert.equal((await state.seller.post(`/api/orders/${state.order._id}/complete`, { pickupCode: state.order.pickupCode })).body.error, 'order.bad_transition');  // A8
    assert.equal((await state.cust.post(`/api/orders/${state.order._id}/cancel`, {})).body.error, 'order.bad_transition');
  });
  await tt.test('customer cancel returns portions; the cut-off blocks late cancels', async () => {
    const c2 = await register('c2@x.com');
    const before = (await M.Listing.findById(state.listingId)).quantityAvailable;
    const r = await c2.post('/api/orders/checkout', { items: [{ listingId: state.listingId, quantity: 1 }], phone: PHONE, safetyAcknowledged: true });
    assert.equal((await M.Listing.findById(state.listingId)).quantityAvailable, before - 1);
    assert.equal((await c2.post(`/api/orders/${r.body.orders[0]._id}/cancel`, {})).body.status, 'cancelled');
    assert.equal((await M.Listing.findById(state.listingId)).quantityAvailable, before);
    const r2 = await c2.post('/api/orders/checkout', { items: [{ listingId: state.listingId, quantity: 1 }], phone: PHONE, safetyAcknowledged: true });
    await M.Order.updateOne({ _id: r2.body.orders[0]._id }, { pickupStart: h(0.2) });
    assert.equal((await c2.post(`/api/orders/${r2.body.orders[0]._id}/cancel`, {})).body.error, 'order.late_cancel');
    state.c2 = c2; state.lateOrder = r2.body.orders[0];
  });
  await tt.test('the seller must give a reason to reject; portions return', async () => {
    const id = state.lateOrder._id;
    assert.equal((await state.seller.post(`/api/orders/${id}/cancel`, {})).body.error, 'order.reason_required');
    assert.equal((await state.seller.post(`/api/orders/${id}/cancel`, { reason: 'Food spoiled' })).body.status, 'rejected');
    const events = (await state.seller.get(`/api/orders/${id}`)).body.events;
    assert.deepEqual(events.map((e) => e.to), ['confirmed', 'rejected']);   // audit trail
  });
});

t('the last portion goes to exactly one customer (A4)', async () => {
  const body = listingBody({ title: 'Race listing', quantityTotal: 5, maxPerCustomer: 1 });
  const id = (await state.seller.post('/api/listings', body)).body._id;
  const buyers = await Promise.all(Array.from({ length: 20 }, (_, i) => register(`race${i}@x.com`)));
  const results = await Promise.all(buyers.map((c) => c.post('/api/orders/checkout', { items: [{ listingId: id, quantity: 1 }], phone: PHONE, safetyAcknowledged: true })));
  assert.equal(results.filter((r) => r.status === 201).length, 5);
  assert.equal(results.filter((r) => r.status === 409).length, 15);
  const l = await M.Listing.findById(id);
  assert.equal(l.quantityAvailable, 0); assert.equal(l.status, 'sold_out');
  assert.equal(await M.Order.countDocuments({ listingId: id }), 5);
});

t('multi-item checkout is all or nothing', async () => {
  const a = (await state.seller.post('/api/listings', listingBody({ title: 'Item A', quantityTotal: 3 }))).body._id;
  const b = (await state.seller.post('/api/listings', listingBody({ title: 'Item B', quantityTotal: 1 }))).body._id;
  const c = await register('multi@x.com');
  const fail = await c.post('/api/orders/checkout', { items: [{ listingId: a, quantity: 1 }, { listingId: b, quantity: 2 }], phone: PHONE, safetyAcknowledged: true });
  assert.equal(fail.status, 409);
  assert.equal((await M.Listing.findById(a)).quantityAvailable, 3, 'first item must be rolled back');
  const ok = await c.post('/api/orders/checkout', { items: [{ listingId: a, quantity: 1 }, { listingId: b, quantity: 1 }], phone: PHONE, safetyAcknowledged: true });
  assert.equal(ok.body.orders.length, 2); assert.equal(new Set(ok.body.orders.map((o) => o.checkoutId)).size, 1);
});

t('expiry and no-show job (A6, A9, J10)', async () => {
  const id = (await state.seller.post('/api/listings', listingBody({ title: 'Expiring' }))).body._id;
  const c = await register('noshow@x.com');
  const o = (await c.post('/api/orders/checkout', { items: [{ listingId: id, quantity: 1 }], phone: PHONE, safetyAcknowledged: true })).body.orders[0];
  await M.Order.updateOne({ _id: o._id }, { pickupEnd: h(-1) }); await M.Listing.updateOne({ _id: id }, { pickupEnd: h(-1) });
  assert.ok((await jobs.expireListingsAndNoShows()) >= 1);
  assert.equal((await M.Order.findById(o._id)).status, 'no_show');
  assert.equal((await M.Listing.findById(id)).status, 'expired');
  assert.equal((await new Client(base).get('/api/listings?lat=30.0444&lng=31.2357')).body.some((l) => l._id === id), false);
  const late = await c.post('/api/orders/checkout', { items: [{ listingId: id, quantity: 1 }], phone: PHONE, safetyAcknowledged: true });
  assert.equal(late.body.error, 'order.unavailable');   // A6
});

t('three no-shows pause reservations', async () => {
  const c = await register('pause@x.com');
  await M.User.updateOne({ email: 'pause@x.com' }, { noShowTimes: [new Date(), new Date(), new Date()] });
  const id = (await state.seller.post('/api/listings', listingBody({ title: 'Paused test' }))).body._id;
  assert.equal((await c.post('/api/orders/checkout', { items: [{ listingId: id, quantity: 1 }], phone: PHONE, safetyAcknowledged: true })).body.error, 'order.paused');
});

t('admin dashboard, users, reports and suspension', async (tt) => {
  await tt.test('stats reflect the data', async () => {
    const s = (await state.admin.get('/api/admin/stats')).body;
    assert.ok(s.orders.completed >= 1 && s.users.customer >= 1 && s.revenue >= 12000 && Array.isArray(s.ordersPerDay));
  });
  await tt.test('a customer can report a listing and an admin can resolve it', async () => {
    const rep = await state.cust.post('/api/reports', { listingId: state.listingId, reason: 'Looks unsafe to me' });
    assert.equal(rep.status, 201);
    assert.equal((await state.admin.get('/api/admin/reports?status=open')).body.length, 1);
    assert.equal((await state.admin.patch(`/api/admin/reports/${rep.body._id}`, {})).body.status, 'resolved');
  });
  await tt.test('a disabled user is locked out immediately; admins cannot disable themselves', async () => {
    const victim = await register('victim@x.com');
    const u = await M.User.findOne({ email: 'victim@x.com' });
    assert.equal((await state.admin.patch(`/api/admin/users/${u._id}`, { isActive: false })).body.isActive, false);
    assert.equal((await victim.get('/api/auth/me')).status, 403);
    assert.equal((await new Client(base).post('/api/auth/login', { email: 'victim@x.com', password: 'Password@1' })).status, 403);
    const adminUser = await M.User.findOne({ email: 'admin@x.com' });
    assert.equal((await state.admin.patch(`/api/admin/users/${adminUser._id}`, { isActive: false })).status, 403);
  });
  await tt.test('suspending a business withdraws its listings and cancels active orders', async () => {
    const c = await register('susp@x.com');
    const id = (await state.seller.post('/api/listings', listingBody({ title: 'Suspend me' }))).body._id;
    const o = (await c.post('/api/orders/checkout', { items: [{ listingId: id, quantity: 1 }], phone: PHONE, safetyAcknowledged: true })).body.orders[0];
    assert.equal((await state.admin.patch(`/api/admin/businesses/${state.bizId}/status`, { status: 'suspended', reason: 'Inspection failed' })).body.status, 'suspended');
    assert.equal((await M.Listing.findById(id)).status, 'cancelled');
    assert.equal((await M.Order.findById(o._id)).status, 'rejected');
    assert.equal((await state.seller.post('/api/listings', listingBody())).body.error, 'business.not_verified');
  });
});

t('image upload accepts images only', async () => {
  await state.admin.patch(`/api/admin/businesses/${state.bizId}/status`, { status: 'verified' });
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  const form = new FormData(); form.append('file', new Blob([png], { type: 'image/png' }), 'a.png');
  const ok = await state.seller.req('POST', '/api/uploads', form, true);
  assert.equal(ok.status, 201); assert.match(ok.body.url, /^\/uploads\/[a-f0-9]+\.png$/);
  const img = await fetch(base + ok.body.url); assert.equal(img.status, 200);
  const bad = new FormData(); bad.append('file', new Blob(['<svg onload=alert(1)>'], { type: 'image/svg+xml' }), 'a.svg');
  assert.equal((await state.seller.req('POST', '/api/uploads', bad, true)).status, 400);
  assert.equal((await state.cust.req('POST', '/api/uploads', form, true)).status, 403);
});
