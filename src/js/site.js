// Copy buttons, contents highlight, search window.
(function () {
  document.querySelectorAll(".prose pre").forEach(function (pre) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "copy";
    btn.textContent = "copy";
    btn.addEventListener("click", function () {
      var code = pre.querySelector("code") || pre;
      navigator.clipboard.writeText(code.innerText).then(function () {
        btn.textContent = "copied";
        setTimeout(function () { btn.textContent = "copy"; }, 1400);
      });
    });
    pre.appendChild(btn);
  });

  // highlight the current section in the post's table of contents
  var tocLinks = document.querySelectorAll(".toc a");
  if (tocLinks.length && "IntersectionObserver" in window) {
    var byId = {};
    tocLinks.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        tocLinks.forEach(function (a) { a.classList.remove("active"); });
        if (byId[e.target.id]) byId[e.target.id].classList.add("active");
      });
    }, { rootMargin: "-20% 0px -70% 0px" });
    Object.keys(byId).forEach(function (id) { var h = document.getElementById(id); if (h) spy.observe(h); });
  }

  var en = function () { return document.documentElement.dataset.lang === "en"; };
  var toast = document.querySelector(".toast"), hide;
  function copy(text) {
    navigator.clipboard.writeText(text).then(function () {
      toast.textContent = en() ? "Copied" : "Nusxalandi";
      toast.classList.add("on");
      clearTimeout(hide);
      hide = setTimeout(function () { toast.classList.remove("on"); }, 1600);
    });
  }
  document.addEventListener("click", function (e) {
    var c = e.target.closest("[data-copy]");
    if (c) copy(c.dataset.copy);
  });

  var burger = document.querySelector(".menu-open"), menu = document.getElementById("menu");
  function toggle(open) { menu.classList.toggle("open", open); burger.setAttribute("aria-expanded", String(open)); }
  burger.addEventListener("click", function () { toggle(!menu.classList.contains("open")); });
  document.addEventListener("click", function (e) { if (!e.target.closest(".menu-open") && (e.target.closest("#menu a") || !e.target.closest("#menu"))) toggle(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") toggle(false); });

  var finder = document.querySelector(".finder"), input = finder.querySelector("input"), out = finder.querySelector("ul");
  var index = null, sel = 0, hits = [];
  var kind = { work: ["loyiha", "project"], path: ["ish joyi", "job"], post: ["yozuv", "writing"], page: ["sahifa", "page"] };
  var pages = [
    { kind: "page", uz: "Barcha yozuvlar", en: "All writing", text: "blog", url: "blog/" },
    { kind: "page", uz: "Bog'lanish", en: "Contact", text: "email telegram aloqa", url: "./#contact" }
  ];
  var norm = function (s) { return s.toLowerCase().replace(/[\u2018\u2019\u02bb\u02bc`']/g, ""); };
  function list() {
    var words = norm(input.value).split(/\s+/).filter(Boolean);
    hits = (index || []).concat(pages).filter(function (x) {
      var hay = norm(x.uz + " " + x.en + " " + x.text);
      return words.every(function (w) { return hay.indexOf(w) > -1; });
    }).slice(0, 9);
    sel = 0;
    out.innerHTML = "";
    hits.forEach(function (x, i) {
      var li = document.createElement("li"), a = document.createElement("a"), k = document.createElement("small");
      a.href = finder.dataset.root + x.url;
      a.textContent = en() ? x.en : x.uz;
      k.textContent = kind[x.kind][en() ? 1 : 0];
      a.appendChild(k);
      a.className = i ? "" : "sel";
      li.appendChild(a);
      out.appendChild(li);
    });
    if (!hits.length) out.innerHTML = "<li>" + (en() ? "Nothing found" : "Hech narsa topilmadi") + "</li>";
  }
  function open() {
    if (finder.open) return;
    input.value = "";
    input.placeholder = en() ? "Project, job, topic..." : "Loyiha, ish joyi, mavzu...";
    finder.showModal();
    list();
    if (!index) fetch(finder.dataset.root + "search.json").then(function (r) { return r.json(); }).then(function (d) { index = d; list(); }).catch(function () {});
  }
  document.querySelector(".search-open").addEventListener("click", open);
  document.addEventListener("keydown", function (e) {
    if (e.key === "/" && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && !document.querySelector("dialog[open]")) { e.preventDefault(); open(); }
  });
  input.addEventListener("input", list);
  input.addEventListener("keydown", function (e) {
    var links = out.querySelectorAll("a");
    if (!links.length) return;
    if (e.key === "Enter") { e.preventDefault(); links[sel].click(); return; }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    links[sel].className = "";
    sel = (sel + (e.key === "ArrowDown" ? 1 : links.length - 1)) % links.length;
    links[sel].className = "sel";
    links[sel].scrollIntoView({ block: "nearest" });
  });
  finder.addEventListener("click", function (e) { if (e.target === finder || e.target.closest("a")) finder.close(); });
})();

// Tashrif hisobi: admin paneldagi statistika uchun
if (location.hostname !== "localhost") {
  fetch("/api/hit", {
    method: "POST", keepalive: true,
    body: JSON.stringify({ p: location.pathname, r: document.referrer })
  }).catch(function () {});
}
