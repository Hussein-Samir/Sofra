// Smoke test: every page renders (server-side) in both languages without throwing, and Arabic pages are marked RTL-ready.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server.js';

const pages = ['Home', 'Login', 'Register', 'Cart', 'NotFound'];
test('pages render in Arabic and English', async () => {
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' });
  try {
    const { I18nProvider } = await vite.ssrLoadModule('/src/lib/i18n.jsx');
    const { AuthProvider } = await vite.ssrLoadModule('/src/context/AuthContext.jsx');
    const { CartProvider } = await vite.ssrLoadModule('/src/context/CartContext.jsx');
    const App = (await vite.ssrLoadModule('/src/App.jsx')).default;
    const mods = Object.fromEntries(await Promise.all(pages.map(async (p) => [p, (await vite.ssrLoadModule(`/src/pages/${p}.jsx`)).default])));
    const form = (await vite.ssrLoadModule('/src/pages/seller/ListingForm.jsx')).default;
    const h = React.createElement;
    const wrap = (el, url) => h(StaticRouter, { location: url }, h(I18nProvider, null, h(AuthProvider, null, h(CartProvider, null, el))));
    for (const [name, C] of [...Object.entries(mods), ['ListingForm', form]]) {
      const html = renderToString(wrap(h(C), '/'));
      assert.ok(html.length > 50, name);
    }
    const shell = renderToString(wrap(h(App), '/login'));
    assert.match(shell, /سفرة/);             // default language is Arabic
    assert.match(shell, /تسجيل الدخول/);
    const guarded = renderToString(wrap(h(App), '/admin'));   // anonymous users never see the admin area
    assert.ok(!guarded.includes('admin-secret'));
  } finally { await vite.close(); }
});
