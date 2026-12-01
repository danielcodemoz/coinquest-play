const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pages,resolvePage}=require('./preview.cjs');
const root=path.resolve(__dirname,'..');
for(const [route,file] of Object.entries(pages)){
 assert.equal(resolvePage(route),file);assert.equal(resolvePage('/'+file),file);
 const html=fs.readFileSync(path.join(root,file),'utf8');
 assert(html.includes('<link rel="canonical" href="https://coinquest-play.danielpro.dev'+route+'">'));
 for(const [,href] of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)){
   const to=new URL(href,'https://coinquest-play.danielpro.dev'+route);
   if(to.origin==='https://coinquest-play.danielpro.dev'){
      assert(!to.pathname.endsWith('.html'),'legacy navigation '+href);assert(resolvePage(to.pathname),'broken navigation '+href);
   }
 }
 for(const [,src] of html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+\.(?:js|css))"/g)){
   const to=new URL(src,'https://coinquest-play.danielpro.dev'+route);assert(fs.existsSync(path.join(root,resolvePage(to.pathname))),'broken asset '+src);
 }
}
assert.equal(resolvePage('/unknown'),null);console.log('Friendly and legacy routes, navigation and assets: PASS ('+Object.keys(pages).length+' pages)');
