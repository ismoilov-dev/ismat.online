// Tashrifni yozadi. Har bir brauzer tasodifiy ID oladi (cookie), ism va IP saqlanmaydi.
import { getStore } from "@netlify/blobs";
import { randomUUID } from "node:crypto";
import pages from "./pages.generated.json" with { type: "json" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|curl|python|axios/i;
const known = new Set(pages);

const tashkentDay = () => new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);

function deviceName(ua) {
  const os = /iPhone/.test(ua) ? "iPhone" : /iPad/.test(ua) ? "iPad" : /Android/.test(ua) ? "Android"
    : /Windows/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "Mac" : /CrOS/.test(ua) ? "ChromeOS" : /Linux/.test(ua) ? "Linux" : "Noma'lum";
  const app = /Telegram/i.test(ua) ? "Telegram" : /Instagram/.test(ua) ? "Instagram" : /Edg/.test(ua) ? "Edge" : /OPR|Opera/.test(ua) ? "Opera"
    : /YaBrowser/.test(ua) ? "Yandex" : /SamsungBrowser/.test(ua) ? "Samsung" : /Firefox|FxiOS/.test(ua) ? "Firefox"
    : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "";
  return { os, app };
}

// Bitta qurilma ikki sahifani birdan ochsa, yozuvlar bir-birini o'chirib yubormasin
async function update(store, key, change) {
  for (let i = 0; i < 4; i++) {
    const old = await store.getWithMetadata(key, { type: "json" });
    const res = await store.setJSON(key, change(old?.data), old ? { onlyIfMatch: old.etag } : { onlyIfNew: true });
    if (res.modified) return;
  }
}

export default async (req, context) => {
  const empty = status => new Response(null, { status });
  if (req.method !== "POST") return empty(405);
  const host = new URL(req.url).host;
  const ua = req.headers.get("user-agent") || "";
  try { if (new URL(req.headers.get("origin")).host !== host) return empty(403); } catch { return empty(403); }
  if (!ua || BOT.test(ua)) return empty(204);

  let body;
  try { body = JSON.parse((await req.text()).slice(0, 2000)); } catch { return empty(400); }
  const path = String(body?.p || "").replace(/index\.html$/, "");
  if (!known.has(path)) return empty(204);
  let ref = "";
  try { ref = new URL(body.r).host.replace(/^www\./, "").slice(0, 80); } catch {}
  if (ref === host) ref = "";

  const sent = context.cookies.get("did");
  const id = UUID.test(sent || "") ? sent : randomUUID();
  const now = new Date().toISOString();
  const store = getStore({ name: context.deploy.context === "production" ? "visits" : "visits-test", consistency: "strong" });

  await Promise.all([
    update(store, `day/${tashkentDay()}/${id}`, d => {
      d ||= { v: 0, p: {}, r: {} };
      d.v++;
      d.p[path] = (d.p[path] || 0) + 1;
      if (ref) d.r[ref] = (d.r[ref] || 0) + 1;
      return d;
    }),
    update(store, `device/${id}`, d => ({
      first: now, ref, ...d,
      last: now, views: (d?.views || 0) + 1, page: path, ...deviceName(ua),
      country: context.geo?.country?.name || d?.country || "", city: context.geo?.city || d?.city || ""
    }))
  ]);

  context.cookies.set({ name: "did", value: id, path: "/", maxAge: 400 * 86400, httpOnly: true, sameSite: "Lax", secure: req.url.startsWith("https:") });
  return empty(204);
};

export const config = { path: "/api/hit", rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] } };
