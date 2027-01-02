// Cloudflare Worker: statik sayt (dist/) + /api va /admin yo'llari.
import * as auth from "../functions/api/auth.js";
import * as callback from "../functions/api/callback.js";
import * as admin from "../functions/admin/_middleware.js";
import { hit, stats, load } from "./visits.js";

export { Visits } from "./visits.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url), { pathname } = url;
    // bitta manzil: https://ismat.online
    if (/^(www\.)?ismat\.online$/.test(url.hostname) && (url.protocol === "http:" || url.hostname.startsWith("www."))) {
      url.protocol = "https:";
      url.hostname = "ismat.online";
      return Response.redirect(url.href, 308);
    }
    const next = () => pathname === "/admin/api/stats" ? stats(request, env)
      : pathname === "/admin/api/import" ? load(request, env) : env.ASSETS.fetch(request);

    if (pathname === "/api/hit") return hit(request, env);
    if (pathname === "/api/auth") return auth.onRequestGet({ request, env });
    if (pathname === "/api/callback") return callback.onRequestGet({ request, env });
    if (pathname === "/admin" || pathname.startsWith("/admin/")) return admin.onRequest({ request, env, next });
    return env.ASSETS.fetch(request);
  }
};
