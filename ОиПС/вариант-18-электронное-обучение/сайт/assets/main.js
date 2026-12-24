/* Скрипты сайта: меню, формы, цели, счётчики, A/B-тест, поиск */
(function () {
  "use strict";
  var cfg = window.SITE || {};
  var root = document.querySelector('link[rel="stylesheet"]').getAttribute("href").replace("assets/style.css", "");
  function $(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }

  /* Просмотр сайта прямо из папки, без сервера: открываем index.html */
  if (location.protocol === "file:") {
    $("a[href]").forEach(function (a) {
      var h = a.getAttribute("href");
      if (/^[a-z]+:|^#|^\/\//i.test(h)) return;
      var m = h.match(/^([^?#]*)(.*)$/);
      if (/\/$/.test(m[1]) || m[1] === "." || m[1] === "..") a.setAttribute("href", m[1].replace(/\/?$/, "/") + "index.html" + m[2]);
    });
    $("form[action]").forEach(function (f) { var a = f.getAttribute("action"); if (/\/$/.test(a)) f.setAttribute("action", a + "index.html"); });
  }

  /* Мобильное меню */
  var burger = document.querySelector(".burger"), nav = document.querySelector(".nav");
  if (burger) burger.addEventListener("click", function () {
    var open = nav.classList.toggle("is-open");
    burger.setAttribute("aria-expanded", open);
  });

  /* A/B-тест главной страницы: вариант закрепляется за посетителем */
  var ab = (location.search.match(/[?&]ab=([AB])/) || [])[1] || store("ab_hero") || (Math.random() < 0.5 ? "A" : "B");
  store("ab_hero", ab);
  $("[data-ab-b]").forEach(function (el) { if (ab === "B") el.textContent = el.getAttribute("data-ab-b"); });
  document.documentElement.setAttribute("data-ab", ab);

  /* Счётчики подключаются после согласия на cookie */
  var loaded = false;
  function loadCounters() {
    if (loaded) return; loaded = true;
    if (cfg.metrikaId) {
      (function (m, e, t, r, i, k, a) { m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); }; m[i].l = 1 * new Date(); k = e.createElement(t); a = e.getElementsByTagName(t)[0]; k.async = 1; k.src = r; a.parentNode.insertBefore(k, a); })(window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");
      window.ym(cfg.metrikaId, "init", { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: true, ecommerce: "dataLayer" });
      window.ym(cfg.metrikaId, "params", { ab_hero: ab });
    }
    if (cfg.ga4Id || cfg.googleAdsId) {
      var s = document.createElement("script"); s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + (cfg.ga4Id || cfg.googleAdsId); document.head.appendChild(s);
      window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      if (cfg.ga4Id) window.gtag("config", cfg.ga4Id, { ab_hero: ab });
      if (cfg.googleAdsId) window.gtag("config", cfg.googleAdsId);
    }
  }
  function goal(name, params) {
    if (cfg.metrikaId && window.ym) window.ym(cfg.metrikaId, "reachGoal", name, params);
    if (cfg.ga4Id && window.gtag) window.gtag("event", name, params);
    window.SITE_GOALS = (window.SITE_GOALS || []).concat([{ goal: name, params: params || {} }]);
    if (window.console) console.info("[цель]", name, params || "");
  }

  /* Согласие на cookie */
  var c = document.querySelector(".cookie");
  if (store("cookie_ok") === "yes") loadCounters();
  else if (c && store("cookie_ok") !== "no") {
    c.hidden = false;
    c.addEventListener("click", function (e) {
      var v = e.target.getAttribute("data-cookie"); if (!v) return;
      store("cookie_ok", v); c.hidden = true; if (v === "yes") loadCounters();
    });
  }

  /* Цели: клики по телефону, почте, кнопкам и репостам */
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a,button") : null; if (!a) return;
    var h = a.getAttribute("href") || "";
    if (/^tel:/.test(h)) goal("phone_click");
    else if (/^mailto:/.test(h)) goal("email_click");
    else if (a.dataset.goal === "share") goal("share_click", { network: a.dataset.net });
    else if (a.dataset.goal) goal(a.dataset.goal, { ab: ab });
    if (a.dataset.copy) {
      var done = function () { a.textContent = "Ссылка скопирована"; goal("share_click", { network: "copy" }); };
      if (navigator.clipboard) navigator.clipboard.writeText(a.dataset.copy).then(done, done); else done();
    }
  });

  /* Форма заявки: проверка полей и цель lead_form */
  $("form[data-lead]").forEach(function (f) {
    f.addEventListener("submit", function (e) {
      e.preventDefault(); var ok = true;
      $("[data-check]", f).forEach(function (i) {
        var v = i.type === "checkbox" ? i.checked : i.value.trim(), t = i.getAttribute("data-check"), bad = !v;
        if (!bad && t === "contact") bad = !(/^\+?[\d\s()\-]{9,20}$/.test(v) || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v));
        if (!bad && t === "name") bad = v.length < 2;
        var box = i.closest(".field"); box.classList.toggle("is-bad", bad); i.setAttribute("aria-invalid", bad);
        if (bad && ok) { i.focus(); ok = false; }
      });
      if (!ok) return;
      goal("lead_form", { page: location.pathname, ab: ab });
      f.hidden = true; var d = f.parentNode.querySelector(".lead__done"); d.hidden = false; d.focus();
    });
  });

  /* Поиск по сайту */
  var box = document.querySelector("[data-search]");
  if (box) {
    var q = decodeURIComponent((location.search.match(/[?&]q=([^&]*)/) || ["", ""])[1].replace(/\+/g, " ")).trim();
    var inp = document.querySelector(".search-page input[name=q]"); inp.value = q;
    var s = document.createElement("script"); s.src = root + "assets/search.js";
    s.onload = function () {
      if (!q) { box.textContent = "Введите слово или фразу."; return; }
      var words = q.toLowerCase().split(/\s+/).map(function (w) { return w.length > 5 ? w.slice(0, -2) : w; });
      var res = window.SEARCH_INDEX.map(function (p) {
        var t = p.t.toLowerCase(), b = (p.d + " " + p.b).toLowerCase(), n = 0;
        words.forEach(function (w) { if (t.indexOf(w) > -1) n += 5; if (b.indexOf(w) > -1) n += 1; });
        return { p: p, n: n };
      }).filter(function (x) { return x.n > 0; }).sort(function (a, b) { return b.n - a.n; });
      box.innerHTML = "";
      var h = document.createElement("p"); h.className = "muted"; h.textContent = res.length ? "Найдено страниц: " + res.length : "Ничего не нашлось. Попробуйте другое слово."; box.appendChild(h);
      res.forEach(function (x) {
        var d = document.createElement("article"), a = document.createElement("a"), t = document.createElement("p");
        a.href = root + x.p.u + (location.protocol === "file:" ? "index.html" : ""); a.textContent = x.p.t; t.textContent = x.p.d; d.className = "found"; d.appendChild(a); d.appendChild(t); box.appendChild(d);
      });
    };
    document.head.appendChild(s);
  }
})();
