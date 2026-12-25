/// <reference types="vite/client" />
// Demo mode: runs the store without the Laravel API. Enabled only when VITE_DEMO=true.
import axios, { AxiosError } from 'axios';

const DEMO = {
  key: 'gsj',
  notice: 'Demo with sample data and sample rates. Changes stay in this browser tab.\nAdmin (/login): demo@gsj.com / demo123',
};

// Paths are relative to /storage/, so ../images/ points at the bundled pictures.
const PIECES: [string, number, string, string, number, number, number, string, string][] = [
  // name, category, metal, karat, grams, fixed price, making charges, flags (n = new, t = top seller), image
  ['Filigree Bridal Bangles', 1, 'gold', '22', 38.5, 1180000, 64000, 'nt', 'bengles.jpeg'],
  ['Heritage Kundan Necklace', 2, 'gold', '22', 46.2, 1425000, 98000, 'nt', 'necklace.jpeg'],
  ['Floral Stud Earrings', 3, 'gold', '21', 6.4, 192000, 14500, 'nt', 'stud.jpeg'],
  ['Everyday Gold Bangles', 1, 'gold', '21', 24.1, 735000, 38000, 'n', 'bengles.jpeg'],
  ['Evening Statement Necklace', 2, 'gold', '18', 31.7, 845000, 72000, 't', 'necklace.jpeg'],
  ['Petite Daily Studs', 3, 'gold', '18', 3.2, 84000, 9000, '', 'stud.jpeg'],
];

const pickRate = (gold_24k: number, silver: number, platinum: number) => ({
  gold_24k,
  gold_22k: Math.round((gold_24k * 2200) / 24) / 100,
  gold_21k: Math.round((gold_24k * 2100) / 24) / 100,
  gold_18k: Math.round((gold_24k * 1800) / 24) / 100,
  silver,
  platinum,
});

function seed() {
  const categories = ['Bangles', 'Necklaces', 'Earrings'].map((name, i) => ({ id: i + 1, name, slug: name.toLowerCase() }));
  const products = PIECES.map(([name, category_id, metal_type, karat, weight_grams, fixed_price, making_charges, flags, image], i) => ({
    id: i + 1, name, category_id, metal_type, karat, weight_grams, fixed_price, making_charges,
    slug: name.toLowerCase().replace(/\s+/g, '-'),
    description: `${karat}K piece, ${weight_grams} g, finished by hand.`,
    is_new_arrival: flags.includes('n'), is_top_seller: flags.includes('t'), is_featured: i < 3, in_stock: i !== 4,
    image: `../images/${image}`,
  }));
  const buyers = [
    ['Sample Customer A', 'Lahore', 'pending', [1]], ['Sample Customer B', 'Sargodha', 'completed', [2, 5]],
    ['Sample Customer C', 'Islamabad', 'completed', [2]], ['Sample Customer D', 'Karachi', 'pending', [3]],
    ['Sample Customer E', 'Faisalabad', 'canceled', [0]], ['Sample Customer F', 'Multan', 'failed', [4]],
  ] as [string, string, string, number[]][];
  const orders = buyers.map(([customer_name, city, status, items], i) => {
    const cart = items.map((index) => ({ ...products[index], quantity: 1 }));
    return {
      id: buyers.length - i, order_id: `GSJ-DEMO000${buyers.length - i}`, order_reference: 'COD-ORDER', customer_name,
      customer_email: `customer${i + 1}@example.com`, customer_phone: '0300 0000000',
      customer_address: `Sample address , City: ${city}`,
      total_amount: cart.reduce((sum, p) => sum + p.fixed_price + p.making_charges, 0),
      status, cart_details: JSON.stringify(cart), created_at: ago(180 + i * 1500), updated_at: ago(180 + i * 1500),
    };
  });
  const rates = [[385000, 4600, 142000], [383500, 4570, 141200], [381000, 4555, 140900]]
    .map(([g, s, p], i) => ({ id: 3 - i, ...pickRate(g, s, p), created_at: ago(60 + i * 1440), updated_at: ago(60 + i * 1440) }));
  return { categories, products, orders, rates };
}

const withCategory = (p: any) => ({ ...p, category: db.categories.find((c: any) => c.id === Number(p.category_id)) ?? null });
const productFields = (body: any) => {
  const out = { ...body, category_id: Number(body.category_id) };
  for (const flag of ['is_new_arrival', 'is_top_seller', 'is_featured', 'in_stock']) out[flag] = body[flag] === '1';
  return out;
};
const requireUniqueName = (name: string, exceptId = 0) => {
  if (db.categories.some((c: any) => c.id !== exceptId && c.name.toLowerCase() === String(name).toLowerCase())) {
    throw new ApiError(422, 'The name has already been taken.');
  }
};

const routes: Record<string, Handler> = {
  'GET /connection-test': () => ({ success: true }),
  'POST /login': ({ body }) => {
    if (body.email !== 'demo@gsj.com' || body.password !== 'demo123') {
      throw new ApiError(401, 'Use the demo login: demo@gsj.com / demo123');
    }
    return { token: 'demo', user: { id: 1, name: 'Demo Admin', email: body.email } };
  },
  'GET /products': (req) => {
    const rows = db.products.map(withCategory);
    return req.query.get('all') === 'true' ? rows : paginate(rows, req);
  },
  'POST /products': ({ body }) => {
    if (!body.image) throw new ApiError(422, 'The image field is required.');
    const id = nextId(db.products);
    const product = { ...productFields(body), id, slug: `product-${id}` };
    db.products.unshift(product);
    return { success: true, message: 'Product published successfully', data: product };
  },
  'PUT /products/:id': ({ body }, id) => {
    Object.assign(byId(db.products, id), productFields(body));
    return { message: 'Product updated successfully' };
  },
  'DELETE /products/:id': (_req, id) => {
    removeById(db.products, id);
    return { message: 'Product deleted successfully' };
  },
  'GET /categories': (req) => (req.query.has('all') ? db.categories : paginate(db.categories, req)),
  'POST /categories': ({ body }) => {
    requireUniqueName(body.name);
    const category = { id: nextId(db.categories), name: body.name, slug: body.name.toLowerCase().replace(/\s+/g, '-') };
    db.categories.unshift(category);
    return { message: 'Category created successfully', data: category };
  },
  'PUT /categories/:id': ({ body }, id) => {
    requireUniqueName(body.name, id);
    return { message: 'Category updated successfully', data: Object.assign(byId(db.categories, id), { name: body.name }) };
  },
  'DELETE /categories/:id': (_req, id) => {
    removeById(db.categories, id);
    db.products = db.products.filter((p: any) => p.category_id !== id);
    return { message: 'Category deleted successfully' };
  },
  'GET /rates': (req) => {
    const { data, ...meta } = paginate(db.rates, req);
    return { data, meta };
  },
  'POST /rates': ({ body }) => {
    const rate = {
      id: nextId(db.rates), ...pickRate(Number(body.gold_24k), Number(body.silver), Number(body.platinum)),
      created_at: ago(0), updated_at: ago(0),
    };
    db.rates.unshift(rate);
    return { data: rate };
  },
  'DELETE /rates/:id': (_req, id) => {
    removeById(db.rates, id);
    return { message: 'Record deleted successfully' };
  },
  'GET /live-rates/active': () => {
    const [latest] = db.rates;
    if (!latest) throw new ApiError(404, 'No rates found.');
    return { success: true, rates: { ...latest, last_updated: latest.created_at } };
  },
  'POST /orders/place-cod': ({ body }) => {
    const id = nextId(db.orders);
    const order_id = `GSJ-DEMO${String(id).padStart(4, '0')}`;
    db.orders.unshift({
      id, order_id, order_reference: 'COD-ORDER', customer_name: body.name, customer_email: body.email,
      customer_phone: body.phone,
      customer_address: `${body.address} , City: ${body.city}${body.orderNotes ? ` (Instructions: ${body.orderNotes})` : ''}`,
      total_amount: body.total, status: 'pending', cart_details: JSON.stringify(body.cart),
      created_at: ago(0), updated_at: ago(0),
    });
    return { success: true, message: 'Order placed successfully.', order_id };
  },
  'GET /orders': (req) => {
    const status = req.query.get('status') || 'all';
    const counts: any = { all: db.orders.length, pending: 0, completed: 0, failed: 0, canceled: 0 };
    db.orders.forEach((o: any) => { counts[o.status] += 1; });
    const { data, ...pagination } = paginate(db.orders.filter((o: any) => status === 'all' || o.status === status), req);
    return { success: true, orders: data, counts, pagination };
  },
  'PUT /orders/:id/status': ({ body }, id) => {
    Object.assign(byId(db.orders, id), { status: body.status, updated_at: ago(0) });
    return { success: true, message: 'Order status updated successfully.' };
  },
  'DELETE /orders/:id': (_req, id) => {
    removeById(db.orders, id);
    return { success: true, message: 'Order deleted.' };
  },
};

// ---------------------------------------------------------------------------
// In-browser API. Requests to /api never leave the page; changes live in
// sessionStorage, so every visitor gets a private copy that resets with the tab.
// ---------------------------------------------------------------------------
type Req = { method: string; path: string; query: URLSearchParams; body: any; token: string };
type Handler = (req: Req, ...ids: number[]) => any;

class ApiError extends Error {
  constructor(public status: number, message: string, public errors?: Record<string, string[]>) {
    super(message);
  }
}

const DB_KEY = `${DEMO.key}-demo-db`;
let db: any;

function loadDb() {
  try {
    const saved = sessionStorage.getItem(DB_KEY);
    if (saved) return JSON.parse(saved);
  } catch { /* storage unavailable: use fresh data */ }
  return seed();
}

function saveDb() {
  try { sessionStorage.setItem(DB_KEY, JSON.stringify(db)); } catch { /* keep in memory only */ }
}

const nextId = (rows: any[]) => rows.reduce((max, row) => Math.max(max, row.id), 0) + 1;
const byId = (rows: any[], id: any) => {
  const row = rows.find((r) => r.id === Number(id));
  if (!row) throw new ApiError(404, 'Record not found.');
  return row;
};
const removeById = (rows: any[], id: any) => rows.splice(rows.indexOf(byId(rows, id)), 1);
const ago = (minutes: number) => new Date(Date.now() - minutes * 60000).toISOString();

function paginate(rows: any[], req: Req, perPage = 10) {
  const total = rows.length;
  const last_page = Math.max(1, Math.ceil(total / perPage));
  const current_page = Math.min(last_page, Math.max(1, Number(req.query.get('page')) || 1));
  const start = (current_page - 1) * perPage;
  const data = rows.slice(start, start + perPage);
  return {
    data, current_page, last_page, per_page: perPage, total,
    from: total ? start + 1 : null, to: total ? start + data.length : null,
  };
}

const readFile = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(file);
});

async function parseBody(body: any) {
  if (!body) return {};
  if (typeof body === 'string') {
    try { return JSON.parse(body); } catch { return {}; }
  }
  if (body instanceof FormData) {
    const out: any = {};
    for (const [key, value] of body.entries()) {
      out[key] = value instanceof File ? await readFile(value) : value;
    }
    return out;
  }
  return body;
}

async function handle(method: string, url: string, rawBody: any, auth = '') {
  const { pathname, searchParams } = new URL(url, window.location.origin);
  const path = pathname.replace(/^\/api/, '');
  const body = await parseBody(rawBody);
  const verb = String(body._method || method).toUpperCase();
  delete body._method;
  await new Promise((resolve) => setTimeout(resolve, 150));
  db ??= loadDb();
  try {
    for (const [route, handler] of Object.entries(routes)) {
      const [routeMethod, pattern] = route.split(' ');
      if (routeMethod !== verb) continue;
      const match = path.match(new RegExp(`^${pattern.replace(/:id/g, '(\\d+)')}/?$`));
      if (!match) continue;
      const req: Req = { method: verb, path, query: searchParams, body, token: auth.replace('Bearer ', '') };
      const data = handler(req, ...match.slice(1).map(Number));
      if (verb !== 'GET') saveDb();
      return { status: verb === 'POST' ? 201 : 200, data: JSON.parse(JSON.stringify(data ?? null)) };
    }
    throw new ApiError(404, 'Not available in the demo.');
  } catch (error: any) {
    if (!(error instanceof ApiError)) throw error;
    return { status: error.status, data: { message: error.message, errors: error.errors } };
  }
}

function showNotice() {
  const box = document.createElement('div');
  box.setAttribute('role', 'note');
  box.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:99999;max-width:min(340px,calc(100vw - 24px));'
    + 'padding:10px 36px 10px 12px;border-radius:8px;background:#111827;color:#f9fafb;border:1px solid #374151;'
    + 'font:13px/1.45 system-ui,sans-serif;white-space:pre-line;text-align:left';
  box.textContent = DEMO.notice;
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '×';
  close.setAttribute('aria-label', 'Close demo note');
  close.style.cssText = 'position:absolute;top:2px;right:4px;width:28px;height:28px;border:0;background:none;color:inherit;font-size:18px;cursor:pointer';
  close.onclick = () => {
    box.remove();
    try { sessionStorage.setItem(`${DB_KEY}-note`, '1'); } catch { /* ignore */ }
  };
  box.append(close);
  try { if (sessionStorage.getItem(`${DB_KEY}-note`)) return; } catch { /* ignore */ }
  document.body.append(box);
}

if (import.meta.env.VITE_DEMO === 'true') {
  axios.defaults.adapter = async (config: any) => {
    const url = axios.getUri({ ...config, url: config.url });
    const result = await handle(config.method || 'get', url, config.data, String(config.headers?.Authorization ?? ''));
    const response: any = { ...result, statusText: '', headers: {}, config, request: {} };
    if (result.status >= 400) {
      throw new AxiosError(`Request failed with status code ${result.status}`, AxiosError.ERR_BAD_REQUEST, config, {}, response);
    }
    return response;
  };

  // Uploaded pictures are kept as data URLs, while the app prefixes every image with /storage/.
  const setAttribute = HTMLImageElement.prototype.setAttribute;
  HTMLImageElement.prototype.setAttribute = function (name: string, value: string) {
    setAttribute.call(this, name, name === 'src' ? String(value).replace(/^\/storage\/data:/, 'data:') : value);
  };
  showNotice();
}
