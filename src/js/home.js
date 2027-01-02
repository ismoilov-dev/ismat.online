// Loyiha kartalaridagi jonli namunalar
(function () {
  var root = document.documentElement;
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var L = function (uz, eng) { return root.dataset.lang === "en" ? eng : uz; };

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
