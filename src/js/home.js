(function () {
  var root = document.documentElement;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var en = function () { return root.dataset.lang === "en"; };
  var L = function (uz, eng) { return en() ? eng : uz; };
  var pad = function (n) { return String(n).padStart(2, "0"); };

  // Ko'prik soati. O'zbekiston butun yil UTC+5.
  var cover = $(".cover"), arches = $$(".arch", cover), sun = $(".sun", cover);
  function tick() {
    var d = new Date(Date.now() + 5 * 3600e3), h = d.getUTCHours(), m = d.getUTCMinutes();
    var bits = h.toString(2).padStart(5, "0") + m.toString(2).padStart(6, "0");
    arches.forEach(function (a) { a.classList.toggle("lit", bits[a.dataset.bit] === "1"); });
    cover.dataset.sky = h < 5 || h >= 20 ? "tun" : h < 8 ? "tong" : h < 17 ? "kun" : "shom";
    var day = h >= 6 && h < 19;
    var part = day ? (h - 6 + m / 60) / 13 : ((h + 5) % 24 + m / 60) / 11;
    sun.setAttribute("cx", 230 + part * 580);
    sun.setAttribute("cy", 118 - Math.sin(part * Math.PI) * 78);
    $("time", cover).textContent = pad(h) + ":" + pad(m);
    $("code", cover).textContent = bits.slice(0, 5) + " " + bits.slice(5) + " = " + pad(h) + ":" + pad(m);
  }
  tick();
  setInterval(tick, 5000);
  $(".clock").addEventListener("click", function () {
    var help = $("#clock-help");
    help.hidden = !help.hidden;
    this.setAttribute("aria-expanded", String(!help.hidden));
  });

  // Filtr manzildagi #work, #path, #result, #post bilan bog'langan, shuning uchun havola qilib yuborsa bo'ladi.
  var alias = { experience: "path", results: "result", posts: "post", blog: "post" };
  var kinds = ["work", "path", "result", "post"];
  function show(kind) {
    $$(".feed > *").forEach(function (el) { el.hidden = !!kind && el.dataset.kind !== kind; });
    $$(".filters button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.filter === kind)); });
    $$("[data-nav]").forEach(function (a) {
      var on = a.dataset.nav === kind || (!kind && !a.dataset.nav);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }
  function fromHash() {
    var h = decodeURIComponent(location.hash.slice(1));
    var kind = alias[h] || h;
    if (kinds.indexOf(kind) > -1) {
      show(kind);
      $("#feed").scrollIntoView();
      return;
    }
    show("");
    var target = h && document.getElementById(h);
    if (target) target.scrollIntoView();
  }
  $(".filters").addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    history.replaceState(null, "", b.dataset.filter ? "#" + b.dataset.filter : location.pathname);
    show(b.dataset.filter);
  });
  $$('[data-nav=""]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      history.replaceState(null, "", location.pathname);
      show("");
      window.scrollTo(0, 0);
    });
  });
  addEventListener("hashchange", fromHash);
  if (location.hash) fromHash();

  // Hikoyalar
  var stories = JSON.parse($("#stories-data").textContent);
  var box = $("dialog.story"), at = 0, step = 0, timer = null, started = 0, left = 0;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var pick = function (pair) { return pair ? pair[en() ? 1 : 0] || "" : ""; };

  function run(ms) {
    clearTimeout(timer);
    started = Date.now();
    left = ms;
    if (!still) timer = setTimeout(function () { move(1); }, ms);
  }
  function pause() {
    if (box.classList.contains("paused")) return;
    clearTimeout(timer);
    left = Math.max(400, left - (Date.now() - started));
    box.classList.add("paused");
  }
  function resume() {
    if (!box.classList.contains("paused")) return;
    box.classList.remove("paused");
    run(left);
  }
  function draw() {
    var s = stories[at], sl = s.slides[step], text = pick(sl.text);
    var ms = Math.min(12000, 3200 + (text.length + pick(sl.note).length) * 38);
    box.dataset.art = s.id;
    box.classList.remove("paused");
    box.style.setProperty("--ms", ms + "ms");
    $(".story-bars").innerHTML = s.slides.map(function (_, i) {
      return '<i class="' + (i < step ? "done" : i === step ? "on" : "") + '"></i>';
    }).join("");
    $("header b", box).textContent = pick(s.name);
    $("small", box).textContent = pick(sl.label);
    var p = $("p", box);
    p.textContent = text;
    p.className = text.length > 150 ? "long" : text.length > 60 ? "mid" : "";
    $(".story-body span").textContent = pick(sl.note);
    var link = $(".story-link");
    link.hidden = !sl.href;
    if (sl.href) {
      link.href = sl.href;
      link.target = /^http/.test(sl.href) ? "_blank" : "";
      link.rel = "noopener";
    }
    run(ms);
  }
  function move(by) {
    step += by;
    if (step < 0) { at = Math.max(0, at - 1); step = 0; }
    if (step >= stories[at].slides.length) {
      seen(at);
      at++; step = 0;
      if (at >= stories.length) { at = stories.length - 1; box.close(); return; }
    }
    draw();
  }
  function seen(i) { $('[data-story="' + i + '"]').classList.add("seen"); }
  $(".stories").addEventListener("click", function (e) {
    var b = e.target.closest("[data-story]");
    if (!b) return;
    at = +b.dataset.story; step = 0;
    box.showModal();
    draw();
  });
  box.addEventListener("close", function () { clearTimeout(timer); seen(at); });
  box.addEventListener("click", function (e) { if (e.target === box) box.close(); });
  box.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") move(1);
    if (e.key === "ArrowLeft") move(-1);
  });
  // bosib turilsa to'xtaydi, tez bosilsa varaqlaydi
  [[".story-prev", -1], [".story-next", 1]].forEach(function (pair) {
    var el = $(pair[0]), down = 0;
    el.addEventListener("pointerdown", function () { down = Date.now(); pause(); });
    el.addEventListener("pointercancel", resume);
    el.addEventListener("pointerleave", function () { if (down) { down = 0; resume(); } });
    el.addEventListener("click", function () {
      var held = down && Date.now() - down > 350;
      down = 0;
      if (held) resume(); else move(pair[1]);
    });
  });
  $(".story-close").addEventListener("click", function () { box.close(); });
  $(".story-link").addEventListener("click", function () {
    if (!this.target) box.close(); else pause();
  });

  // Tester: sahifadan chiqib ketishni sezadi. Hech narsa serverga yuborilmaydi.
  var quiz = $('[data-demo="tabwatch"]');
  if (quiz) {
    var exits = 0, goneAt = 0, log = $(".proctor-log", quiz);
    var write = function (uz, eng) {
      if (!log.dataset.used) { log.innerHTML = ""; log.dataset.used = "1"; }
      var li = document.createElement("li");
      li.innerHTML = "<time></time> <span class=uz></span><span class=en></span>";
      $("time", li).textContent = new Date().toTimeString().slice(0, 8);
      $(".uz", li).textContent = uz;
      $(".en", li).textContent = eng;
      log.appendChild(li);
      while (log.children.length > 5) log.removeChild(log.firstChild);
    };
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) { goneAt = Date.now(); return; }
      if (!goneAt) return;
      var sec = Math.max(1, Math.round((Date.now() - goneAt) / 1000));
      goneAt = 0; exits++;
      quiz.classList.add("caught");
      write("sahifadan chiqdi, " + sec + " soniyadan keyin qaytdi", "left the page, came back after " + sec + "s");
    });
    $(".quiz-opts", quiz).addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      var ok = b.dataset.v === "2";
      $$(".quiz-opts button", quiz).forEach(function (x) { x.className = ""; });
      b.className = ok ? "ok" : "no";
      $(".quiz-res", quiz).textContent = !ok
        ? L("Yo'q. range(3) 0 dan boshlanadi.", "No. range(3) starts at 0.")
        : exits
          ? L("To'g'ri. Lekin " + exits + " marta chiqib keldingiz, o'qituvchi buni ko'radi.", "Correct. But you left " + exits + " time(s), and the teacher can see it.")
          : L("To'g'ri, hech qayerga chiqmasdan.", "Correct, and you never left the page.");
      write("javob berdi: " + b.dataset.v, "answered: " + b.dataset.v);
    });
  }

  var att = $('[data-demo="attendance"]');
  if (att) {
    var cells = $$("td button", att);
    var sum = function () {
      var on = cells.filter(function (c) { return c.getAttribute("aria-pressed") === "true"; }).length;
      $(".att-sum b", att).textContent = Math.round(on / cells.length * 100) + "%";
    };
    att.addEventListener("click", function (e) {
      var c = e.target.closest("td button");
      if (!c) return;
      c.setAttribute("aria-pressed", String(c.getAttribute("aria-pressed") !== "true"));
      sum();
    });
    sum();
  }

  $$('[data-demo="map"]').forEach(function (map) {
    map.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      $$("button", map).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    });
  });
})();
