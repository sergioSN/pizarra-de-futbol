// @linked docs/specs/2026-12-05-board-update-design.md
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=new URL('../',import.meta.url),prefix='/pizarra-de-futbol/';
const types={html:'text/html',mjs:'text/javascript',js:'text/javascript',css:'text/css',svg:'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json'};
let release=2;
const v2='b4310096c3e6d5f23fed731bd281d3d98d0e61e0';
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://127.0.0.1').pathname;
  const file=path===prefix?'index.html':path.slice(prefix.length);
  if(!path.startsWith(prefix)||!/^(?:icons\/)?[a-z0-9._-]+$/.test(file))return res.writeHead(404).end();
  try{
    let b=release===2?execFileSync('git',['show',`${v2}:${file}`],{cwd:root,stdio:['ignore','pipe','ignore']}):await readFile(new URL(file,root));
    if(release===4&&file==='sw.js')b=b.toString().replace("prefix+'v3'","prefix+'v4'");
    res.writeHead(200,{'Content-Type':types[file.split('.').at(-1)],'Cache-Control':'no-store'}).end(b);
  }catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=`http://127.0.0.1:${server.address().port}${prefix}`;
const browser=await chromium.launch({...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox']});
const check=p=>p.evaluate(async()=>(await navigator.serviceWorker.ready).update());
const cached=(p,n)=>p.waitForFunction(async n=> (await caches.keys()).some(k=>k.endsWith(':v'+n)) && (await caches.keys()).length===1,n,{timeout:6000});
const offline=async(context,p,flag)=>{await context.setOffline(flag);await p.waitForFunction(f=>navigator.onLine!==f,flag);};
const stored=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('pizarra-de-futbol:v1')));
try{
  const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await c.addInitScript(()=>{
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(window.blockBoardWrites&&key==='pizarra-de-futbol:v1')throw new Error('test storage failure');
      return write.call(this,key,value);
    };
  });
  const p=await c.newPage();
  p.setDefaultTimeout(8000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url);
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await p.locator('#options-panel > summary').click();
  await p.locator('#formation').selectOption('8');
  await p.locator('#apply').click();
  await p.locator('#save-play').click();
  await p.locator('#play-title').fill('Jugada v2');
  await p.getByRole('button',{name:'Guardar',exact:true}).click();
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('pizarra-de-futbol:v1')).plays.length===1);
  const old=await stored(p);
  assert.equal(old.draft.pieces.length,17);
  await p.evaluate(()=>navigator.serviceWorker.addEventListener('controllerchange',()=>{window.didUpgrade=true;},{once:true}));
  release=3;
  await check(p);
  await p.waitForFunction(()=>window.didUpgrade,undefined,{timeout:8000});
  await cached(p,3);
  assert.equal(await p.locator('#update-board').count(),0,'v2 did not have the banner');
  await offline(c,p,true);
  await p.reload();
  await p.locator('#update-board').waitFor({state:'attached'});
  assert.equal(await p.locator('#update-board').isVisible(),false,'no banner on first opening v3');
  assert.deepEqual(await stored(p),old,'v2 draft and library survive offline');
  await offline(c,p,false);

  // The next check is automatic when the browser returns online.
  release=4;
  await p.locator('#options-panel > summary').click();
  await p.locator('#save-play').click();
  assert.equal(await p.locator('#save-dialog').isVisible(),true);
  await offline(c,p,true);
  await offline(c,p,false);
  await p.waitForFunction(async()=> (await caches.keys()).some(k=>k.endsWith(':v4')) && (await caches.keys()).length===1,undefined,{timeout:8000});
  assert.equal(await p.locator('#update-board').isVisible(),false,'does not appear during a dialog');
  await p.locator('#save-dialog').getByRole('button',{name:'Cancelar'}).click();
  const update=p.getByRole('button',{name:'Actualizar pizarra'});
  await update.waitFor();
  assert.equal(await update.isEnabled(),true);
  await p.locator('#options-panel > summary').click();

  await p.locator('[data-mode=arrow]').click();
  await p.locator('#pitch').tap({position:{x:81,y:130}});
  assert.equal(await update.isDisabled(),true,'a half-drawn arrow cannot be interrupted');
  await p.locator('[data-mode=move]').click();
  await p.locator('#pitch').scrollIntoViewIfNeeded();
  const pBox=await p.locator('#pitch').boundingBox();
  await p.mouse.move(pBox.x+100,pBox.y+120);
  await p.mouse.down();
  assert.equal(await update.isDisabled(),true,'gesture active');
  await p.mouse.up();
  assert.equal(await update.isEnabled(),true,'gesture released');

  await p.evaluate(()=>{window.blockBoardWrites=true;window.pageSentinel=1;});
  await p.locator('[data-mode=add]').click();
  await p.locator('#pitch').tap({position:{x:91,y:125}});
  assert.equal(await p.locator('#pieces [role=button]').count(),18);
  await update.click();
  await p.getByText('No se pudo guardar el borrador.',{exact:false}).first().waitFor();
  assert.equal(await p.evaluate(()=>window.pageSentinel),1,'never reload a draft with blocked storage');
  assert.deepEqual(await stored(p),old);

  await p.evaluate(()=>{window.blockBoardWrites=false;});
  await offline(c,p,true);
  await update.click();
  await p.waitForFunction(()=>window.pageSentinel===undefined);
  assert.equal(await p.locator('#update-board').isVisible(),false);
  assert.equal(await p.locator('#pieces [role=button]').count(),18);
  assert.deepEqual((await stored(p)).plays,old.plays);
  assert.deepEqual(errors,[]);
  console.log('PASS v2 → v3 and v3 → v4, justified banner only, blocked during editing, dirty draft and saved plays preserved offline');
}finally{await browser.close();await new Promise(r=>server.close(r));}
