// Cloudflare Pages (gato-encerrado.pages.dev): Gato encerrado multijugador en la dirección propia del juego.
// - "/" y todo lo demás pasa por un proxy al servidor del multijugador en Render (repo vacan-multijugador, carpeta /gato),
//   incluida la conexión en vivo (Socket.io por WebSocket).
// - /solo/ es la app anterior contra gatos virtuales, en inglés y japonés (すしネコ). Los links con ?lang=en o ?lang=ja
//   (itch.io, posts de X, PDF print & play) van ahí, igual que quien tiene el navegador en japonés.
// Para probar con otro servidor, define la variable ORIGEN en el proyecto de Cloudflare Pages.
const ORIGEN = 'https://vacan-multijugador-1.onrender.com';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/solo') return Response.redirect(`${url.origin}/solo/${url.search}`, 301);
    if (url.pathname.startsWith('/solo/')) return env.ASSETS.fetch(request);
    if (url.pathname === '/' || url.pathname === '/index.html') {
      const lang = url.searchParams.get('lang');
      const nav = (request.headers.get('accept-language') || '').slice(0, 2).toLowerCase();
      if (lang === 'en' || lang === 'ja' || (!lang && !url.searchParams.has('sala') && nav === 'ja')) {
        return Response.redirect(`${url.origin}/solo/?lang=${lang || 'ja'}`, 302);
      }
    }
    // La conexión en vivo, el QR y medir.js (visitas) viven en la raíz del servidor; la página y sus imágenes, en /gato/.
    const p = url.pathname;
    const ruta = p.startsWith('/socket.io/') || p === '/qr.svg' || p === '/medir.js' ? p : '/gato' + p;
    return proxy(request, (env.ORIGEN || ORIGEN) + ruta + url.search, url.origin + '/', (loc) => loc.replace(/^\/gato(\/|$)/, '/'));
  },
};

async function proxy(request, destino, sitio, rehacerLocation) {
  const h = new Headers(request.headers);
  h.set('x-sitio', sitio); // el servidor arma el QR de la sala con esta dirección
  const ip = request.headers.get('cf-connecting-ip');
  if (ip) h.set('x-forwarded-for', ip);
  const init = { method: request.method, headers: h, redirect: 'manual' };
  if (request.method !== 'GET' && request.method !== 'HEAD') init.body = request.body;
  const r = await fetch(destino, init);
  if (r.status === 101) return r; // WebSocket: se devuelve tal cual
  const loc = r.headers.get('location');
  if (!loc || !loc.startsWith('/')) return r;
  const res = new Response(r.body, r);
  res.headers.set('location', rehacerLocation(loc));
  return res;
}
