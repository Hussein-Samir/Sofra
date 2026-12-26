import { createContext, useContext, useEffect, useState } from 'react';

const Ctx = createContext(null);
const KEY = 'sofra_cart_v1';

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } });
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* ignore */ } }, [items]);

  const snapshot = (l) => ({ id: l._id, title: l.title, titleAr: l.titleAr, photoUrl: l.photoUrl, price: l.priceDiscounted, max: Math.min(l.maxPerCustomer, l.quantityAvailable), business: l.business?.name || l.businessName, businessAr: l.business?.nameAr || l.businessNameAr, pickupStart: l.pickupStart, pickupEnd: l.pickupEnd });
  const value = {
    items,
    count: items.reduce((n, i) => n + i.quantity, 0),
    total: items.reduce((n, i) => n + i.quantity * i.listing.price, 0),
    add: (listing, quantity = 1) => setItems((cur) => {
      const snap = snapshot(listing), found = cur.find((i) => i.listing.id === snap.id);
      if (found) return cur.map((i) => (i === found ? { listing: snap, quantity: Math.min(snap.max, i.quantity + quantity) } : i));
      return [...cur, { listing: snap, quantity: Math.min(snap.max, quantity) }];
    }),
    setQty: (id, q) => setItems((cur) => cur.map((i) => (i.listing.id === id ? { ...i, quantity: Math.max(1, Math.min(i.listing.max, q)) } : i))),
    remove: (id) => setItems((cur) => cur.filter((i) => i.listing.id !== id)),
    clear: () => setItems([]),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useCart = () => useContext(Ctx);
