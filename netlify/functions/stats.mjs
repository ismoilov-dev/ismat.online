// Admin panel uchun tashriflar hisoboti.
import { getStore } from "@netlify/blobs";
import { createHmac, timingSafeEqual } from "node:crypto";

// edge-functions/admin-auth.js bu yo'lni ham himoyalaydi, bu ikkinchi tekshiruv
function signedIn(token) {
  const secret = process.env.ADMIN_SECRET;
  const [exp, sig] = String(token || "").split(".");
  if (!secret || !sig || !(Number(exp) > Date.now() / 1000)) return false;
  const a = Buffer.from(sig), b = Buffer.from(createHmac("sha256", secret).update(exp).digest("base64url"));
  return a.length === b.length && timingSafeEqual(a, b);
}

const dayKey = ms => new Date(ms).toISOString().slice(0, 10);
const add = (into, from) => { for (const k in from) into[k] = (into[k] || 0) + from[k]; };
const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);

async function chunked(items, fn, size = 40) {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(...await Promise.all(items.slice(i, i + size).map(fn)));
  return out;
}

async function readDay(store, day) {
  const { blobs } = await store.list({ prefix: `day/${day}/` });
  const sum = { v: 0, ids: [], p: {}, r: {} };
  const rows = await chunked(blobs, b => store.get(b.key, { type: "json" }));
  rows.forEach((d, i) => {
    if (!d) return;
    sum.ids.push(blobs[i].key.split("/")[2]);
    sum.v += d.v;
    add(sum.p, d.p);
    add(sum.r, d.r);
  });
  return sum;
}

export default async (req, context) => {
  const json = (status, body) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
  if (!signedIn(context.cookies.get("admin_session"))) return json(401, { error: "login" });

  const store = getStore({ name: context.deploy.context === "production" ? "visits" : "visits-test", consistency: "strong" });
  // Cloudflare'ga ko'chirish uchun xom yozuvlar
  if (new URL(req.url).searchParams.has("raw")) {
    const read = async prefix => {
      const { blobs } = await store.list({ prefix });
      return chunked(blobs, async b => ({ key: b.key.slice(prefix.length), ...await store.get(b.key, { type: "json" }) }));
    };
    return json(200, { days: await read("day/"), devices: await read("device/") });
  }

  const now = Date.now() + 5 * 3600e3; // Toshkent
  const today = dayKey(now);

  // Tugagan kunlar bitta faylga yig'iladi, har safar hammasini qayta o'qimaslik uchun
  const sum = await store.get("summary", { type: "json" }) || { upto: "", days: {} };
  const { directories } = await store.list({ prefix: "day/", directories: true });
  const fresh = directories.map(d => d.replace(/\/$/, "").split("/").pop()).filter(d => d > sum.upto && d < today).sort();
  for (const d of fresh) { sum.days[d] = await readDay(store, d); sum.upto = d; }
  if (fresh.length) await store.setJSON("summary", sum);
  const days = { ...sum.days, [today]: await readDay(store, today) };

  const group = len => {
    const g = {};
    for (const d in days) {
      const x = g[d.slice(0, len)] ||= { v: 0, ids: new Set() };
      x.v += days[d].v;
      days[d].ids.forEach(id => x.ids.add(id));
    }
    return k => ({ k, u: g[k]?.ids.size || 0, v: g[k]?.v || 0 });
  };
  const byDay = group(10), byMonth = group(7), byYear = group(4);
  const [y, m] = today.split("-").map(Number);
  const firstYear = Math.min(y, ...Object.keys(days).map(d => Number(d.slice(0, 4))));

  const pages = {}, refs = {}, active = {}, recent = new Set();
  let views = 0;
  for (const d of Object.keys(days).sort().reverse()) {
    views += days[d].v;
    add(pages, days[d].p);
    add(refs, days[d].r);
    for (const id of days[d].ids) { active[id] = (active[id] || 0) + 1; recent.add(id); }
  }
  const me = context.cookies.get("did");
  const devices = (await chunked([...recent].slice(0, 200), async id => {
    const d = await store.get(`device/${id}`, { type: "json" });
    return d && { id: id.slice(0, 8), me: id === me, days: active[id], ...d };
  })).filter(Boolean).sort((a, b) => b.last.localeCompare(a.last));

  return json(200, {
    today: byDay(today), month: byMonth(today.slice(0, 7)), year: byYear(String(y)), all: { u: recent.size, v: views },
    since: Object.keys(days).sort()[0],
    daily: Array.from({ length: 30 }, (_, i) => byDay(dayKey(now - (29 - i) * 86400e3))),
    monthly: Array.from({ length: 12 }, (_, i) => byMonth(new Date(Date.UTC(y, m - 12 + i, 1)).toISOString().slice(0, 7))),
    yearly: Array.from({ length: y - firstYear + 1 }, (_, i) => byYear(String(firstYear + i))),
    pages, refs: top(refs, 8), devices
  });
};

export const config = { path: "/admin/api/stats" };
