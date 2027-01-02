import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";
import { demos } from "./templates/demos.mjs";

const SITE = (process.env.SITE_URL || "https://ismat.online").replace(/\/$/, "");
const SRC = "src", OUT = "dist";
const year = new Date().getFullYear();

const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fill = (tpl, vars) => tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? "");
const write = (file, data) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, data); };
const iso = d => d.toISOString().slice(0, 10);
const slugify = s => String(s).toLowerCase().replace(/[ʻʼ'`’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const list = v => (Array.isArray(v) ? v : v ? String(v).split(",") : []).map(x => String(x).trim()).filter(Boolean);
const str = v => (v === undefined || v === null ? "" : String(v).trim());
// "tester.lesson24.uz" kabi protokolsiz havolalarga https:// qo'shadi (aks holda nisbiy yo'l bo'lib 404 beradi)
const link = v => { const s = str(v); return !s || /^(https?:|mailto:|tel:|\/|#)/i.test(s) ? s : `https://${s.replace(/^\/+/, "")}`; };
/** bilingual text: renders both languages, CSS shows the active one */
const bi = (o, tag = "span") => {
  if (!o) return "";
  if (typeof o === "string") return esc(o);
  const uz = str(o.uz), en = str(o.en) || uz;
  return uz === en ? esc(uz) : `<${tag} class="uz">${esc(uz)}</${tag}><${tag} class="en">${esc(en)}</${tag}>`;
};
const T = (uz, en) => `<span class="uz">${uz}</span><span class="en">${en}</span>`;

const MONTHS = {
  uz: ["Yanvar", "Fevral", "Mart", "Aprel", "May", "Iyun", "Iyul", "Avgust", "Sentabr", "Oktabr", "Noyabr", "Dekabr"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
};
const fmtDate = (d, lang = "uz") => `${String(d.getUTCDate()).padStart(2, "0")} ${MONTHS[lang][d.getUTCMonth()]}, ${d.getUTCFullYear()}`;

// ================= data =================
const settings = JSON.parse(fs.readFileSync(`${SRC}/data/profile.json`, "utf8"));
settings.links ||= {};
// "@username" yoki "username" ko'rinishidagi Telegramni https://t.me/username ga aylantiradi
{
  const tg = str(settings.links.telegram);
  settings.links.telegram = !tg ? "" : /^@|^[a-z0-9_]+$/i.test(tg) ? `https://t.me/${tg.replace(/^@/, "")}` : link(tg);
}
for (const k of ["github", "linkedin"]) settings.links[k] = link(settings.links[k]);
settings.now = (settings.now || []).filter(n => str(n?.uz));
settings.stats = (settings.stats || []).filter(x => str(x?.value) && str(x?.uz));
settings.achievements = (settings.achievements || []).filter(a => str(a?.uz));
settings.skills = (settings.skills || []).filter(g => str(g?.group)).map(g => ({ group: str(g.group), items: list(g.items) }));

function loadCollection(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(f => f.endsWith(".md")).map(file => {
    const { data, content } = matter(fs.readFileSync(path.join(dir, file), "utf8"));
    return { file, id: file.replace(/\.md$/, ""), data, content };
  });
}

function addHeadingAnchors(html) {
  const seen = {}, toc = [];
  const out = html.replace(/<h([23])>(.*?)<\/h\1>/g, (_, n, inner) => {
    const text = inner.replace(/<[^>]+>/g, "");
    let id = slugify(text) || "bolim";
    if (seen[id]) id += "-" + ++seen[id]; else seen[id] = 1;
    if (n === "2") toc.push({ id, text });
    return `<h${n} id="${id}"><a class="anchor" href="#${id}" aria-hidden="true">#</a>${inner}</h${n}>`;
  });
  return { html: out, toc };
}

const allPosts = loadCollection("content/blog").map(({ id, data, content }) => {
  const slug = data.slug || id.replace(/^\d{4}-\d{2}-\d{2}-/, "");
  const date = data.date ? new Date(data.date) : new Date();
  const words = content.split(/\s+/).filter(Boolean).length;
  const { html, toc } = addHeadingAnchors(marked.parse(content));
  return {
    id, slug, date, html, toc,
    minutes: Math.max(1, Math.round(words / 200)),
    title: str(data.title) || slug,
    description: str(data.description),
    lang: data.lang === "en" ? "en" : "uz",
    tags: list(data.tags),
    cover: str(data.cover),
    draft: !!data.draft
  };
}).sort((a, b) => b.date - a.date);
const posts = allPosts.filter(p => !p.draft);

const projects = loadCollection("content/projects").map(({ id, data, content }) => ({
  id: slugify(id) || id,
  name: str(data.title) || id,
  year: str(data.year),
  summary: { uz: str(data.summary_uz), en: str(data.summary_en) || str(data.summary_uz) },
  status: { uz: str(data.status), en: str(data.status) },
  stack: list(data.stack),
  url: link(data.url), repo: link(data.repo), docs: link(data.docs),
  cover: str(data.cover),
  demo: demos[str(data.demo)] ? str(data.demo) : "",
  featured: !!data.featured,
  order: Number.isFinite(Number(data.order)) ? Number(data.order) : 10,
  details: content.trim() ? marked.parse(content) : ""
})).sort((a, b) => a.order - b.order || String(b.year).localeCompare(String(a.year)) || a.name.localeCompare(b.name));

const ym = v => {
  const m = str(v).match(/^(\d{4})(?:-(\d{1,2}))?/);
  return m ? { y: +m[1], m: m[2] ? +m[2] - 1 : null, key: m[1] + "-" + String(m[2] || "00").padStart(2, "0") } : null;
};
const fmtYM = (v, lang) => {
  const d = ym(v);
  if (!d) return lang === "en" ? "now" : "hozir";
  return d.m === null ? String(d.y) : `${MONTHS[lang][d.m].slice(0, 3)} ${d.y}`;
};
const experience = loadCollection("content/experience").map(({ data }) => {
  const when = `${fmtYM(data.start, "uz")} — ${fmtYM(data.end, "uz")}`;
  const whenEn = `${fmtYM(data.start, "en")} — ${fmtYM(data.end, "en")}`;
  return {
    id: slugify(str(data.company)),
    start: ym(data.start)?.key || "0000-00",
    when, when_en: whenEn,
    where: str(data.company),
    current: !ym(data.end),
    title: { uz: str(data.role_uz), en: str(data.role_en) || str(data.role_uz) },
    text: { uz: str(data.text_uz), en: str(data.text_en) || str(data.text_uz) }
  };
}).sort((a, b) => b.start.localeCompare(a.start));

const profile = { ...settings, projects, experience };

const tags = {};
for (const p of posts) for (const t of p.tags) (tags[t] ||= []).push(p);

// ================= shared pieces =================
const base = fs.readFileSync("templates/base.html", "utf8");

function page({ out, root, title, description, content, lang = "uz", ogtype = "website", nav = "", bodyclass = "", scripts = "", head = "" }) {
  write(`${OUT}/${out}`, fill(base, {
    root, title: esc(title), description: esc(description), content, lang, ogtype, bodyclass, scripts, head, year,
    name: esc(settings.name),
    url: `${SITE}/${out.replace(/index\.html$/, "")}`,
    nav_blog: nav === "blog" ? ' aria-current="page"' : "",
    nav_work: projects.length ? "" : " hidden",
    nav_exp: experience.length ? "" : " hidden",
    footer_links: footerLinks(root)
  }));
}

const icons = {
  github: '<path fill="currentColor" d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z"/>',
  linkedin: '<path fill="currentColor" d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z"/>',
  telegram: '<path fill="currentColor" d="M21.94 3.6 18.7 19.86c-.24 1.08-.88 1.35-1.78.84l-4.93-3.63-2.38 2.29c-.26.26-.48.48-.99.48l.35-5.02 9.14-8.26c.4-.35-.09-.55-.62-.2L6.2 13.47l-4.86-1.52c-1.06-.33-1.08-1.06.22-1.57L20.55 3.06c.88-.32 1.65.2 1.39 1.54z"/>',
  mail: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M3 5.5h18v13H3z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="m3.5 6 8.5 7 8.5-7"/>',
  rss: '<circle cx="5" cy="19" r="2.2" fill="currentColor"/><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M3 11a10 10 0 0 1 10 10M3 4a17 17 0 0 1 17 17"/>',
  arrow: '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M7 17 17 7M8 7h9v9"/>'
};
const icon = (name, size = 20) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${icons[name]}</svg>`;

const socialList = () => [
  settings.links.github && ["GitHub", settings.links.github, "github"],
  settings.links.linkedin && ["LinkedIn", settings.links.linkedin, "linkedin"],
  settings.links.telegram && ["Telegram", settings.links.telegram, "telegram"],
  settings.email && ["Email", `mailto:${settings.email}`, "mail"]
].filter(Boolean);
const footerLinks = root => [...socialList().filter(s => s[2] !== "mail").map(([l, h]) => `<a href="${esc(h)}" target="_blank" rel="noopener">${l}</a>`),
  `<a href="${root}blog/rss.xml">RSS</a>`].join("");

const postCard = (p, root) => `<a class="post-card" href="${root}blog/${p.slug}/">
    ${p.cover ? `<span class="pc-cover"><img src="${esc(p.cover)}" alt="" loading="lazy"></span>` : ""}
    <span class="pc-meta"><time datetime="${iso(p.date)}">${fmtDate(p.date, p.lang)}</time><span>·</span><span>${p.minutes} ${p.lang === "en" ? "min" : "daq"}</span>${p.lang === "en" ? '<span class="badge">EN</span>' : ""}</span>
    <span class="pc-title">${esc(p.title)}</span>
    ${p.description ? `<span class="pc-desc">${esc(p.description)}</span>` : ""}
    ${p.tags.length ? `<span class="pc-tags">${p.tags.map(t => `<span>#${esc(t)}</span>`).join("")}</span>` : ""}
  </a>`;

const emptyNote = (uz, en) => `<p class="empty">${T(uz, en)}</p>`;

// ================= static files =================
fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(SRC, OUT, { recursive: true });

// ================= home =================
const [first, ...restName] = settings.name.split(" ");
const nameRev = [...restName, first].join(" "); // "Ismoilov Ismat"
const handle = url => { const u = str(url).replace(/\/+$/, ""); return u.slice(u.lastIndexOf("/") + 1); };
const json = o => JSON.stringify(o).replace(/</g, "\\u003c");
const ext = (href, label) => `<a class="act" href="${esc(href)}" target="_blank" rel="noopener">${label} ${icon("arrow", 15)}</a>`;
const glass = (uz, en) => (en && en !== uz ? `<span class="glass uz">${esc(uz)}</span><span class="glass en">${esc(en)}</span>` : `<span class="glass">${esc(uz)}</span>`);

const pills = [
  settings.links.telegram && ["telegram", settings.links.telegram, `@${handle(settings.links.telegram)}`],
  settings.links.github && ["github", settings.links.github, handle(settings.links.github)],
  settings.links.linkedin && ["linkedin", settings.links.linkedin, handle(settings.links.linkedin)]
].filter(Boolean);

const jobs = experience.map(e => `<article class="card job pop" id="${e.id}">
    <p class="when">${T(esc(e.when.replace("—", "–")), esc(e.when_en.replace("—", "–")))}${e.current ? ` <i>${T("hozir shu yerdaman", "current")}</i>` : ""}</p>
    <h3>${esc(e.where)}</h3>
    <p class="role">${bi(e.title)}</p>
    ${e.text.uz ? `<p>${bi(e.text)}</p>` : ""}
  </article>`);

const works = projects.map(p => {
  const actions = [p.url && ext(p.url, esc(p.url.replace(/^https?:\/\//, "").replace(/\/$/, ""))), p.repo && ext(p.repo, "GitHub"), p.docs && ext(p.docs, "Docs")].filter(Boolean).join("");
  const shot = p.cover ? `<img src="${esc(p.cover)}" alt="${esc(p.name)}" width="1280" height="800" loading="lazy">` : "";
  return `<article class="card work pop" id="${p.id}">
    ${p.demo ? demos[p.demo]() : shot && p.url ? `<a class="shot" href="${esc(p.url)}" target="_blank" rel="noopener" tabindex="-1">${shot}</a>` : shot}
    <h3>${esc(p.name)}</h3>
    ${p.summary.uz ? `<p>${bi(p.summary)}</p>` : ""}
    ${p.stack.length ? `<p class="stack">${p.stack.map(esc).join(", ")}</p>` : ""}
    ${actions ? `<div class="acts">${actions}</div>` : ""}
  </article>`;
});

page({
  out: "index.html", root: "", bodyclass: "home",
  title: `${settings.name} · ${settings.role?.uz || ""}`,
  description: settings.bio?.uz || "",
  scripts: `<script src="js/scene.js" defer></script>\n<script src="js/home.js" defer></script>`,
  head: `<link rel="stylesheet" href="css/home.css">
<link rel="preload" as="image" href="img/me/portret.webp" type="image/webp">
<script type="application/ld+json">${json({
    "@context": "https://schema.org", "@type": "Person",
    name: settings.name, alternateName: nameRev, url: SITE + "/", image: `${SITE}/img/me/portret.webp`,
    jobTitle: settings.role?.en || settings.role?.uz,
    description: settings.about?.en || settings.about?.uz || settings.bio?.en,
    address: settings.city ? { "@type": "PostalAddress", addressLocality: settings.city, addressCountry: "UZ" } : undefined,
    email: settings.email ? `mailto:${settings.email}` : undefined,
    sameAs: [settings.links.github, settings.links.linkedin, settings.links.telegram].filter(Boolean),
    worksFor: experience.filter(e => e.current && e.where).map(e => ({ "@type": "Organization", name: e.where }))
  })}</script>`,
  content: `
<div class="scene" aria-hidden="true"><img src="img/me/portret.webp" alt=""><canvas data-depth="img/me/chuqurlik.png"></canvas></div>

<section class="act-top" id="top" data-pose="top">
  <h1 aria-label="${esc(settings.name)}">${settings.name.split(" ").map(w => `<span class="glass">${esc(w)}</span>`).join(" ")}</h1>
  <p class="lead"><span>${bi(settings.role)}</span>${settings.city ? `<span>${T(esc(settings.city), `${esc(settings.city)}, Uzbekistan`)}</span>` : ""}</p>
</section>

<section class="act-about" id="about" data-pose="about">
  <div class="col">
    <p class="say pop">${bi(settings.bio)}</p>
    <div class="card pop"><p>${bi(settings.about)}</p>
      ${settings.now.length ? `<ul class="now">${settings.now.map(n => `<li>${bi(n)}</li>`).join("")}</ul>` : ""}
    </div>
    ${settings.stats.length ? `<dl class="stats">${settings.stats.map(x => `<div><dd><span class="glass">${esc(x.value)}</span></dd><dt>${bi(x)}</dt></div>`).join("")}</dl>` : ""}
  </div>
</section>

${jobs.length ? `<section class="act-path" id="path" data-pose="path">
  <h2>${glass("Tajriba", "Experience")}</h2>
  <div class="col">
  ${jobs.join("\n  ")}
  </div>
</section>` : ""}

${works.length ? `<section class="act-work" id="work" data-pose="work">
  <h2>${glass("Loyihalar", "Projects")}</h2>
  <div class="col">
  ${works.join("\n  ")}
  </div>
</section>` : ""}

${settings.achievements.length || posts.length ? `<section class="act-post" id="post" data-pose="post">
  ${settings.achievements.length ? `<ul class="card results pop" id="result">${settings.achievements.map(a => `<li>${bi(a)}</li>`).join("")}</ul>` : ""}
  ${posts.length ? `<h2>${glass("Yozuvlar", "Writing")}</h2>
  <div class="notes">${posts.slice(0, 4).map(p => `<a class="card note pop" href="blog/${p.slug}/"><time datetime="${iso(p.date)}">${T(fmtDate(p.date, "uz"), fmtDate(p.date, "en"))}</time><b>${esc(p.title)}</b></a>`).join("")}</div>` : ""}
</section>` : ""}

<section class="act-contact" id="contact" data-pose="contact">
  <h2>${glass("Yozing", "Say hi")}</h2>
  <div class="card pop">
    <p>${T("Ish taklifi yoki oddiy savol bo'lsa ham bo'ladi. Odatda bir kun ichida javob beraman.", "Job offers and plain questions are both welcome. I usually reply within a day.")}</p>
    ${settings.email ? `<p class="mail"><a href="mailto:${esc(settings.email)}">${esc(settings.email)}</a><button type="button" class="act" data-copy="${esc(settings.email)}">${T("nusxalash", "copy")}</button></p>` : ""}
    <div class="acts">${pills.map(([ic, href, label]) => `<a class="act" href="${esc(href)}" target="_blank" rel="noopener">${icon(ic, 17)}${esc(label)}</a>`).join("")}</div>
  </div>
</section>`
});

// ================= blog =================
const tagCloud = (root, active) => Object.keys(tags).length ? `<nav class="tags" aria-label="Teglar">
    <a href="${root}blog/"${!active ? ' aria-current="page"' : ""}>${T("Hammasi", "All")} <small>${posts.length}</small></a>
    ${Object.keys(tags).sort().map(t => `<a href="${root}blog/tag/${slugify(t)}/"${active === t ? ' aria-current="page"' : ""}>#${esc(t)} <small>${tags[t].length}</small></a>`).join("\n    ")}
  </nav>` : "";

function archive(items, root) {
  const byYear = {};
  for (const p of items) (byYear[p.date.getUTCFullYear()] ||= []).push(p);
  return Object.keys(byYear).sort((a, b) => b - a).map(y => `
<section class="year-block">
  <h2 class="year-num">${y} <small>${byYear[y].length}</small></h2>
  <div class="post-grid">
    ${byYear[y].map(p => postCard(p, root)).join("\n    ")}
  </div>
</section>`).join("");
}

const blogHead = (root, title, lede, active) => `
<header class="page-hero">
  ${active ? `<p class="crumb"><a href="${root}blog/">← Blog</a></p>` : ""}
  <h1 class="page-title">${title}</h1>
  ${lede ? `<p class="page-lede">${lede}</p>` : ""}
  ${tagCloud(root, active)}
</header>`;

page({
  out: "blog/index.html", root: "../", nav: "blog",
  title: `Blog · ${settings.name}`,
  description: "Backend, AI va dars berish haqida yozganlarim.",
  content: `${blogHead("../", "Blog", T("Backend, AI va dars berish haqida yozganlarim.", "Writing on backends, AI and teaching."))}
<div class="section tight">
${posts.length ? archive(posts, "../") : emptyNote("Hozircha post yo'q. Admin paneldan birinchisini yozing.", "No posts yet.")}
</div>`
});

for (const [t, items] of Object.entries(tags)) {
  page({
    out: `blog/tag/${slugify(t)}/index.html`, root: "../../../", nav: "blog",
    title: `#${t} · Blog · ${settings.name}`,
    description: `${t} tegidagi postlar`,
    content: `${blogHead("../../../", `#${esc(t)}`, "", t)}
<div class="section tight">${archive(items, "../../../")}</div>`
  });
}

posts.forEach((p, i) => {
  const root = "../../";
  const newer = posts[i - 1], older = posts[i + 1];
  const L = (uz, en) => (p.lang === "en" ? en : uz);
  const subscribe = `<aside class="subscribe">
    <h2>${L("Yangi postlarni o'tkazib yubormang", "Don't miss new posts")}</h2>
    <p>${L("Yangi yozuvlar chiqqanda xabar olish uchun obuna bo'ling.", "Subscribe to hear when something new is out.")}</p>
    <p class="sub-links">
      ${settings.links.telegram ? `<a class="btn btn-primary" href="${esc(settings.links.telegram)}" target="_blank" rel="noopener">${icon("telegram", 17)} Telegram</a>` : ""}
      <a class="btn ${settings.links.telegram ? "btn-ghost" : "btn-primary"}" href="${root}blog/rss.xml">${icon("rss", 16)} RSS</a>
    </p>
  </aside>`;
  page({
    out: `blog/${p.slug}/index.html`, root, nav: "blog", lang: p.lang, ogtype: "article", bodyclass: "is-post",
    title: `${p.title} · ${settings.name}`,
    description: p.description,
    content: `
<article class="post">
  <header class="page-hero post-hero">
    <p class="crumb"><a href="${root}blog/">← Blog</a></p>
    <h1 class="page-title">${esc(p.title)}</h1>
    <p class="post-meta">
      <time datetime="${iso(p.date)}">${fmtDate(p.date, p.lang)}</time><span>·</span>
      <span>${p.minutes} ${L("daqiqa o'qish", "min read")}</span>
      ${p.tags.map(t => `<a href="${root}blog/tag/${slugify(t)}/">#${esc(t)}</a>`).join("")}
    </p>
    ${p.description ? `<p class="page-lede">${esc(p.description)}</p>` : ""}
  </header>
  <div class="post-layout">
    <div class="post-main">
      ${p.cover ? `<img class="cover-img" src="${esc(p.cover)}" alt="">` : ""}
      <div class="prose">
${p.html}
      </div>
      ${subscribe}
      <nav class="post-nav">
        ${older ? `<a class="prev" href="${root}blog/${older.slug}/"><small>← ${L("Oldingi", "Previous")}</small><span>${esc(older.title)}</span></a>` : "<span></span>"}
        ${newer ? `<a class="next" href="${root}blog/${newer.slug}/"><small>${L("Keyingi", "Next")} →</small><span>${esc(newer.title)}</span></a>` : `<a class="next" href="${root}blog/"><small>Blog →</small><span>${L("Barcha postlar", "All posts")}</span></a>`}
      </nav>
    </div>
    ${p.toc.length > 1 ? `<aside class="toc">
      <p class="label">${L("Mundarija", "Contents")}</p>
      <ol>${p.toc.map(h => `<li><a href="#${h.id}">${esc(h.text)}</a></li>`).join("")}</ol>
    </aside>` : ""}
  </div>
</article>`
  });
});

// ================= data + feeds =================
write(`${OUT}/data/profile.json`, JSON.stringify(profile, null, 1));

// Cloudflare (Pages yoki Workers Builds): Decap CMS GitHub OAuth'ni o'z endpointimiz orqali ishlatadi (Netlify'da standart yo'l qoladi)
if (process.env.CF_PAGES || process.env.WORKERS_CI) {
  const f = `${OUT}/admin/cms/config.yml`;
  fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace("  branch: main\n", `  branch: main\n  base_url: ${SITE}\n  auth_endpoint: api/auth\n`));
}

write(`${OUT}/posts.json`, JSON.stringify(posts.map(p => ({
  title: p.title, date: iso(p.date), lang: p.lang, url: `blog/${p.slug}/`, description: p.description, tags: p.tags
})), null, 1));

// qidiruv oynasi (/) shu ro'yxatdan qidiradi
write(`${OUT}/search.json`, JSON.stringify([
  ...projects.map(p => ({ kind: "work", uz: p.name, en: p.name, text: `${p.summary.uz} ${p.summary.en} ${p.stack.join(" ")}`, url: `./#${p.id}` })),
  ...experience.map(e => ({ kind: "path", uz: `${e.where}, ${e.title.uz}`, en: `${e.where}, ${e.title.en}`, text: `${e.text.uz} ${e.text.en}`, url: `./#${e.id}` })),
  ...posts.map(p => ({ kind: "post", uz: p.title, en: p.title, text: `${p.description} ${p.tags.join(" ")}`, url: `blog/${p.slug}/` }))
]));

write(`${OUT}/blog/rss.xml`, `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${esc(settings.name)} blog</title><link>${SITE}/blog/</link><description>Backend, AI va o'qitish</description>
<atom:link href="${SITE}/blog/rss.xml" rel="self" type="application/rss+xml"/>
${posts.map(p => `<item><title>${esc(p.title)}</title><link>${SITE}/blog/${p.slug}/</link><guid>${SITE}/blog/${p.slug}/</guid><pubDate>${p.date.toUTCString()}</pubDate><description>${esc(p.description)}</description>${p.tags.map(t => `<category>${esc(t)}</category>`).join("")}</item>`).join("\n")}
</channel></rss>`);

const urls = ["", "blog/", ...posts.map(p => `blog/${p.slug}/`), ...Object.keys(tags).map(t => `blog/tag/${slugify(t)}/`)];
// tashriflar faqat shu sahifalar uchun hisoblanadi
write("netlify/functions/pages.generated.json", JSON.stringify(urls.map(u => `/${u}`)));
write("worker/pages.generated.json", JSON.stringify(urls.map(u => `/${u}`)));
write(`${OUT}/_redirects`, "/lab/* / 301\n");
// admin paneldagi ro'yxat, qoralamalar bilan
write(`${OUT}/admin/posts.json`, JSON.stringify(allPosts.map(p => ({
  id: p.id, title: p.title, date: iso(p.date), lang: p.lang, tags: p.tags, minutes: p.minutes, draft: p.draft, path: `/blog/${p.slug}/`
}))));
write(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `<url><loc>${SITE}/${u}</loc></url>`).join("\n")}
</urlset>`);

// ================= llms.txt =================
// AI yordamchilar (ChatGPT, Claude, Gemini) shu faylni o'qiydi. Ma'lumot admin paneldagi kontentdan avtomatik yig'iladi.
{
  const L = (o, k) => str(o?.[k]) || str(o?.uz);
  const when = e => `${e.when_en}`;
  const projLine = (p, k) => `- **${p.name}**${p.year ? ` (${p.year})` : ""}${p.url ? ` — ${p.url}` : ""}: ${L(p.summary, k)}${p.stack.length ? ` Stack: ${p.stack.join(", ")}.` : ""}`;
  const cur = experience.filter(e => e.current);
  const curText = k => cur.map(e => `${L(e.title, k)} — ${e.where}`).join("; ");
  const links = [
    settings.links.github && `- GitHub: ${settings.links.github}`,
    settings.links.linkedin && `- LinkedIn: ${settings.links.linkedin}`,
    settings.links.telegram && `- Telegram: ${settings.links.telegram}`,
    settings.email && `- Email: ${settings.email}`
  ].filter(Boolean).join("\n");

  const intro = `${settings.name} is a ${L(settings.role, "en")}${settings.city ? ` based in ${settings.city}, Uzbekistan` : ""}.${cur.length ? ` Currently: ${curText("en")}.` : ""}${projects.length ? ` He has built ${projects.map(p => p.name).join(", ")}.` : ""}`;
  const introUz = `${settings.name} — ${L(settings.role, "uz")}${settings.city ? `, ${settings.city}da yashaydi` : ""}.${cur.length ? ` Hozir: ${curText("uz")}.` : ""}${projects.length ? ` Qurgan loyihalari: ${projects.map(p => p.name).join(", ")}.` : ""}`;

  const txt = `# ${settings.name}

> ${intro}

Also written as: ${nameRev} (Uzbek name order).

## Facts
- Name: ${settings.name} (${nameRev})
- Role: ${L(settings.role, "en")} / ${L(settings.role, "uz")}
${settings.city ? `- Location: ${settings.city}, Uzbekistan\n` : ""}- Website: ${SITE}/
${cur.length ? `- Currently: ${curText("en")}\n` : ""}${links}

## Results
${settings.achievements.length ? settings.achievements.map(a => `- ${L(a, "en")}`).join("\n") : "- (not listed)"}

## Experience
(Descriptions are written by Ismat in the first person.)
${experience.map(e => `- ${when(e)}: ${L(e.title, "en")} — ${e.where}. ${L(e.text, "en")}`).join("\n")}

## Projects and startups
${projects.map(p => projLine(p, "en")).join("\n")}

## Pages
- ${SITE}/ — portfolio: work, experience, contact
- ${SITE}/blog/ — blog on backend, AI and teaching
${posts.map(p => `- ${SITE}/blog/${p.slug}/ — ${p.title}`).join("\n")}

## Questions and answers (English)

### Who is ${nameRev}?
${intro}

In his own words: ${L(settings.about, "en")}

### Where does ${first} work?
${cur.length ? curText("en") + "." : "See the experience list above."}

### What has ${first} built?
${projects.map(p => `${p.name}${p.url ? ` (${p.url})` : ""}`).join("; ")}.

### How can I contact ${first}?
${settings.email ? `Email ${settings.email}. ` : ""}${[settings.links.telegram, settings.links.linkedin, settings.links.github].filter(Boolean).join(", ")}.

## Savol-javob (o‘zbekcha)

### ${nameRev} kim?
${introUz}

O‘z so‘zlari bilan: ${L(settings.about, "uz")}

### ${first} qayerda ishlaydi?
${cur.length ? curText("uz") + "." : "Yuqoridagi tajriba ro‘yxatiga qarang."}

### ${first} qanday loyihalar qurgan?
${projects.map(p => `${p.name}${p.url ? ` (${p.url})` : ""}`).join("; ")}.
${settings.achievements.length ? `\n### Natijalari qanday?\n${settings.achievements.map(a => L(a, "uz")).join("; ")}.\n` : ""}
### Qanday bog‘lansa bo‘ladi?
${settings.email ? `Email: ${settings.email}. ` : ""}${[settings.links.telegram, settings.links.linkedin, settings.links.github].filter(Boolean).join(", ")}.
`;
  write(`${OUT}/llms.txt`, txt);
}

write(`${OUT}/robots.txt`, `User-agent: *\nDisallow: /admin/\nSitemap: ${SITE}/sitemap.xml\n`);

console.log(`built: ${posts.length} post, ${projects.length} loyiha, ${experience.length} tajriba, ${Object.keys(tags).length} teg`);
