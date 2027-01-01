#!/usr/bin/env node
// node tools/empire-beta/smoke.mjs <built folder> <folder for pictures> [chromium flags]: the built beta (tools/build-empire-beta.mjs)
// in a real browser. A phone or tablet is refused with none of the game fetched; a computer opens the player's empire
// whatever the address asks, never touches the live game's town, sends feedback, says so when it cannot, asks for it once
// after half an hour, and keeps the empire. (.github/workflows/empire-beta.yml runs it on Windows.) Owner: Interface.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
const [D, shots, ...flags] = process.argv.slice(2);
fs.mkdirSync(shots, { recursive: true });
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.wasm':'application/wasm'};
let broken=()=>false;
const server=http.createServer((q,r)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);
 if(p==='/'){r.setHeader('content-type','text/html');return r.end('<title>LIVE</title>live');}
 if(p.startsWith('/empire'))p=p.slice(7); if(p.endsWith('/')||!p)p='/index.html';
 if(broken(p)){r.statusCode=503;return r.end();}
 const f=path.join(D,p); if(!fs.existsSync(f)){r.statusCode=404;return r.end();}
 r.setHeader('content-type',T[path.extname(f)]||'application/octet-stream'); fs.createReadStream(f).pipe(r);});
await new Promise((r)=>server.listen(0,'127.0.0.1',r));
const base=`http://127.0.0.1:${server.address().port}`;

const real = process.platform === 'win32', SLOW = real ? 420_000 : 120_000;
const b=await chromium.launch({headless:true,args:flags});
const log=(...a)=>console.log(...a);
// 1. A phone and an iPad (which says it is a Mac) are told, and fetch none of the game.
for (const [userAgent, touches] of [['Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1', 5], ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/19.0 Safari/605.1.15', 5]]) {
 const c = await b.newContext({ viewport: { width: 820, height: 700 }, userAgent }), p = await c.newPage(), js = [];
 p.on('request', (r) => r.url().endsWith('.js') && js.push(r.url()));
 await p.addInitScript((n) => Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => n }), touches);
 await p.goto(base + '/empire/');
 await p.waitForTimeout(600);
 assert.match(await p.innerText('.lc-loading'), /only runs on computers/);
 assert.deepEqual(js, []);
 await p.screenshot({ path: shots + '/blocked.png' });
 await c.close();
}
// 2. It plays on this computer, whatever it is.
{const c=await b.newContext({viewport:{width:1440,height:900}});const p=await c.newPage();
 const errs=[],bad=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push('console: '+m.text()));p.on('response',r=>r.status()>=400&&bad.push(r.status()+' '+r.url()));
 p.setDefaultTimeout(real?120_000:30_000);
 let sent=null,ok=false;await p.route('**/i/v0/e/**',r=>{if(!ok)return r.abort();sent=JSON.parse(r.request().postData());return r.fulfill({status:200,body:'{}'});});
 // a live town already in this browser
 await p.goto(base+'/');await p.evaluate(async()=>{localStorage.setItem('little-city.town.v1','NEWER-TOWN');localStorage.setItem('lc:dots','live');await new Promise(r=>{const o=indexedDB.open('little-city',1);o.onupgradeneeded=()=>o.result.createObjectStore('towns',{keyPath:'id'});o.onsuccess=()=>{const t=o.result.transaction('towns','readwrite');t.objectStore('towns').put({id:'a',code:'X',name:'mine'});t.oncomplete=()=>{o.result.close();r();};};});});
 const t0=Date.now();await p.goto(base+'/empire/?opening=0&free=1&debug=1&ready=colossus#t=abc');
 log('address',p.url());
 await p.waitForSelector('[data-ui="menu-button"]',{timeout:SLOW,state:'attached'});await p.waitForFunction(()=>{const l=document.querySelector('.lc-loading');return !l||l.dataset.state==='done'},null,{timeout:SLOW});log('up in',Date.now()-t0,'ms');
 await p.waitForFunction(()=>lcParts.spent().drawn!==null,null,{timeout:SLOW});log('where the time went, s',JSON.stringify(await p.evaluate(()=>lcParts.spent())));
 await p.waitForTimeout(4000);await p.screenshot({path:shots+'/start.png'});
 // out of the opening
 for(let i=0;i<30&&await p.evaluate(()=>!!document.querySelector('.lc-film')||document.documentElement.classList.contains('lc-filming'));i++){const s=p.locator('.lc-film-skip');if(await s.count())await s.first().click({force:true,timeout:1000}).catch(()=>{});await p.waitForTimeout(1000);}
 await p.waitForTimeout(3000);
 for(let i=0;i<6&&!(await p.locator('[data-menu="feedback"]').count());i++){await p.locator('[data-ui="menu-button"]').click({timeout:20000,force:i>2}).catch(()=>{});await p.waitForTimeout(700);}
 await p.screenshot({path:shots+'/menu.png'});
 log('menu:',(await p.locator('[role=menuitem]:visible').allInnerTexts()).join(' | '));
 await p.locator('[data-menu="feedback"]').click();await p.waitForSelector('[data-ui=beta-form]');
 const camera = () => p.evaluate(() => JSON.stringify(window.__lc.view.getCamera()));
 const before = await camera();
 await p.keyboard.type('was we me fhq');
 assert.equal(await p.inputValue('#lc-beta-fun'), 'was we me fhq');
 assert.equal(await camera(), before, 'typing moved the view');
 await p.screenshot({ path: shots + '/form.png' });
 await p.click('[data-ui=beta-send]');
 await p.waitForFunction(() => /ad blocker/.test(document.querySelector('.lc-beta-form small').textContent));
 ok = true;
 await p.click('[data-ui=beta-send]');
 await p.waitForSelector('[data-ui=beta-form]', { state: 'detached' });
 assert.equal(sent.event, 'empire_feedback');
 assert.equal(sent.properties.fun, 'was we me fhq');
 log('sent', JSON.stringify(sent.properties));
 await p.waitForTimeout(3000);

 // The empire is kept; half an hour in, the question comes once.
 const db = (name, store, how) => p.evaluate(([name, store, how]) => new Promise((done, bad) => {
   const o = indexedDB.open(name);
   o.onerror = () => bad(o.error);
   o.onsuccess = () => {
     const s = o.result.transaction(store, 'readwrite').objectStore(store), q = s.getAll();
     q.onsuccess = () => {
       if (how === 'later') for (const r of q.result) if (r.id === 'main') { r.state.play = r.state.empire.played = 1860; s.put(r); }
       s.transaction.oncomplete = () => { o.result.close(); done(JSON.parse(JSON.stringify(q.result.map((r) => ({ id: r.id, code: r.code, play: r.state?.play }))))); };
     };
   };
 }), [name, store, how]);
 await p.goto(base + '/');
 const kept = await db('little-city-lights', 'empires', 'later');
 assert.ok(kept.some((r) => r.id === 'main'), 'the empire was not kept');
 await p.goto(base + '/empire/');
 await p.waitForSelector('.lc-banner', { timeout: SLOW });
 await p.screenshot({ path: shots + '/asked.png' });
 log('asked:', (await p.innerText('.lc-banner')).replace(/\n/g, ' | '));
 await p.locator('.lc-banner button').last().click();
 assert.equal(await p.evaluate(() => localStorage.getItem('lc:empire-beta.asked')), '1');

 // Back to the live game, whose town and choices are as they were.
 await p.locator('[data-ui="menu-button"]').click();
 await p.locator('[data-menu="mode"]').click();
 await p.waitForURL(base + '/');
 assert.equal(await p.evaluate(() => localStorage['little-city.town.v1'] + localStorage['lc:dots']), 'NEWER-TOWNlive');
 assert.deepEqual((await db('little-city', 'towns')).map((r) => r.id + r.code), ['aX']);
 assert.deepEqual(bad, []);
 assert.deepEqual(errs.filter((e) => !/ERR_FAILED/.test(e)), []); // (the send that was stopped)
 await c.close();
}
// 3. A file of the game does not come, twice: the page fetches it again by itself, begins again, and the game opens. One that never
// comes: she is told, with a button.
{const parts=JSON.parse(/var lcParts = (.*);\n/.exec(fs.readFileSync(path.join(D,'index.html'),'utf8'))[1]);
 for(const file of [parts.main,parts.more.find((f)=>/lights-main/.test(f))]){
  const c=await b.newContext({viewport:{width:1440,height:900}}),p=await c.newPage();await p.route('**/i/v0/e/**',r=>r.abort());
  let left=2;broken=(q)=>file.endsWith(q)&&left-->0;
  await p.goto(base+'/');await p.goto(base+'/empire/?opening=0');
  await p.waitForSelector('[data-ui="menu-button"]',{timeout:SLOW,state:'attached'});
  assert.ok(left<=0,file+' was not asked for');log('came through without',file);
  await c.close();
 }
 const d=await b.newContext({viewport:{width:1440,height:900}}),q=await d.newPage();broken=(f)=>parts.main.endsWith(f);
 await q.goto(base+'/empire/');await q.waitForSelector('.lc-loading[data-state="failed"] button',{timeout:SLOW});
 await q.screenshot({path:shots+'/lost.png'});log('told:',(await q.innerText('.lc-loading')).replace(/\n/g,' | '));
 broken=()=>false;await q.click('.lc-loading button');await q.waitForSelector('[data-ui="menu-button"]',{timeout:SLOW,state:'attached'});
 await d.close();
}
// 4. What she has is kept: a second visit opens with none of the game's files to be had from the site, and nothing outside /empire/ is the keeper's.
{const c=await b.newContext({viewport:{width:1440,height:900}}),p=await c.newPage();
 const up=()=>p.waitForSelector('[data-ui="menu-button"]',{timeout:SLOW,state:'attached'});
 await p.goto(base+'/empire/?opening=0');await up();
 const all=JSON.parse(/var lcParts = (.*);\n/.exec(fs.readFileSync(path.join(D,'index.html'),'utf8'))[1]),need=[...all.preload,all.main,...all.more,...all.langs.en,all.world];
 // (All the page has asked for so far, its styles and workers too.)
 const kept=()=>p.evaluate(async(n)=>{const s=await caches.open('empire:files'),had=performance.getEntriesByType('resource').map((r)=>new URL(r.name).pathname).filter((f)=>f.startsWith('/empire/assets/'));const all=[...new Set([...n,...had])],got=await Promise.all(all.map((f)=>s.match(f)));return all.filter((f,i)=>!got[i]);},need);
 for(const till=Date.now()+SLOW;;await p.waitForTimeout(1000)){const not=await kept();if(!not.length)break;assert.ok(Date.now()<till,'not kept: '+not.join(' '));}
 const asked=[];broken=(f)=>/\/assets\//.test(f)&&asked.push(f)>0;
 await p.reload();await up();await p.waitForFunction(()=>lcParts.spent().drawn!==null,null,{timeout:SLOW});
 const late=asked.filter((f)=>need.some((n)=>n.endsWith(f)));
 assert.deepEqual(late,[]);log('a second visit, no file to be had:',JSON.stringify(await p.evaluate(()=>lcParts.spent())),'others asked for',asked.length);
 broken=()=>false;await p.goto(base+'/');assert.equal(await p.evaluate(()=>navigator.serviceWorker.controller),null);
 await c.close();
}
await b.close();
server.close();
log('the beta holds');
