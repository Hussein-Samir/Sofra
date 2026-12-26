// Demo data: one admin, one verified seller with a business, one customer and four live listings.
import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import path from 'node:path';
import { connect, disconnect } from '../src/db.js';
import { User, Business, Listing, Order, OrderEvent, Report } from '../src/models.js';
import { UPLOAD_DIR } from '../src/middleware/upload.js';
import { CAIRO } from '@sofra/shared';

const art = { samosa: ['🥟', '#F2B134'], bread: ['🥐', '#E9C79A'], rice: ['🍛', '#8FCB9B'], salad: ['🥗', '#9BD0B8'] };
for (const [k, [emoji, bg]] of Object.entries(art)) {
  fs.writeFileSync(path.join(UPLOAD_DIR, `seed-${k}.svg`),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="${bg}"/><text x="200" y="190" font-size="140" text-anchor="middle">${emoji}</text></svg>`);
}

await connect();
await Promise.all([User, Business, Listing, Order, OrderEvent, Report].map((M) => M.deleteMany({})));
const hash = (p) => bcrypt.hash(p, 10);
const pt = (dx, dy) => ({ type: 'Point', coordinates: [CAIRO.lng + dx, CAIRO.lat + dy] });

await User.create({ role: 'admin', name: 'Sofra Admin', email: 'admin@sofra.test', passwordHash: await hash('Admin@12345'), language: 'en' });
const biz = await Business.create({
  name: 'Green Leaf Café', nameAr: 'مقهى الورقة الخضراء', type: 'cafe', phone: '+201001112233', status: 'verified',
  licenseNumber: 'EG-2210', registrationNumber: 'CR-7781', verifiedAt: new Date(),
  branches: [{ name: 'Zamalek', address: '12 Nile St, Zamalek, Cairo', location: pt(-0.02, 0.01) }],
});
const biz2 = await Business.create({
  name: 'Nile View Hotel', nameAr: 'فندق إطلالة النيل', type: 'hotel', phone: '+201004445566', status: 'applied',
  licenseNumber: 'EG-3345', registrationNumber: 'CR-9902', branches: [{ name: 'Corniche', address: '1 Corniche, Cairo', location: pt(0.01, -0.01) }],
});
await User.create({ role: 'seller_staff', name: 'Mona Seller', email: 'seller@sofra.test', passwordHash: await hash('Seller@12345'), businessId: biz._id });
await User.create({ role: 'seller_staff', name: 'Hotel Seller', email: 'hotel@sofra.test', passwordHash: await hash('Seller@12345'), businessId: biz2._id });
await User.create({ role: 'customer', name: 'Omar Customer', email: 'customer@sofra.test', phone: '+201005556677', passwordHash: await hash('Customer@12345'), language: 'ar' });

const h = (n) => new Date(Date.now() + n * 3600 * 1000);
const mk = (o) => Listing.create({
  businessId: biz._id, branchId: biz.branches[0]._id, location: biz.branches[0].location, status: 'live', maxPerCustomer: 3, quantityAvailable: o.q, quantityTotal: o.q,
  title: o.title, titleAr: o.titleAr, description: o.desc, descriptionAr: o.descAr, photoUrl: `/uploads/seed-${o.art}.svg`, priceOriginal: o.po, priceDiscounted: o.pd,
  pickupStart: h(o.s), pickupEnd: h(o.s + 2),
  foodSafety: { ingredients: o.ingr, allergens: o.all, noCommonAllergens: !o.all.length, dietTags: o.diet || [], foodType: o.type, preparedAt: h(-1), useBy: h(o.s + 3),
    storage: o.storage, reheating: o.rh, packaging: 'covered_tray', sellerDeclaration: { acceptedAt: new Date() } },
});
await mk({ q: 12, title: 'Vegetable samosas', titleAr: 'سمبوسة بالخضار', desc: 'Crispy samosas from today.', descAr: 'سمبوسة مقرمشة محضّرة اليوم.', art: 'samosa', po: 12000, pd: 6000, s: 1, ingr: 'Potato, peas, flour, spices', all: ['gluten'], diet: ['vegetarian'], type: 'cooked_hot', storage: 'hot_held', rh: 'Best eaten warm; reheat 5 min in the oven.' });
await mk({ q: 8, title: 'Mixed pastry box', titleAr: 'علبة معجنات متنوعة', desc: 'Croissants and danishes.', descAr: 'كرواسون ودانش.', art: 'bread', po: 9000, pd: 4500, s: 2, ingr: 'Flour, butter, eggs, sugar', all: ['gluten', 'dairy', 'eggs'], type: 'baked', storage: 'room_temperature' });
await mk({ q: 6, title: 'Chicken and rice tray', titleAr: 'صينية أرز بالدجاج', desc: 'Family-size tray.', descAr: 'صينية عائلية.', art: 'rice', po: 18000, pd: 9000, s: 1, ingr: 'Rice, chicken, onion, spices', all: [], type: 'cooked_hot', storage: 'hot_held', rh: 'Reheat until steaming hot.' });
await mk({ q: 10, title: 'Fresh garden salad', titleAr: 'سلطة حديقة طازجة', desc: 'Packed salad bowls.', descAr: 'أطباق سلطة معبأة.', art: 'salad', po: 6000, pd: 3000, s: 3, ingr: 'Lettuce, tomato, cucumber, olive oil', all: [], diet: ['vegan', 'vegetarian'], type: 'cooked_chilled', storage: 'chilled', rh: 'Keep chilled; eat within the day.' });

console.log('Seeded. Sign in with:\n  admin@sofra.test / Admin@12345\n  seller@sofra.test / Seller@12345 (verified)\n  hotel@sofra.test / Seller@12345 (waiting for verification)\n  customer@sofra.test / Customer@12345');
await disconnect();
