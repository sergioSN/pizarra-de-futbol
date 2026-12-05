// @linked docs/specs/2026-12-05-ipad-legacy-design.md
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const prefix='/pizarra-de-futbol/', root=new URL('../',import.meta.url);
const types={html:'text/html',mjs:'text/javascript',js:'text/javascript',css:'text/css',svg:'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json'};
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  const file=path===prefix?'index.html':path.slice(prefix.length);
  if(!path.startsWith(prefix)||!/^(?:icons\/)?[a-z0-9._-]+$/.test(file))return res.writeHead(404).end();
  try{const b=await readFile(new URL(file,root));res.writeHead(200,{'Content-Type':types[file.split('.').at(-1)],'Cache-Control':'no-store'}).end(b);}catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=process.env.BOARD_URL||`http://127.0.0.1:${server.address().port}${prefix}`;
const browser=await chromium.launch({...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),...(process.env.BOARD_URL?{proxy:{server:process.env.HTTPS_PROXY}}:{}),args:['--no-sandbox',...(process.env.BOARD_URL?['--ignore-certificate-errors']:[])]});
const key='pizarra-de-futbol:ipad:v1', modernKey='pizarra-de-futbol:v1';
try {
  const c=await browser.newContext({viewport:{width:768,height:900},hasTouch:true,isMobile:true});
  const p=await c.newPage(), errors=[], foreign=[];
  p.setDefaultTimeout(8000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(!r.url().startsWith(url))foreign.push(r.url());});
  await p.addInitScript(()=>{
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(window.denySave&&k==='pizarra-de-futbol:ipad:v1')throw Error('disabled storage');
      return write.call(this,k,v);
    };
  });
  const button=(name)=>p.getByRole('button',{name,exact:true});
  const read=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  await p.goto(url+'ipad.html');
  await p.getByRole('heading',{name:'Pizarra de fútbol',exact:true}).waitFor();
  assert.equal(await p.locator('#pieces [data-piece]').count(),17);
  for (const [width,height] of [[768,900],[1024,680]]) {
    await p.setViewportSize({width,height});
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    const size=await button('Mover').boundingBox();
    assert.ok(size.height>=44 && size.width>=44);
    const field=await p.locator('#pitch').boundingBox();
    assert.ok(field.y+field.height<=height);
  }
  const pitch=p.locator('#pitch');
  const box=await pitch.boundingBox();
  const xy=(x,y)=>({x:Math.round(box.x+x*box.width/480),y:Math.round(box.y+y*box.height/660)});
  const tap=(x,y)=>{const a=xy(x,y);return p.touchscreen.tap(a.x,a.y);};
  // Synthetic Touch Events exercise the iOS 9 path, not Pointer Events.
  const a=xy(240,604), b=xy(220,560);
  await pitch.evaluate((target,{a,b})=>{
    const touch=({x,y})=>new Touch({identifier:7,target,clientX:x,clientY:y});
    function send(name,point,ended){
      const changed=[touch(point)], active=ended?[]:changed;
      target.dispatchEvent(new TouchEvent(name,{bubbles:true,cancelable:true,touches:active,changedTouches:changed}));
    }
    send('touchstart',a,false); send('touchmove',b,false); send('touchend',b,true);
  },{a,b});
  assert.ok(Math.abs((await read()).draft.pieces[0].y-560)<3);
  await tap(220,560); await tap(195,528);
  assert.ok(Math.abs((await read()).draft.pieces[0].x-195)<3);
  await button('Flecha').tap();
  await tap(110,375); await tap(145,410);
  assert.equal((await read()).draft.arrows.length,1);
  await button('Deshacer').tap();
  assert.equal((await read()).draft.arrows.length,0);
  await tap(110,375); await tap(145,410);
  await button('Guardar').tap();
  await p.getByLabel('Nombre de la jugada').fill('<b>Salida</b>');
  await button('Guardar jugada').tap();
  await p.once('dialog',d=>d.accept());
  await button('Reiniciar').tap();
  assert.equal((await read()).draft.arrows.length,0);
  await p.reload();
  await button('Mis jugadas').tap();
  await p.getByText('<b>Salida</b>',{exact:true}).waitFor();
  await button('Abrir').tap();
  assert.equal((await read()).draft.arrows.length,1);
  await p.evaluate(()=>{window.denySave=true;});
  await button('Guardar').tap();
  await p.getByLabel('Nombre de la jugada').fill('Sin espacio');
  await button('Guardar jugada').tap();
  await p.getByText(/No se pudo guardar/).waitFor();
  assert.equal((await read()).plays.length,1);
  assert.equal(await p.evaluate(key=>localStorage.getItem(key),modernKey),null);
  const legacy=await read();
  await p.goto(url);
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await p.locator('#options-open').waitFor();
  await p.goto(url+'ipad.html');
  await button('Mis jugadas').waitFor();
  assert.deepEqual(await read(),legacy);
  assert.deepEqual(errors,[]);
  assert.deepEqual(foreign,[]);
  console.log('PASS IP-1/2/3: tablet layouts, drag and tap, arrows, undo, local persistence, isolated worker route');
} finally { await browser.close(); await new Promise(r=>server.close(r)); }
