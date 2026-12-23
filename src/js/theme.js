// Theme + UI language. Runs in <head> so the page never flashes the wrong colors or language.
(function () {
  var root = document.documentElement;
  root.classList.add("js");
  var get = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var put = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };

  root.dataset.theme = get("theme") || "light";

  var lang = get("lang");
  if (lang !== "uz" && lang !== "en") lang = (navigator.language || "").indexOf("en") === 0 ? "en" : "uz";
  root.dataset.lang = lang;

  function setTheme(theme, store) {
    root.dataset.theme = theme;
    if (store) put("theme", theme);
  }

  function setLang(next) {
    root.dataset.lang = next;
    put("lang", next);
    document.dispatchEvent(new CustomEvent("sitelang", { detail: next }));
  }

  // CS2 flashbang: a blinding white flash when stepping from the dark into the light.
  function flashbang() {
    var fb = document.querySelector(".flashbang");
    if (!fb) return;
    try { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; } catch (e) {}
    fb.classList.remove("pop");
    void fb.offsetWidth; // force reflow so the animation restarts every time
    fb.classList.add("pop");
    setTimeout(function () { fb.classList.remove("pop"); }, 1400);
  }
  window.flashbang = flashbang;

  document.addEventListener("click", function (e) {
    if (e.target.closest(".theme-toggle")) {
      var next = root.dataset.theme === "dark" ? "light" : "dark";
      if (next === "light") flashbang();
      setTheme(next, true);
    }
    if (e.target.closest(".cs2-note")) flashbang();
    if (e.target.closest(".lang-toggle")) setLang(root.dataset.lang === "en" ? "uz" : "en");
  });
})();
