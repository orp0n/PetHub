export const DB = {
  get(k, f) {
    try {
      const v = localStorage.getItem(k);
      return v ? JSON.parse(v) : f;
    } catch {
      return f;
    }
  },
  set(k, v) {
    localStorage.setItem(k, JSON.stringify(v));
  },
  user() {
    return DB.get('pethub_user', null);
  },
  clearLegacyData() {
    const resetKey = 'pethub_empty_database_v1';
    try {
      if (localStorage.getItem(resetKey)) return;
      Object.keys(localStorage)
        .filter((key) => key.startsWith('pethub_'))
        .forEach((key) => localStorage.removeItem(key));
      localStorage.setItem(resetKey, 'true');
    } catch (error) {
      console.error('Unable to clear old PetHub browser data:', error);
    }
  },
  users() {
    return DB.get('pethub_users', []);
  },
  cart() {
    return DB.get('pethub_cart', []);
  },
  cartCount() {
    return DB.cart().reduce((n, i) => n + i.qty, 0);
  },
  cartTotal() {
    return DB.cart().reduce((n, i) => n + i.price * i.qty, 0);
  },
  money(n) {
    return 'BDT ' + Number(n).toLocaleString('en-US');
  },
  addToCart(id, qty) {
    const products = DB.get('pethub_products', []);
    const p = products.find((x) => x.id === id);
    if (!p) return;
    const cart = DB.cart();
    const line = cart.find((x) => x.id === id);
    if (line) line.qty = Math.min(99, line.qty + qty);
    else cart.push({ id, name: p.name, price: p.price, qty, g: p.g, brand: p.brand });
    DB.set('pethub_cart', cart);
  },
  assess(p) {
    const text = ((p.desc || '') + ' ' + (p.health || '')).toLowerCase();
    const factors = [];
    let score = 0;

    const len = (p.desc || '').length;
    const d = len >= 120 ? 1.6 : len >= 60 ? 1.25 : len >= 25 ? 0.85 : 0.3;
    factors.push({
      label: 'Description detail',
      ok: d >= 1.2,
      note: len >= 120 ? 'Detailed write-up' : len >= 60 ? 'Some detail' : 'Very short',
    });
    score += d;

    const vax = /vaccin|neutered|spayed|deworm|healthy|treat/.test(text);
    let h = vax ? 1.2 : 0.45;
    if (/not specified/i.test(p.health || '')) h = 0.2;
    factors.push({ label: 'Health & vaccination', ok: vax, note: vax ? 'Mentioned in the post' : 'Not mentioned' });
    score += h;

    const temper = /friendly|gentle|calm|playful|good with|litter|house trained|quiet|social|affectionate/.test(text);
    factors.push({ label: 'Temperament', ok: temper, note: temper ? 'Described' : 'Not described' });
    score += temper ? 1.1 : 0.3;

    const comp = [p.breed, p.age, p.gender, p.place].filter(Boolean).length;
    factors.push({ label: 'Profile complete', ok: comp >= 4, note: comp + ' of 4 fields' });
    score += Math.min(0.6, comp * 0.15);

    factors.push({ label: 'Photo provided', ok: true, note: '1 photo' });
    score += 0.5;

    score = Math.round(Math.max(0.8, Math.min(5, score)) * 10) / 10;
    const label = score >= 4.5 ? 'Excellent' : score >= 3.5 ? 'Good' : score >= 2.5 ? 'Fair' : 'Needs attention';
    return { score, label, factors };
  },
  notify(title, body, type) {
    const all = DB.get('pethub_notifications', []);
    all.unshift({
      id: 'n' + Date.now(),
      title,
      body,
      at: new Date().toISOString().slice(0, 10),
      read: false,
      type: type || 'system',
    });
    DB.set('pethub_notifications', all);
  },
};

export function normalizeNextPath(rawNext) {
  if (!rawNext) return '/';
  if (rawNext.startsWith('/')) return rawNext;
  const cleaned = '/' + rawNext.replace(/^\.\//, '');
  if (cleaned === '/index.html' || cleaned.startsWith('/index.html?')) {
    return cleaned.replace('/index.html', '/');
  }
  return cleaned.replace('.html', '');
}
