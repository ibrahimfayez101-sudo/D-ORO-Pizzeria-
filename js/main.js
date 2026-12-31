/* D'ORO Pizzeria - js/main.js */
(function () {
  "use strict";
  var MENU = window.MENU, L = window.L;
  var WA = (window.CONFIG && window.CONFIG.WA_NUMBER) || "";
  var CATS = ["sig", "classic", "know", "sides", "pasta", "sweet", "drinks", "extras"];
  var lang = "ar", cart = {}, type = "del";
  var savedForm = null, toastTimer = null, prevCount = -1, lastFocus = null;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- الحالة والتخزين ---------- */
  try {
    var saved = JSON.parse(localStorage.getItem("doro_cart") || "{}");
    if (saved && typeof saved === "object") cart = saved;
    var sl = localStorage.getItem("doro_lang");
    if (sl === "en" || sl === "ar") lang = sl;
    var sf = JSON.parse(localStorage.getItem("doro_form") || "null");
    if (sf && typeof sf === "object") savedForm = sf;
  } catch (e) {}
  function save() {
    try {
      localStorage.setItem("doro_cart", JSON.stringify(cart));
      localStorage.setItem("doro_lang", lang);
    } catch (e) {}
  }
  function saveForm() {
    try { localStorage.setItem("doro_form", JSON.stringify({ n: $("fn").value, p: $("fp").value, a: $("fa").value, o: $("fo").value, type: type })); } catch (e) {}
  }
  function hideToast() { $("toast").classList.remove("on"); clearTimeout(toastTimer); }
  function showToast(id) {
    var it = byId(id); if (!it) return;
    $("toastMsg").textContent = t("toastAdded") + " " + nm(it);
    $("toast").classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, 2600);
  }

  /* ---------- أدوات مساعدة ---------- */
  function t(k) { return L[lang][k]; }
  function nm(it) { return lang === "ar" ? it.ar : it.en; }
  function ds(it) { return lang === "ar" ? it.ard : it.end; }
  function byId(id) { for (var i = 0; i < MENU.length; i++) if (MENU[i].id === id) return MENU[i]; }
  function qty(id) { return cart[id] || 0; }
  function imgSrc(m) { return m.id === "dominica" ? "assets/img/dominica-sm.webp" : "assets/img/pizzas/" + m.img + ".webp"; }
  function count() { var n = 0; for (var k in cart) n += cart[k]; return n; }
  function total() { var s = 0; for (var k in cart) { var it = byId(k); if (it) s += it.price * cart[k]; } return s; }
  function setQ(id, n) {
    var prev = qty(id);
    if (n <= 0) delete cart[id]; else cart[id] = n;
    save(); refreshControls(); renderCart();
    if (n > prev) showToast(id);
  }

  /* ---------- عناصر الواجهة ---------- */
  function ctl(id) {
    var q = qty(id), it = byId(id), label = it ? nm(it) : "";
    if (!q) return '<button class="add" data-add="' + id + '" aria-label="' + t("add") + " " + label + '">+ ' + t("add") + "</button>";
    return '<span class="q"><button data-dec="' + id + '" aria-label="' + t("dec") + " " + label + '">−</button><b>' + q +
      '</b><button data-inc="' + id + '" aria-label="' + t("inc") + " " + label + '">+</button></span>';
  }
  function price(p) { return '<span class="pr">' + p + " <small>" + t("sr") + "</small></span>"; }

  function renderMenu() {
    var h = "", tabs = "";
    CATS.forEach(function (c) {
      var its = MENU.filter(function (m) { return m.cat === c; });
      tabs += '<button class="tab" data-go="c_' + c + '">' + t("cats")[c] + '<span class="tabN">' + its.length + "</span></button>";
      h += '<div id="c_' + c + '" class="mh" data-catid="' + c + '"><h3>' + t("cats")[c] + "</h3><span>" + t("catsEn")[c] + "</span></div>";
      var withImg = its.filter(function (m) { return m.img; });
      var noImg = its.filter(function (m) { return !m.img; });
      if (withImg.length) {
        h += '<div class="grid" data-catsec="' + c + '">' + withImg.map(function (m) {
          var full = m.id === "dominica" ? ' class="cover"' : "";
          return '<article class="card rv" data-search="' + searchText(m) + '"><div class="im">' +
            (m.tag === "best" ? '<span class="tg">' + t("best") + "</span>" : "") +
            "<img" + full + ' src="' + imgSrc(m) + '" alt="' + nm(m) + '" loading="lazy" width="560" height="560"></div>' +
            '<div class="bd"><h4>' + nm(m) + "</h4><p>" + ds(m) + '</p><div class="ft">' + price(m.price) +
            '<span data-ctl="' + m.id + '">' + ctl(m.id) + "</span></div></div></article>";
        }).join("") + "</div>";
      }
      if (noImg.length) {
        h += '<div class="rows" data-catsec="' + c + '"' + (withImg.length ? ' style="margin-top:22px"' : "") + ">" + noImg.map(function (m) {
          return '<div class="row" data-search="' + searchText(m) + '"><div class="nm"><b>' + nm(m) +
            (m.tag === "dd" ? ' <span class="gold">· ' + t("dd") + "</span>" : "") + "</b>" +
            (ds(m) ? "<span>" + ds(m) + "</span>" : "") + "</div>" + price(m.price) +
            '<span data-ctl="' + m.id + '">' + ctl(m.id) + "</span></div>";
        }).join("") + "</div>";
      }
    });
    $("menuIn").innerHTML = h;
    $("tabsIn").innerHTML = tabs;
    lastCur = -1;
    applySearch();
    observeRv();
  }
  function escAttr(v) { return String(v || "").replace(/"/g, "").replace(/</g, ""); }
  function searchText(m) { return escAttr((nm(m) + " " + (m.ar || "") + " " + (m.en || "") + " " + ds(m) + " " + (m.ard || "") + " " + (m.end || "")).toLowerCase()); }

  /* تحديث أزرار الإضافة فقط (بدون إعادة بناء القائمة، فلا يتحرك التمرير) */
  function refreshControls() {
    var spans = document.querySelectorAll("[data-ctl]");
    for (var i = 0; i < spans.length; i++) spans[i].innerHTML = ctl(spans[i].getAttribute("data-ctl"));
  }

  function renderCart() {
    var n = count(), s = total();
    var ks = Object.keys(cart).filter(function (k) { return byId(k); });
    $("cnt").textContent = n; $("barN").textContent = n;
    if (prevCount >= 0 && n !== prevCount) { var cEl = $("cnt"); cEl.classList.remove("bump"); void cEl.offsetWidth; cEl.classList.add("bump"); }
    prevCount = n;
    $("barT").textContent = s + " " + t("cur"); $("tot").textContent = s + " " + t("cur");
    $("bar").className = "bar" + (n ? " has" : "");
    $("lines").innerHTML = ks.length ? ks.map(function (k) {
      var it = byId(k);
      return '<div class="li"><div class="n">' + nm(it) + "<small>" + it.price + " " + t("cur") + '</small></div>' +
        '<span class="q"><button data-dec="' + k + '" aria-label="-">−</button><b>' + cart[k] +
        '</b><button data-inc="' + k + '" aria-label="+">+</button></span><b>' + it.price * cart[k] + "</b></div>";
    }).join("") : '<div class="mt">' + t("empty") + '<br><button class="btn" type="button" data-go="menu" style="margin-top:14px">' + t("browseMenu") + "</button></div>";
    $("ft").style.display = ks.length ? "flex" : "none";
  }

  function renderStatic() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = t("docTitle");
    var els = document.querySelectorAll("[data-i]");
    for (var i = 0; i < els.length; i++) els[i].textContent = t(els[i].getAttribute("data-i"));
    $("lang").textContent = t("lang");
    $("tDel").textContent = t("delivery"); $("tPick").textContent = t("pickup");
    $("send").textContent = t("send");
    var d = byId("dominica");
    $("domName").textContent = nm(d); $("domDesc").textContent = ds(d);
    $("bdgName").textContent = nm(byId("doro"));
    $("barBtn").setAttribute("aria-label", t("viewCart"));
    var wa = $("waFloat");
    wa.href = "https://wa.me/" + WA + "?text=" + encodeURIComponent(t("waHello"));
    wa.setAttribute("aria-label", t("waLbl"));
    $("searchIn").placeholder = t("searchPh");
    $("searchIn").setAttribute("aria-label", t("searchLbl"));
    $("searchClear").setAttribute("aria-label", t("clearSearch"));
    $("close").setAttribute("aria-label", t("closeCart"));
    $("dr").setAttribute("aria-label", t("yourOrder"));
    $("navBtn").setAttribute("aria-label", $("siteNav").classList.contains("open") ? t("navClose") : t("navOpen"));
    $("noResTx").textContent = t("noRes");
    $("yr").textContent = new Date().getFullYear();
    renderMq();
  }

  function renderAll() { renderStatic(); renderMenu(); refreshControls(); renderCart(); spy(); }

  /* ---------- الشريط المتحرك ---------- */
  function renderMq() {
    var words = t("mqWords"), h = "";
    for (var r = 0; r < 4; r++) words.forEach(function (w) { h += "<span>" + w + "</span>✦"; });
    $("mq").innerHTML = h;
  }

  /* ---------- السلة (فتح وإغلاق) ---------- */
  function openCart(on) {
    var dr = $("dr");
    if (on) lastFocus = document.activeElement;
    dr.classList.toggle("on", on);
    $("ov").classList.toggle("on", on);
    dr.setAttribute("aria-hidden", on ? "false" : "true");
    document.body.style.overflow = on ? "hidden" : "";
    if (on) setTimeout(function () { $("close").focus({ preventScroll: true }); }, 60);
    else if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function toggleNav(on) {
    var nav = $("siteNav"), btn = $("navBtn");
    if (!nav || !btn) return;
    nav.classList.toggle("open", on);
    btn.setAttribute("aria-expanded", on ? "true" : "false");
    btn.setAttribute("aria-label", on ? t("navClose") : t("navOpen"));
    btn.querySelector("span").textContent = on ? "✕" : "☰";
  }
  function setType(x) {
    type = x;
    $("tDel").className = x === "del" ? "on" : "";
    $("tPick").className = x === "pick" ? "on" : "";
    $("addrW").style.display = x === "del" ? "flex" : "none";
    saveForm();
  }
  function flag(msg, id) {
    var f = $(id), e = $("formErr");
    e.textContent = msg; e.hidden = false;
    f.style.borderColor = "#C0392B"; f.setAttribute("aria-invalid", "true"); f.focus();
    setTimeout(function () { f.style.borderColor = ""; f.removeAttribute("aria-invalid"); }, 2500);
  }
  function clearErr() { var e = $("formErr"); if (e) { e.hidden = true; e.textContent = ""; } }

  /* ---------- إرسال الطلب عبر واتساب ---------- */
  function sendOrder() {
    var n = $("fn").value.trim(), p = $("fp").value.trim(), a = $("fa").value.trim(), o = $("fo").value.trim();
    saveForm();
    if (!n) return flag(t("needName"), "fn");
    if (!p) return flag(t("needPhone"), "fp");
    if (p.replace(/\D/g, "").length < 8) return flag(t("needPhoneInvalid"), "fp");
    if (type === "del" && !a) return flag(t("needAddr"), "fa");
    var ks = Object.keys(cart).filter(function (k) { return byId(k); });
    var m = t("msgHead") + "\n\n" + t("msgItems") + ":\n";
    ks.forEach(function (k) {
      var it = byId(k);
      m += "- " + cart[k] + " × " + nm(it) + " = " + it.price * cart[k] + " " + t("cur") + "\n";
    });
    m += "\n" + t("msgTotal") + ": " + total() + " " + t("cur") + "\n" +
      t("msgType") + ": " + (type === "del" ? t("delivery") : t("pickup")) + "\n" +
      t("msgName") + ": " + n + "\n" + t("msgPhone") + ": " + p + "\n";
    if (type === "del") m += t("msgAddr") + ": " + a + "\n";
    if (o) m += t("msgNotes") + ": " + o + "\n";
    clearErr();
    window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(m), "_blank");
  }

  /* ---------- تتبع القسم النشط في شريط التبويبات ----------
     الإصلاح: لا نستخدم scrollIntoView هنا (كان يسحب الصفحة لأعلى أثناء التمرير).
     نحرّك شريط التبويبات الداخلي فقط، وعند تغيّر القسم النشط فقط. */
  var lastCur = -1, ticking = false;
  function spy() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      document.querySelector(".hd").classList.toggle("sc", window.scrollY > 6);
      var navLinks = document.querySelectorAll("#siteNav a[data-sec]"), curSec = "";
      ["best", "menu", "how", "visit"].forEach(function (id) { var sEl = $(id); if (sEl && sEl.getBoundingClientRect().top < 220) curSec = id; });
      for (var j = 0; j < navLinks.length; j++) navLinks[j].classList.toggle("act", navLinks[j].getAttribute("data-sec") === curSec);
      if ($("searchIn").value.trim()) return;
      var cur = 0;
      CATS.forEach(function (c, i) {
        var e = $("c_" + c);
        if (e && e.getBoundingClientRect().top < 180) cur = i;
      });
      if (cur === lastCur) return;
      lastCur = cur;
      var box = $("tabsIn"), tabs = box.children;
      for (var i = 0; i < tabs.length; i++) tabs[i].className = "tab" + (i === cur ? " on" : "");
      var el = tabs[cur];
      if (el) {
        var r = el.getBoundingClientRect(), cr = box.getBoundingClientRect();
        box.scrollLeft += (r.left + r.width / 2) - (cr.left + cr.width / 2);
      }
    });
  }

  /* ---------- البحث في القائمة ---------- */
  function applySearch() {
    var q = $("searchIn").value.trim().toLowerCase(), n = 0, i, j, k;
    $("searchClear").hidden = !q;
    var items = document.querySelectorAll("#menuIn [data-search]");
    for (i = 0; i < items.length; i++) {
      var hit = !q || items[i].getAttribute("data-search").indexOf(q) > -1;
      items[i].style.display = hit ? "" : "none";
      if (hit) n++;
    }
    var secs = document.querySelectorAll("#menuIn [data-catsec]");
    for (j = 0; j < secs.length; j++) {
      var any = false, kids = secs[j].querySelectorAll("[data-search]");
      for (k = 0; k < kids.length; k++) if (kids[k].style.display !== "none") { any = true; break; }
      secs[j].style.display = any ? "" : "none";
    }
    var heads = document.querySelectorAll("#menuIn [data-catid]");
    for (var h2 = 0; h2 < heads.length; h2++) {
      var cat = heads[h2].getAttribute("data-catid"), vis = false;
      for (var m2 = 0; m2 < secs.length; m2++) if (secs[m2].getAttribute("data-catsec") === cat && secs[m2].style.display !== "none") vis = true;
      heads[h2].style.display = vis ? "" : "none";
    }
    $("searchCount").hidden = !q;
    if (q) $("searchCount").textContent = t("found") + ": " + n;
    $("noRes").hidden = !(q && n === 0);
    lastCur = -1;
  }
  function clearSearch(focus) {
    $("searchIn").value = "";
    applySearch();
    if (focus) $("searchIn").focus({ preventScroll: true });
  }

  /* ---------- ظهور العناصر عند التمرير ---------- */
  var rvObs = null;
  function observeRv() {
    var els = document.querySelectorAll(".rv:not(.in)");
    if (!("IntersectionObserver" in window)) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    if (!rvObs) rvObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); rvObs.unobserve(en.target); } });
    }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
    els.forEach(function (e) { rvObs.observe(e); });
  }

  /* ---------- الأحداث ---------- */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    var a = b.getAttribute("data-add"), i = b.getAttribute("data-inc"),
        d = b.getAttribute("data-dec"), g = b.getAttribute("data-go");
    if (a) setQ(a, 1);
    else if (i) setQ(i, qty(i) + 1);
    else if (d) setQ(d, qty(d) - 1);
    else if (g) { if (g === "menu") openCart(false); else clearSearch(false); var el = $(g); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }
  });
  $("lang").onclick = function () { lang = lang === "ar" ? "en" : "ar"; save(); renderAll(); };
  if ($("navBtn")) $("navBtn").onclick = function () {
    toggleNav(!$("siteNav").classList.contains("open"));
  };
  if ($("siteNav")) $("siteNav").addEventListener("click", function (e) {
    if (e.target.closest("a")) toggleNav(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { if ($("dr").classList.contains("on")) openCart(false); else toggleNav(false); }
    if (e.key === "Tab" && $("dr").classList.contains("on")) {
      var f = $("dr").querySelectorAll("button, input, textarea, a[href]"), vis = [];
      for (var i = 0; i < f.length; i++) if (!f[i].disabled && f[i].offsetParent !== null) vis.push(f[i]);
      if (!vis.length) return;
      if (e.shiftKey && document.activeElement === vis[0]) { e.preventDefault(); vis[vis.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === vis[vis.length - 1]) { e.preventDefault(); vis[0].focus(); }
    }
  });
  window.addEventListener("resize", function () {
    if (window.innerWidth > 860) toggleNav(false);
  });
  $("cartBtn").onclick = function () { openCart(true); };
  $("barBtn").onclick = function () { openCart(true); };
  $("close").onclick = function () { openCart(false); };
  $("ov").onclick = function () { openCart(false); };
  $("tDel").onclick = function () { setType("del"); };
  $("tPick").onclick = function () { setType("pick"); };
  $("send").onclick = sendOrder;
  $("toastBtn").onclick = function () { hideToast(); openCart(true); };
  $("searchIn").addEventListener("input", applySearch);
  $("searchClear").onclick = function () { clearSearch(true); };
  $("noResBtn").onclick = function () { clearSearch(true); };
  ["fn", "fp", "fa", "fo"].forEach(function (id) { $(id).addEventListener("input", function () { saveForm(); clearErr(); }); });
  window.addEventListener("scroll", spy, { passive: true });

  if (savedForm) {
    if (savedForm.n) $("fn").value = savedForm.n;
    if (savedForm.p) $("fp").value = savedForm.p;
    if (savedForm.a) $("fa").value = savedForm.a;
    if (savedForm.o) $("fo").value = savedForm.o;
    type = savedForm.type === "pick" ? "pick" : "del";
  }
  setType(type);
  renderAll();
})();
