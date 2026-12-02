import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const html = await readFile(new URL('index.html', root), 'utf8');
const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(match => match[1]);
for (const source of scripts) new vm.Script(source);
const model = vm.runInNewContext(`${scripts[0]}\nRecipe;`);
const defaults = { ...model.defaults };
const result = model.calculate(defaults);
let checks = 0;
function check(label, fn) { fn(); checks++; console.log(`OK ${label}`); }
function near(actual, expected, tolerance = 1e-9) { assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`); }
check('Receta original: harina, agua, sal y levadura solicitadas', () => {
  near(result.flour, 2160 / 1.6283);
  assert.equal(result.flour.toFixed(1), '1326.5');
  assert.equal(result.water.toFixed(1), '795.9');
  assert.equal(result.salt.toFixed(1), '37.1');
  assert.equal(result.bigaYeast.toFixed(3), '0.398');
  assert.equal(result.finalYeast, 0);
});
check('Balance de masa y separación de biga / masa final', () => {
  near(result.flour + result.water + result.salt + result.bigaYeast, 2160);
  near(result.bigaFlour + result.finalFlour, result.flour);
  near(result.bigaWater + result.finalWater, result.water);
  near(result.bigaWater / result.bigaFlour, .45);
  near(result.bigaYeast / result.bigaFlour, .00075);
});
check('Escalado proporcional sin redondear resultados intermedios', () => {
  const scaled = model.calculate({ ...defaults, pizzas: 16 });
  for (const key of Object.keys(result)) near(scaled[key], result[key] * 2);
  assert.notEqual(result.flour, Number(result.flour.toFixed(1)));
});
check('Rechazo de vacíos, no finitos, negativos y pizzas fraccionarias', () => {
  for (const key of Object.keys(defaults)) {
    for (const value of [NaN, Infinity, -1, '', null, undefined]) assert.ok(model.validate({ ...defaults, [key]: value }).length, `${key}: ${value}`);
  }
  for (const value of [0, .5, Number.MAX_SAFE_INTEGER + 1]) assert.ok(model.validate({ ...defaults, pizzas: value }).length);
  assert.ok(model.validate({ ...defaults, weight: 0 }).length);
  assert.ok(model.validate({ ...defaults, weight: Number.MAX_VALUE }).length);
  for (const key of model.percentages) assert.ok(model.validate({ ...defaults, [key]: 100.01 }).length);
});
check('Rechazo de agua final negativa y aceptación de su límite cero', () => {
  assert.ok(model.validate({ ...defaults, hydration: 10 }).length);
  assert.throws(() => model.calculate({ ...defaults, hydration: 10 }), { name: 'RangeError' });
  near(model.calculate({ ...defaults, hydration: 18 }).finalWater, 0);
  near(model.calculate({ ...defaults, biga: 100, bigaHydration: 60 }).finalWater, 0);
});
check('Porcentajes cero y toda la harina en la biga', () => {
  const zero = model.calculate({ ...defaults, hydration: 0, salt: 0, biga: 0, bigaHydration: 0, yeast: 0 });
  assert.equal(zero.flour, zero.dough);
  assert.equal(zero.bigaYeast, 0);
  assert.equal(model.calculate({ ...defaults, biga: 100 }).finalFlour, 0);
});
check('Balance y cantidades no negativas en 500 recetas variadas', () => {
  for (let i = 1; i <= 500; i++) {
    const config = { pizzas: i, weight: 100 + i / 3, hydration: 60 + i % 40, salt: i % 6, biga: i % 101, bigaHydration: i % 61, yeast: (i % 100) / 1000 };
    const values = model.calculate(config);
    for (const value of Object.values(values)) assert.ok(Number.isFinite(value) && value >= 0);
    near(values.flour + values.water + values.salt + values.bigaYeast, values.dough, 1e-7);
  }
});

const manifest = JSON.parse(await readFile(new URL('manifest.json', root), 'utf8'));
check('Manifiesto standalone y rutas relativas para subcarpetas', () => {
  assert.equal(manifest.display, 'standalone');
  for (const key of ['id', 'start_url', 'scope']) assert.equal(manifest[key], './');
  assert.ok(manifest.icons.some(icon => icon.purpose === 'maskable'));
  for (const icon of manifest.icons) assert.ok(icon.src.startsWith('./'));
  assert.ok(!/<(?:script|link)[^>]+(?:src|href)="https?:/i.test(html));
});
for (const icon of [...manifest.icons, { src: './icons/apple-touch-icon.png', sizes: '180x180' }]) {
  const bytes = await readFile(new URL(icon.src, root));
  check(`Icono PNG ${icon.src} con dimensiones correctas`, () => {
    assert.equal(bytes.subarray(1, 4).toString(), 'PNG');
    const [width, height] = icon.sizes.split('x').map(Number);
    assert.equal(bytes.readUInt32BE(16), width); assert.equal(bytes.readUInt32BE(20), height);
  });
}

// Ejecutar el service worker con Cache Storage simulado, en una subcarpeta como GitHub Pages.
const scope = 'https://example.github.io/pizza-con-biga/';
const handlers = new Map(), stores = new Map();
let networkAvailable = true, networkCalls = 0, claimed = false, skipped = false;
const cacheAPI = {
  async open(name) {
    if (!stores.has(name)) stores.set(name, new Map());
    const entries = stores.get(name);
    return {
      async addAll(paths) {
        const loaded = await Promise.all(paths.map(async pathname => {
          const file = pathname === './' ? 'index.html' : pathname;
          return [new URL(pathname, scope).href, await readFile(new URL(file, root))];
        }));
        for (const [url, body] of loaded) entries.set(url, { url, body });
      },
      async match(key) { return entries.get(new URL(typeof key === 'string' ? key : key.url, scope).href); }
    };
  },
  async keys() { return [...stores.keys()]; },
  async delete(name) { return stores.delete(name); }
};
const prefix = `pizza-biga:${encodeURIComponent(scope)}:`;
stores.set(prefix + 'old', new Map());
stores.set('other-app-cache', new Map());
const source = await readFile(new URL('service-worker.js', root), 'utf8');
vm.runInNewContext(source, {
  URL, caches: cacheAPI,
  fetch: async () => { networkCalls++; if (!networkAvailable) throw new Error('Offline'); return { online: true }; },
  self: { registration: { scope }, addEventListener: (name, fn) => handlers.set(name, fn), skipWaiting: async () => { skipped = true; }, clients: { claim: async () => { claimed = true; } } }
});
async function lifetime(name) { let promise; handlers.get(name)({ waitUntil: task => { promise = task; } }); await promise; }
await lifetime('install');
await lifetime('activate');
check('Instalación completa, activación y limpieza limitada al propio alcance', () => {
  assert.ok(skipped && claimed);
  assert.ok(stores.has('other-app-cache'));
  assert.ok(!stores.has(prefix + 'old'));
  assert.equal(stores.get(prefix + 'v1').size, 8);
});
networkAvailable = false;
async function get(path, method = 'GET') {
  let promise;
  handlers.get('fetch')({ request: { url: new URL(path, scope).href, method }, respondWith: task => { promise = task; } });
  return promise ? await promise : null;
}
for (const file of ['./', './index.html', './?source=home', './manifest.json', ...manifest.icons.map(icon => icon.src), './icons/apple-touch-icon.png', './icons/pizza.svg']) {
  assert.ok((await get(file))?.body, file);
}
check('Documento, manifiesto e iconos disponibles sin red en subcarpeta', () => assert.equal(networkCalls, 0));
assert.equal(await get('../other/index.html'), null);
assert.equal(await get('./not-found.html'), null);
assert.equal(await get('./', 'POST'), null);
check('No interceptar otros proyectos, rutas inexistentes ni solicitudes POST', () => assert.equal(networkCalls, 0));
console.log(`\n${checks} comprobaciones superadas. Resultado: ${JSON.stringify(result)}`);
