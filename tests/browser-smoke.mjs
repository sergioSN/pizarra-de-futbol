// @linked docs/specs/2026-12-05-first-board-design.md
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=new URL('../',import.meta.url),prefix='/pizarra-de-futbol/';
const types={html:'text/html',mjs:'text/javascript',js:'text/javascript',css:'text/css',svg:'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json'};
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://127.0.0.1').pathname;
  const file=path===prefix?'index.html':path.slice(prefix.length);
  if(!path.startsWith(prefix)||!/^(?:icons\/)?[a-z0-9._-]+$/.test(file))return res.writeHead(404).end();
  try{const b=await readFile(new URL(file,root));res.writeHead(200,{'Content-Type':types[file.split('.').at(-1)],'Cache-Control':'no-store'}).end(b);}catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url=process.env.BOARD_URL||`http://127.0.0.1:${server.address().port}${prefix}`;
const browser=await chromium.launch({...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),...(process.env.BOARD_URL?{proxy:{server:process.env.HTTPS_PROXY}}:{}),args:['--no-sandbox',...(process.env.BOARD_URL?['--ignore-certificate-errors']:[])]});
try{
  const c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true});
  const p=await c.newPage(), errors=[], foreign=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('blob:'))foreign.push(r.url());});
  await p.goto(url);
  const piece=p.getByRole('button',{name:'Equipo azul 1',exact:true});
  const starting=await piece.getAttribute('transform');
  await piece.focus();
  await p.keyboard.press('ArrowUp');
  assert.notEqual(await piece.getAttribute('transform'),starting);
  await p.getByRole('button',{name:'Deshacer',exact:true}).click();
  assert.equal(await piece.getAttribute('transform'),starting);
  const pitch=p.locator('#pitch');
  const fieldTap=async(x,y)=>{
    const at=await pitch.evaluate((s,[x,y])=>{const t=s.createSVGPoint();t.x=x;t.y=y;const p=t.matrixTransform(s.getScreenCTM());return {x:p.x,y:p.y};},[x,y]);
    await p.touchscreen.tap(at.x,at.y);
  };
  await p.getByRole('button',{name:'Añadir ficha'}).click();
  await p.getByLabel('Ficha que quieres añadir').selectOption('cone');
  await pitch.scrollIntoViewIfNeeded();
  await fieldTap(110,280);
  assert.equal(await p.getByRole('button',{name:'Cono',exact:true}).count(),1);
  await p.getByRole('button',{name:'Dibujar flecha'}).click();
  await pitch.scrollIntoViewIfNeeded();
  await fieldTap(70,230);
  await fieldTap(130,320);
  assert.equal(await p.getByRole('button',{name:'Flecha 1',exact:true}).count(),1);
  await p.getByRole('button',{name:'Ver medio campo'}).click();
  assert.equal(await pitch.getAttribute('viewBox'),'0 330 480 330');
  await p.getByRole('button',{name:'Ver campo completo'}).click();
  await p.getByRole('button',{name:'Guardar jugada',exact:true}).click();
  await p.getByLabel('Nombre de la jugada').fill('Pase de prueba');
  await p.getByRole('button',{name:'Guardar',exact:true}).click();
  await p.getByRole('button',{name:'Abrir Pase de prueba'}).waitFor();
  const download=p.waitForEvent('download');
  await p.getByRole('button',{name:'Descargar PNG'}).click();
  const png=await download;
  assert.equal(png.suggestedFilename(),'jugada-de-futbol.png');
  const contents=await readFile(await png.path());
  assert.equal(contents.subarray(1,4).toString(),'PNG');
  assert.equal(contents.readUInt32BE(16),960);
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await c.setOffline(true);
  await p.reload();
  await p.getByRole('button',{name:'Abrir Pase de prueba'}).click();
  assert.equal(await p.getByRole('button',{name:'Flecha 1'}).count(),1);
  assert.equal(await p.getByRole('button',{name:'Cono',exact:true}).count(),1);
  assert.deepEqual(errors,[]);
  assert.deepEqual(foreign,[]);
  for(const width of [320,390,1280]){
    await p.setViewportSize({width,height:844});
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  }
  console.log('PASS touch tools, keyboard move/undo, half pitch, named save, PNG, no external traffic and offline reopening');
}finally{await browser.close();await new Promise(r=>server.close(r));}
