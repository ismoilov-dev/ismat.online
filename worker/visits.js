// Tashriflar hisobi. Har bir brauzer tasodifiy ID oladi (cookie), ism va IP saqlanmaydi.
import { DurableObject } from "cloudflare:workers";
import pages from "./pages.generated.json";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|curl|python|axios/i;
const known = new Set(pages);
const TASHKENT = 5 * 3600e3;
const dayKey = ms => new Date(ms).toISOString().slice(0, 10);

function deviceName(ua) {
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android"
    : /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "Mac" : /CrOS/.test(ua) ? "ChromeOS" : /Linux/.test(ua) ? "Linux" : "Noma'lum";
  const app = /Telegram/i.test(ua) ? "Telegram" : /Instagram/.test(ua) ? "Instagram" : /Edg/.test(ua) ? "Edge" : /OPR|Opera/.test(ua) ? "Opera"
    : /YaBrowser/.test(ua) ? "Yandex" : /SamsungBrowser/.test(ua) ? "Samsung" : /Firefox|FxiOS/.test(ua) ? "Firefox"
    : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "";
  return { os, app };
}

const didOf = req => {
  const id = (req.headers.get("cookie") || "").match(/(?:^|;\s*)did=([^;]+)/)?.[1];
  return UUID.test(id || "") ? id : "";
};
const countryName = code => { try { return new Intl.DisplayNames(["en"], { type: "region" }).of(code); } catch { return ""; } };
// sinov manzillari (workers.dev) jonli hisobga aralashmaydi
const counter = (env, url) => env.VISITS.get(env.VISITS.idFromName(/^(www\.)?ismat\.online$/.test(url.hostname) ? "live" : "test"));

export async function hit(req, env) {
  const empty = (status, headers) => new Response(null, { status, headers });
  if (req.method !== "POST") return empty(405);
  const url = new URL(req.url), ua = req.headers.get("user-agent") || "";
  try { if (new URL(req.headers.get("origin")).host !== url.host) return empty(403); } catch { return empty(403); }
  if (!ua || BOT.test(ua)) return empty(204);

  let body;
  try { body = JSON.parse((await req.text()).slice(0, 2000)); } catch { return empty(400); }
  const path = String(body?.p || "").replace(/index\.html$/, "");
  if (!known.has(path)) return empty(204);
  let ref = "";
  try { ref = new URL(body.r).host.replace(/^www\./, "").slice(0, 80); } catch {}
  if (ref === url.host.replace(/^www\./, "")) ref = "";

  const id = didOf(req) || crypto.randomUUID();
  const ok = await counter(env, url).add({
    id, path, ref, ...deviceName(ua), ip: req.headers.get("cf-connecting-ip") || "",
    country: req.cf?.country ? countryName(req.cf.country) : "", city: req.cf?.city || ""
  });
  if (!ok) return empty(429);
  const secure = url.protocol === "https:" ? "; Secure" : "";
  return empty(204, { "set-cookie": `did=${id}; Path=/; Max-Age=${400 * 86400}; HttpOnly; SameSite=Lax${secure}` });
}

// Faqat admin sessiyasi tekshirilgandan keyin chaqiriladi
export async function stats(req, env) {
  return Response.json(await counter(env, new URL(req.url)).report(didOf(req)), { headers: { "cache-control": "no-store" } });
}

// Netlify'dagi tarix (stats?raw). Qayta yuborilsa faqat yangi qismi qo'shiladi
export async function load(req, env) {
  if (req.method !== "POST" || req.headers.get("origin") !== new URL(req.url).origin) return new Response(null, { status: 403 });
  const { days, devices } = await req.json();
  return Response.json(await env.VISITS.get(env.VISITS.idFromName("live")).load(days, devices));
}

export class Visits extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.recent = new Map();
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS views (day TEXT, id TEXT, path TEXT, n INTEGER, PRIMARY KEY (day, id, path)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS refs (ref TEXT PRIMARY KEY, n INTEGER) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS devices (id TEXT PRIMARY KEY, first TEXT, last TEXT, ref TEXT, page TEXT, os TEXT, app TEXT, country TEXT, city TEXT) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS loaded (key TEXT PRIMARY KEY, n INTEGER) WITHOUT ROWID;
    `);
  }

  // bitta manzildan daqiqasiga 60 tagacha; IP faqat xotirada, bazaga yozilmaydi
  tooMany(ip) {
    const minute = Math.floor(Date.now() / 60e3);
    if (this.minute !== minute) { this.minute = minute; this.recent.clear(); }
    const n = (this.recent.get(ip) || 0) + 1;
    this.recent.set(ip, n);
    return n > 60;
  }

  add({ id, path, ref, os, app, country, city, ip }) {
    if (this.tooMany(ip)) return false;
    const now = new Date().toISOString(), day = dayKey(Date.now() + TASHKENT);
    this.sql.exec("INSERT INTO views VALUES (?, ?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1", day, id, path);
    if (ref) this.sql.exec("INSERT INTO refs VALUES (?, 1) ON CONFLICT DO UPDATE SET n = n + 1", ref);
    this.sql.exec(`INSERT INTO devices VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET last = excluded.last, page = excluded.page,
      os = excluded.os, app = excluded.app, country = iif(excluded.country = '', country, excluded.country), city = iif(excluded.city = '', city, excluded.city)`,
      id, now, now, ref, path, os, app, country, city);
    return true;
  }

  load(days, devices) {
    const fresh = (key, n) => {
      const had = this.sql.exec("SELECT n FROM loaded WHERE key = ?", key).toArray()[0]?.n || 0;
      if (n > had) this.sql.exec("INSERT INTO loaded VALUES (?, ?) ON CONFLICT DO UPDATE SET n = excluded.n", key, n);
      return Math.max(0, n - had);
    };
    this.ctx.storage.transactionSync(() => {
      for (const d of days) {
        const [day, id] = d.key.split("/");
        for (const path in d.p) {
          const n = fresh(`${d.key}${path}`, d.p[path]);
          if (n) this.sql.exec("INSERT INTO views VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET n = n + excluded.n", day, id, path, n);
        }
        for (const ref in d.r) {
          const n = fresh(`${d.key} ${ref}`, d.r[ref]);
          if (n) this.sql.exec("INSERT INTO refs VALUES (?, ?) ON CONFLICT DO UPDATE SET n = n + excluded.n", ref, n);
        }
      }
      for (const d of devices) this.sql.exec(`INSERT INTO devices VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT DO UPDATE SET first = min(first, excluded.first), last = max(last, excluded.last)`,
        d.key, d.first, d.last, d.ref || "", d.page, d.os, d.app, d.country || "", d.city || "");
    });
    const { all, pages, devices: list } = this.report("");
    return { all, pages, devices: list.length };
  }

  report(me) {
    const all = (q, ...a) => this.sql.exec(q, ...a).toArray();
    const now = Date.now() + TASHKENT, today = dayKey(now), [y, m] = today.split("-").map(Number);
    const group = len => {
      const g = Object.fromEntries(all("SELECT substr(day, 1, ?) k, count(DISTINCT id) u, sum(n) v FROM views GROUP BY k", len).map(r => [r.k, r]));
      return k => g[k] || { k, u: 0, v: 0 };
    };
    const byDay = group(10), byMonth = group(7), byYear = group(4);
    const [total] = all("SELECT count(DISTINCT id) u, coalesce(sum(n), 0) v, coalesce(min(day), ?) since FROM views", today);
    const firstYear = Number(total.since.slice(0, 4));
    return {
      today: byDay(today), month: byMonth(today.slice(0, 7)), year: byYear(String(y)), all: { u: total.u, v: total.v }, since: total.since,
      daily: Array.from({ length: 30 }, (_, i) => byDay(dayKey(now - (29 - i) * 86400e3))),
      monthly: Array.from({ length: 12 }, (_, i) => byMonth(new Date(Date.UTC(y, m - 12 + i, 1)).toISOString().slice(0, 7))),
      yearly: Array.from({ length: y - firstYear + 1 }, (_, i) => byYear(String(firstYear + i))),
      pages: Object.fromEntries(all("SELECT path, sum(n) n FROM views GROUP BY path").map(r => [r.path, r.n])),
      refs: all("SELECT ref, n FROM refs ORDER BY n DESC LIMIT 8").map(r => [r.ref, r.n]),
      devices: all(`SELECT d.*, count(DISTINCT v.day) days, sum(v.n) views FROM devices d JOIN views v ON v.id = d.id
        GROUP BY d.id ORDER BY d.last DESC LIMIT 200`).map(d => ({ ...d, id: d.id.slice(0, 8), me: d.id === me }))
    };
  }
}
