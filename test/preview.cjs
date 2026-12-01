'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const pages = Object.freeze({
  "/": "index.html",
  "/games/1-move-jump": "games/1-move-jump.html",
  "/games/2-coins-score": "games/2-coins-score.html",
  "/games/3-enemies-lives": "games/3-enemies-lives.html",
  "/games/4-platforms-timer": "games/4-platforms-timer.html",
  "/games/5-menu-sounds-win": "games/5-menu-sounds-win.html"
});
const assets = new Set(["css/style.css","js/engine.js","js/game1.js","js/game2.js","js/game3.js","js/game4.js","js/game5.js","js/home.js","js/i18n.js","js/levels.js","js/logic.js","js/ui.js","js/world.js"]);
function resolvePage(pathname) {
  if (Object.hasOwn(pages,pathname)) return pages[pathname];
  if (Object.values(pages).includes(pathname.slice(1))) return pathname.slice(1);
  if (assets.has(pathname.slice(1))) return pathname.slice(1);
  return null;
}
if (require.main === module) http.createServer((req,res)=>{
  const pathname = new URL(req.url,'http://localhost').pathname;
  const file=resolvePage(pathname);
  if (!file) {res.writeHead(404); res.end('Not found'); return;}
  const data=fs.readFileSync(path.join(ROOT,file));
  const type=file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'application/javascript; charset=utf-8';
  res.writeHead(200, {'Content-Type':type}); res.end(data);
}).listen(8000,'127.0.0.1',()=>console.log('Preview: http://localhost:8000'));
module.exports={pages,resolvePage};
