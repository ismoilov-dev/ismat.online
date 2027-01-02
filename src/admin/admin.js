(function () {
  // eski havolalar: /admin/#/collections/...
  if (location.hash.indexOf("#/") === 0) { location.replace("cms/" + location.hash); return; }

  var $ = function (id) { return document.getElementById(id); };
  var months = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
  var stats = null, posts = [], range = "daily", metric = "u";

  function el(tag, text, cls) {
    var n = document.createElement(tag);
    if (text !== undefined) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }
  function fill(box, nodes, empty) {
    box.replaceChildren.apply(box, nodes.length ? nodes : [el(box.tagName === "TBODY" ? "tr" : "li", empty, "empty")]);
  }
  var num = function (n) { return String(n).replace(/\B(?=(\d{3})+$)/g, " "); };
  function label(key, short) {
    var p = key.split("-");
    if (p.length === 1) return key;
    var m = months[p[1] - 1];
    if (p.length === 2) return short ? m.slice(0, 3) : m + " " + p[0];
    return Number(p[2]) + "-" + (short ? m.slice(0, 3) : m);
  }
  function when(iso) {
    var d = new Date(Date.parse(iso) + 5 * 36e5).toISOString(), today = new Date(Date.now() + 5 * 36e5).toISOString();
    var day = d.slice(0, 10) === today.slice(0, 10) ? "bugun" : label(d.slice(0, 10)) + (d.slice(0, 4) === today.slice(0, 4) ? "" : " " + d.slice(0, 4));
    return day + ", " + d.slice(11, 16);
  }

  function route() {
    var view = location.hash.slice(1);
    if (!document.querySelector('[data-panel="' + CSS.escape(view) + '"]')) view = "";
    document.querySelectorAll("[data-panel]").forEach(function (s) { s.hidden = s.dataset.panel !== view; });
    document.querySelectorAll("[data-view]").forEach(function (a) {
      if (a.dataset.view === view) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    scrollTo(0, 0);
  }

  function niceMax(n) {
    if (n <= 4) return 4;
    var p = Math.pow(10, Math.floor(Math.log10(n)));
    return [1, 2, 4, 6, 8, 10].map(function (k) { return k * p; }).find(function (x) { return x >= n; });
  }

  function chart() {
    var rows = stats[range], name = metric === "u" ? "qurilma" : "ko'rish";
    var max = niceMax(Math.max.apply(null, rows.map(function (r) { return r[metric]; })));
    $("chart-title").textContent = (metric === "u" ? "Takrorlanmas qurilmalar, " : "Ochilgan sahifalar, ") +
      { daily: "oxirgi 30 kun", monthly: "oxirgi 12 oy", yearly: "yillar bo'yicha" }[range];
    var plot = $("plot"), tip = $("tip");
    tip.hidden = true;
    plot.replaceChildren();
    [1, .5].forEach(function (f) {
      var g = el("div", undefined, "grid");
      g.style.bottom = f * 100 + "%";
      g.appendChild(el("span", num(max * f)));
      plot.appendChild(g);
    });
    var step = range === "daily" ? 7 : range === "monthly" && innerWidth < 620 ? 2 : 1;
    rows.forEach(function (r, i) {
      var c = el("div", undefined, "col"), bar = el("i");
      c.tabIndex = 0;
      c.setAttribute("role", "img");
      c.setAttribute("aria-label", label(r.k) + ": " + r[metric] + " " + name);
      bar.style.height = r[metric] / max * 100 + "%";
      c.appendChild(bar);
      if ((rows.length - 1 - i) % step === 0) c.appendChild(el("span", label(r.k, true)));
      var show = function () {
        tip.firstChild.textContent = num(r[metric]) + " " + name;
        tip.lastChild.textContent = label(r.k);
        tip.hidden = false;
        var half = tip.offsetWidth / 2, x = plot.offsetLeft + c.offsetLeft + c.offsetWidth / 2;
        tip.style.left = Math.max(half + 6, Math.min(x, tip.parentNode.offsetWidth - half - 6)) + "px";
        tip.style.top = plot.offsetTop + plot.offsetHeight * (1 - r[metric] / max) - 8 + "px";
      };
      c.addEventListener("pointerenter", show);
      c.addEventListener("focus", show);
      c.addEventListener("pointerleave", function () { tip.hidden = true; });
      c.addEventListener("blur", function () { tip.hidden = true; });
      plot.appendChild(c);
    });
    fill($("chart-rows"), rows.slice().reverse().map(function (r) {
      var tr = el("tr");
      tr.append(el("td", label(r.k)), el("td", num(r.u), "num"), el("td", num(r.v), "num"));
      return tr;
    }));
  }

  function rank(rows) {
    return rows.map(function (r) {
      var li = el("li");
      li.append(el("span", r[0]), el("b", num(r[1])));
      return li;
    });
  }

  function renderStats() {
    $("since").textContent = label(stats.since) + " " + stats.since.slice(0, 4) + " dan beri hisoblanadi";
    fill($("totals"), [["Bugun", "today"], ["Shu oy", "month"], ["Shu yil", "year"], ["Jami", "all"]].map(function (t) {
      var d = el("div"), s = stats[t[1]];
      d.append(el("dt", t[0]), el("dd", num(s.u)), el("small", "qurilma, " + num(s.v) + " ko'rish"));
      return d;
    }));
    chart();
    var names = { "/": "Bosh sahifa", "/blog/": "Barcha yozuvlar", "/lab/": "Terminal (olib tashlangan)" };
    posts.forEach(function (p) { names[p.path] = p.title; });
    var pages = Object.keys(stats.pages).map(function (p) { return [names[p] || p, stats.pages[p]]; });
    fill($("top-pages"), rank(pages.sort(function (a, b) { return b[1] - a[1]; }).slice(0, 8)), "Hali tashrif yo'q");
    fill($("top-refs"), rank(stats.refs), "Hali boshqa saytdan kelishmagan");
    $("n-devices").textContent = stats.all.u;
    fill($("device-rows"), stats.devices.map(function (d) {
      var tr = el("tr"), id = el("td");
      id.append(el("code", d.id));
      if (d.me) id.append(el("em", "siz"));
      tr.append(id, el("td", d.os + (d.app ? ", " + d.app : "")), el("td", [d.city, d.country].filter(Boolean).join(", ") || "noma'lum"),
        el("td", when(d.first)), el("td", when(d.last)), el("td", num(d.days), "num"), el("td", num(d.views), "num"));
      return tr;
    }), "Hali tashrif yo'q");
  }

  function renderPosts() {
    var q = $("post-filter").value.trim().toLowerCase();
    fill($("post-list"), posts.filter(function (p) { return (p.title + " " + p.tags.join(" ")).toLowerCase().indexOf(q) > -1; }).map(function (p) {
      var li = el("li"), info = el("div"), h = el("h2"), a = el("a", p.title), meta = el("p"), seen = el("div", undefined, "seen"), acts = el("div", undefined, "acts");
      a.href = "cms/#/collections/blog/entries/" + p.id;
      h.append(a);
      if (p.draft) meta.append(el("span", "Qoralama", "draft"), " · ");
      meta.append(label(p.date) + " " + p.date.slice(0, 4) + " · " + p.minutes + " daqiqa" + (p.tags.length ? " · " + p.tags.join(", ") : ""));
      info.append(h, meta);
      seen.append(el("b", stats ? num(stats.pages[p.path] || 0) : "–"), "ko'rish");
      var edit = el("a", "Tahrirlash", "tool");
      edit.href = a.href;
      acts.append(edit);
      if (!p.draft) { var open = el("a", "Ochish", "tool"); open.href = ".." + p.path; acts.append(open); }
      li.append(info, seen, acts);
      return li;
    }), "Hech narsa topilmadi");
  }

  function segment(id, set) {
    $(id).addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b || !stats) return;
      $(id).querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
      set(b.dataset.v);
      chart();
    });
  }
  segment("range", function (v) { range = v; });
  segment("metric", function (v) { metric = v; });
  $("post-filter").addEventListener("input", renderPosts);
  addEventListener("hashchange", route);
  route();

  fetch("posts.json").then(function (r) { return r.json(); }).then(function (list) {
    posts = list;
    $("n-posts").textContent = list.length;
    renderPosts();
  }).then(function () { return fetch("api/stats"); }).then(function (r) {
    // sessiya tugagan bo'lsa JSON o'rniga kirish sahifasi keladi
    if (r.status === 401 || (r.ok && !/json/.test(r.headers.get("content-type")))) { location.reload(); throw new Error("login"); }
    if (!r.ok) throw new Error("stats " + r.status);
    return r.json();
  }).then(function (s) {
    stats = s;
    renderStats();
    renderPosts();
  }).catch(function (e) {
    if (e.message === "login") return;
    $("notice").textContent = location.hostname === "localhost"
      ? "Statistika faqat saytda ishlaydi, lokal rejimda ko'rinmaydi."
      : "Statistikani yuklab bo'lmadi. Sahifani yangilab ko'ring.";
    $("notice").hidden = false;
  });
})();
