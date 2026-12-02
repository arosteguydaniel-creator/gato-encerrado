/* medir.js · Visitas y píxeles de La Vaca del Tablero
 *
 * Qué hace:
 *  - Cloudflare Web Analytics: cuenta visitas sin cookies (no necesita permiso). Se activa con CF_TOKEN.
 *  - Píxel de Meta (Instagram/Facebook) y píxel de TikTok: para medir anuncios y armar públicos.
 *    Usan cookies, así que solo se cargan si la persona acepta en el aviso de abajo (Ley 21.719).
 *  - Mientras un ID esté vacío, esa parte no hace nada (y si no hay píxeles, no aparece el aviso).
 *
 * Para eventos propios: window.vacaEvento("Nombre", { value: 1000, currency: "CLP" })
 */
(function () {
  var CF_TOKEN = "e867444131004c77ab520c89c282b290";      // Cloudflare › Analytics & Logs › Web Analytics › token del sitio
  var META_PIXEL = "3741048475982923";    // Meta Events Manager › Orígenes de datos › ID del píxel (solo números)
  var TIKTOK_PIXEL = "DC7M5EBC77U703IH27IG";  // TikTok Ads Manager › Herramientas › Eventos › ID del píxel

  var q = location.search;
  // En la pantalla proyectada y en el panel de admin no medimos ni mostramos avisos
  if (/[?&]pantalla\b/.test(q) || /\/admin/.test(location.pathname)) { window.vacaEvento = function () {}; return; }

  function add(src, attrs) {
    var s = document.createElement("script"); s.async = true; s.src = src;
    for (var k in attrs || {}) s.setAttribute(k, attrs[k]);
    (document.head || document.documentElement).appendChild(s);
  }

  // 1) Visitas (sin cookies)
  if (CF_TOKEN) add("https://static.cloudflareinsights.com/beacon.min.js", { defer: "", "data-cf-beacon": JSON.stringify({ token: CF_TOKEN }) });

  // 2) Píxeles (con permiso)
  var cola = [], listo = false;
  window.vacaEvento = function (nombre, datos) { if (listo) enviar(nombre, datos); else cola.push([nombre, datos]); };
  // Nombres de TikTok cuando son distintos a los de Meta
  var TT = { Purchase: "CompletePayment", Lead: "SubmitForm" };
  var META_STD = /^(AddToCart|InitiateCheckout|Purchase|ViewContent|Lead|Contact|Search|CompleteRegistration)$/;
  function enviar(nombre, datos) {
    try {
      if (window.fbq) window.fbq(META_STD.test(nombre) ? "track" : "trackCustom", nombre, datos || {});
      if (window.ttq) window.ttq.track(TT[nombre] || nombre, datos || {});
    } catch (e) {}
  }
  function cargarPixeles() {
    if (META_PIXEL) {
      !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s) }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
      window.fbq("init", META_PIXEL); window.fbq("track", "PageView");
    }
    if (TIKTOK_PIXEL) {
      !function (w, d, t) { w.TiktokAnalyticsObject = t; var ttq = w[t] = w[t] || []; ttq.methods = ["page", "track", "identify", "instances", "debug", "on", "off", "once", "ready", "alias", "group", "enableCookie", "disableCookie", "holdConsent", "revokeConsent", "grantConsent"]; ttq.setAndDefer = function (t, e) { t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))) } }; for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]); ttq.instance = function (t) { for (var e = ttq._i[t] || [], n = 0; n < ttq.methods.length; n++) ttq.setAndDefer(e, ttq.methods[n]); return e }; ttq.load = function (e, n) { var r = "https://analytics.tiktok.com/i18n/pixel/events.js"; ttq._i = ttq._i || {}; ttq._i[e] = []; ttq._i[e]._u = r; ttq._t = ttq._t || {}; ttq._t[e] = +new Date; ttq._o = ttq._o || {}; ttq._o[e] = n || {}; var o = d.createElement("script"); o.type = "text/javascript"; o.async = !0; o.src = r + "?sdkid=" + e + "&lib=" + t; var a = d.getElementsByTagName("script")[0]; a.parentNode.insertBefore(o, a) }; ttq.load(TIKTOK_PIXEL); ttq.page() }(window, document, "ttq");
    }
    listo = true; cola.splice(0).forEach(function (c) { enviar(c[0], c[1]); });
  }
  // Clics que interesan: ir a la tienda y abrir un juego digital
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]"); if (!a) return;
    var h = a.href;
    if (/lavacadeltablero/.test(h) && !/lavacadeltablero/.test(location.hostname)) window.vacaEvento("IrATienda", { url: h });
    else if (/quieneselmasvacan|gato-encerrado|onrender\.com/.test(h) && h.indexOf(location.host) < 0) window.vacaEvento("AbrirJuegoDigital", { url: h });
  }, true);
  if (!META_PIXEL && !TIKTOK_PIXEL) return;

  var KEY = "vaca-cookies", ok = null;
  try { ok = localStorage.getItem(KEY); } catch (e) {}
  if (ok === "si") { cargarPixeles(); }
  else if (ok !== "no") {
    var aviso = function () {
      var b = document.createElement("div");
      b.setAttribute("role", "region"); b.setAttribute("aria-label", "Aviso de cookies");
      b.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:2147483000;max-width:520px;margin:0 auto;background:#fff;color:#222;border-radius:14px;box-shadow:0 6px 24px rgba(0,0,0,.25);padding:12px 14px;font:14px/1.4 system-ui,sans-serif;display:flex;gap:10px;align-items:center;flex-wrap:wrap";
      b.innerHTML = '<span style="flex:1 1 220px">🐄 Usamos cookies para saber qué publicaciones te trajeron hasta aquí y mejorar nuestros anuncios. ¿Nos dejas?</span>' +
        '<button type="button" data-c="no" style="border:1px solid #bbb;background:#fff;color:#222;border-radius:999px;padding:7px 12px;font:inherit;cursor:pointer">No, gracias</button>' +
        '<button type="button" data-c="si" style="border:0;background:#222;color:#fff;border-radius:999px;padding:7px 14px;font:inherit;font-weight:600;cursor:pointer">Aceptar</button>';
      b.addEventListener("click", function (e) {
        var v = e.target.getAttribute && e.target.getAttribute("data-c"); if (!v) return;
        try { localStorage.setItem(KEY, v); } catch (er) {}
        b.remove(); if (v === "si") cargarPixeles();
      });
      document.body.appendChild(b);
    };
    if (document.body) aviso(); else document.addEventListener("DOMContentLoaded", aviso);
  }
})();
