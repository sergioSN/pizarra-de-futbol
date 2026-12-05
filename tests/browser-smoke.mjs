// @linked docs/specs/2026-12-05-fit-board-mobile-design.md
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
  await p.addInitScript(()=>{
    const write=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(window.blockBoardWrites&&key==='pizarra-de-futbol:v1')throw new Error('test blocked storage');
      return write.call(this,key,value);
    };
  });
  await p.goto(url);
  const menuOpen=p.getByRole('button',{name:'Opciones',exact:true});
  const menu=p.getByRole('dialog',{name:'Opciones',exact:true});
  const closeMenu=async()=>{
    await menu.getByRole('button',{name:'Cerrar',exact:true}).click();
    await menu.waitFor({state:'hidden'});
    await p.waitForFunction(()=>document.activeElement?.id==='options-open');
  };
  // FIT-1/FIT-2: the entire pitch and its controls fit in the initial viewport.
  for(const [width,height] of [[320,640],[360,640],[390,844]]){
    await p.setViewportSize({width,height});
    const boxes=await p.locator('.tools button,#undo').evaluateAll(nodes=>nodes.map(node=>{const r=node.getBoundingClientRect();return {width:r.width,height:r.height,bottom:r.bottom};}));
    assert.equal(boxes.length,4);
    assert.ok(boxes.every(box=>box.width>=44&&box.height>=44&&box.bottom<=height));
    const assertFit=async(mode)=>{
      await p.locator(`[data-mode=${mode}]`).click();
      await p.evaluate(()=>window.scrollTo(0,0));
      const field=await p.locator('#pitch').boundingBox();
      assert.ok(field && field.height>=250 && field.y+field.height<=height+1,
        `FIT-1 ${mode} ${width}×${height}: pitch bottom ${field.y+field.height}`);
      assert.ok(Math.abs(field.width / field.height - 480 / 660)<.01,'pitch is not stretched');
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      if(mode==='add') assert.ok((await p.locator('#piece-kind').boundingBox()).height>=44);
    };
    await assertFit('move');
    await assertFit('add');
    await assertFit('move');
    const optionsBox=await menuOpen.boundingBox();
    assert.ok(optionsBox && optionsBox.y+optionsBox.height<130 && optionsBox.height>=44);
    assert.equal(await menu.isVisible(),false);
    const quickSizes=[];
    for(const text of ['Compartir app','Guardar jugada','Reiniciar pizarra']){
      const box=await p.getByRole('button',{name:text,exact:true}).boundingBox();
      assert.ok(box && box.width>=44 && box.height>=44 && box.y+box.height<height/2,
        `${text} visible y grande al entrar a ${width} × ${height}`);
      quickSizes.push(Math.round(box.width)+'×'+Math.round(box.height));
    }
    await menuOpen.click();
    assert.ok((await menu.boundingBox()).height<=height);
    assert.equal(await menu.getByRole('button',{name:'Descargar PNG'}).isVisible(),true);
    for(const text of ['Guardar jugada','Compartir app','Reiniciar pizarra'])
      assert.equal(await menu.getByRole('button',{name:text}).count(),0);
    await closeMenu();
    assert.equal(await p.locator('#library-panel').getAttribute('open'),null);
    console.log('QUICK-1 '+width+'×'+height+': '+quickSizes.join(', '));
    console.log(`SIMPLE-1 ${width}×${height}: ${boxes.map(b=>Math.round(b.width)+'×'+Math.round(b.height)).join(', ')}`);
  }
  assert.equal(await p.locator('#pieces [role=button]').count(),17,'fresh board defaults to football 8');
  assert.equal(await p.getByRole('button',{name:/Equipo azul [1-8]$/}).count(),8);
  assert.equal(await p.getByRole('button',{name:/Equipo naranja [1-8]$/}).count(),8);
  assert.ok(await p.getByRole('button',{name:'Balón',exact:true}).locator('[data-ball-art] circle').count());
  await menuOpen.click();
  assert.equal(await p.locator('#formation').inputValue(),'8');
  assert.deepEqual(await p.locator('#formation option').evaluateAll(nodes=>nodes.map(el=>el.value)),['5','7','8','11','empty']);
  await p.locator('#formation').selectOption('7');
  await p.getByRole('button',{name:'Cargar ejemplo'}).click();
  assert.equal(await p.locator('#pieces [role=button]').count(),15);
  await p.locator('#formation').selectOption('8');
  await p.getByRole('button',{name:'Cargar ejemplo'}).click();
  const scrollBefore=await p.evaluate(()=>scrollY);
  await closeMenu();
  assert.equal(await p.evaluate(()=>scrollY),scrollBefore);
  const piece=p.getByRole('button',{name:'Equipo azul 1',exact:true});
  const starting=await piece.getAttribute('transform');
  await piece.focus();
  await p.keyboard.press('ArrowUp');
  assert.notEqual(await piece.getAttribute('transform'),starting);
  await p.getByRole('button',{name:'Deshacer',exact:true}).click();
  assert.equal(await piece.getAttribute('transform'),starting);
  const pitch=p.locator('#pitch');
  const pitchPoint=(x,y)=>pitch.evaluate((s,[x,y])=>{const t=s.createSVGPoint();t.x=x;t.y=y;const p=t.matrixTransform(s.getScreenCTM());return {x:p.x,y:p.y};},[x,y]);
  const fieldTap=async(x,y)=>{
    const at=await pitchPoint(x,y);
    await p.touchscreen.tap(at.x,at.y);
  };
  await pitch.scrollIntoViewIfNeeded();
  await fieldTap(240,604);
  assert.match(await p.locator('#tool-help').textContent(),/dónde va/);
  await fieldTap(65,565);
  const twoTapPosition=await piece.getAttribute('transform');
  assert.notEqual(twoTapPosition,starting);
  const cdp=await c.newCDPSession(p);
  const from=await pitchPoint(65,565),to=await pitchPoint(95,465);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[to]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.notEqual(await piece.getAttribute('transform'),twoTapPosition);
  await p.getByRole('button',{name:'Deshacer',exact:true}).click();
  assert.equal(await piece.getAttribute('transform'),twoTapPosition);
  await p.getByRole('button',{name:'Añadir',exact:true}).click();
  await p.getByLabel('Qué añadir').selectOption('cone');
  await pitch.scrollIntoViewIfNeeded();
  await fieldTap(110,280);
  assert.equal(await p.getByRole('button',{name:'Cono',exact:true}).count(),1);
  await p.getByRole('button',{name:'Flecha',exact:true}).click();
  await pitch.scrollIntoViewIfNeeded();
  await fieldTap(70,230);
  assert.match(await p.locator('#tool-help').textContent(),/dónde acaba/);
  assert.equal(await p.locator('#reset-board').isDisabled(),true);
  assert.equal(await p.locator('#save-play').isDisabled(),true);
  assert.equal(await p.locator('#share-app').isDisabled(),true);
  await fieldTap(130,320);
  assert.equal(await p.getByRole('button',{name:'Flecha 1',exact:true}).count(),1);
  await menuOpen.click();
  await p.getByRole('button',{name:'Ver medio campo'}).click();
  assert.equal(await pitch.getAttribute('viewBox'),'0 330 480 330');
  await p.getByRole('button',{name:'Ver campo completo'}).click();
  await closeMenu();
  const quickSave=p.getByRole('button',{name:'Guardar jugada',exact:true});
  await quickSave.click();
  assert.equal(await p.locator('dialog[open]').count(),1);
  assert.equal(await menu.isVisible(),false);
  await p.getByLabel('Nombre de la jugada').fill('Pase de prueba');
  await p.getByRole('button',{name:'Guardar',exact:true}).click();
  await p.getByText('Jugada guardada.',{exact:false}).first().waitFor();
  await p.waitForFunction(()=>document.activeElement?.id==='save-play');
  const readBoard=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('pizarra-de-futbol:v1')));
  const saved=await readBoard();
  assert.equal(saved.plays.length,1);
  await p.evaluate(()=>{window.blockBoardWrites=true;});
  await quickSave.click();
  await p.getByLabel('Nombre de la jugada').fill('Sin guardar');
  await p.getByRole('button',{name:'Guardar',exact:true}).click();
  await p.getByText('No se pudo guardar la jugada.',{exact:false}).first().waitFor();
  assert.deepEqual(await readBoard(),saved);

  const reset=p.getByRole('button',{name:'Reiniciar pizarra',exact:true});
  await reset.click();
  const confirm=p.getByRole('dialog',{name:'¿Reiniciar la pizarra?'});
  await confirm.getByRole('button',{name:'Cancelar',exact:true}).click();
  assert.equal(await p.locator('#pieces [role=button]').count(),18);
  assert.equal(await p.getByRole('button',{name:'Flecha 1'}).count(),1);
  await reset.click();
  await confirm.getByRole('button',{name:'Reiniciar',exact:true}).click();
  await p.getByText('Pizarra reiniciada, pero no se pudo guardar el borrador.',{exact:true}).waitFor();
  assert.equal(await p.locator('#pieces [role=button]').count(),17);
  assert.equal(await p.getByRole('button',{name:'Flecha 1'}).count(),0);
  assert.deepEqual(await readBoard(),saved,'storage failure must not overwrite previously saved board');
  await p.evaluate(()=>{window.blockBoardWrites=false;});
  await p.getByRole('button',{name:'Deshacer',exact:true}).click();
  assert.deepEqual(await readBoard(),saved,'undo restores draft including the arrow and cone');
  await reset.click();
  await confirm.getByRole('button',{name:'Reiniciar',exact:true}).click();
  await p.getByText('Pizarra reiniciada. Puedes tocar Deshacer.',{exact:true}).waitFor();
  assert.equal((await readBoard()).draft.pieces.length,17);
  assert.deepEqual((await readBoard()).plays,saved.plays);
  await p.getByRole('button',{name:'Deshacer',exact:true}).click();
  assert.deepEqual(await readBoard(),saved);

  await menuOpen.click();
  await p.getByRole('button',{name:'Abrir Pase de prueba'}).waitFor();
  await p.getByRole('button',{name:'Borrar Pase de prueba'}).click();
  assert.equal(await p.locator('dialog[open]').count(),1);
  await p.locator('#delete-dialog').getByRole('button',{name:'Cancelar'}).click();
  await menu.waitFor();
  await closeMenu();
  // SHARE-1: share only the public app URL, not the current board or title.
  await p.evaluate(()=>{
    window.shareEvent={};window.copyCalls=[];
    Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.shareEvent=data;}});
    Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.copyCalls.push(text);}}});
  });
  const share=p.getByRole('button',{name:'Compartir app'});
  const canonical='https://sergiosn.github.io/pizarra-de-futbol/';
  await share.click({timeout:4000});
  assert.deepEqual(await p.evaluate(()=>window.shareEvent),{title:'Pizarra de fútbol',url:canonical});
  await p.evaluate(()=>{Object.defineProperty(navigator,'share',{configurable:true,value:async()=>{throw new DOMException('Cancelado','AbortError');}});});
  await share.click();
  await p.getByText('No se compartió el enlace.',{exact:true}).waitFor();
  assert.deepEqual(await p.evaluate(()=>window.copyCalls),[],'cancel does not copy');
  await p.evaluate(()=>{Object.defineProperty(navigator,'share',{configurable:true,value:undefined});});
  await share.click();
  await p.getByText('Enlace copiado.',{exact:true}).waitFor();
  assert.deepEqual(await p.evaluate(()=>window.copyCalls),[canonical]);
  await p.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw new Error('test denied');}}});});
  await share.click();
  assert.equal(await p.getByLabel('Enlace de la app').inputValue(),canonical);
  assert.equal(await p.getByLabel('Enlace de la app').evaluate(node=>node===document.activeElement),true);

  await p.getByRole('dialog',{name:'Compartir app'}).getByRole('button',{name:'Cerrar'}).click();
  await p.waitForFunction(()=>document.activeElement?.id==='share-app');
  await menuOpen.click();
  const download=p.waitForEvent('download');
  await p.getByRole('button',{name:'Descargar PNG'}).click();
  const png=await download;
  assert.equal(png.suggestedFilename(),'jugada-de-futbol.png');
  const contents=await readFile(await png.path());
  assert.equal(contents.subarray(1,4).toString(),'PNG');
  assert.equal(contents.readUInt32BE(16),960);
  const ballColors=await p.evaluate(async base64=>{
    const img=new Image();img.src='data:image/png;base64,'+base64;await img.decode();
    const canvas=document.createElement('canvas');canvas.width=960;canvas.height=1320;
    const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
    const center=[...ctx.getImageData(480,660,1,1).data].slice(0,3);
    const pixels=ctx.getImageData(450,630,60,60).data;
    let white=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i]===255&&pixels[i+1]===255&&pixels[i+2]===255)white++;
    return {center,white};
  },contents.toString('base64'));
  assert.deepEqual(ballColors.center,[24,32,34]);
  assert.ok(ballColors.white>100,'export retains white ball panel');
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await p.setViewportSize({width:320,height:640});
  await c.setOffline(true);
  await p.evaluate(()=>window.scrollTo(0,0));
  const offlineField=await p.locator('#pitch').boundingBox();
  assert.ok(offlineField.y+offlineField.height<=641,'full pitch on offline phone');
  await p.reload();
  await p.evaluate(()=>window.scrollTo(0,0));
  const cachedField=await p.locator('#pitch').boundingBox();
  assert.ok(cachedField.y+cachedField.height<=641,'full pitch after offline reload');
  await p.setViewportSize({width:390,height:844});
  await menuOpen.click();
  await p.locator('#library-panel > summary').click();
  await p.getByRole('button',{name:'Abrir Pase de prueba'}).click();
  await menu.waitFor({state:'hidden'});
  assert.equal(await p.locator('#pieces [role=button]').count(),18);
  assert.equal(await p.getByRole('button',{name:'Flecha 1'}).count(),1);
  assert.equal(await p.getByRole('button',{name:'Cono',exact:true}).count(),1);
  assert.deepEqual(errors,[]);
  assert.deepEqual(foreign,[]);
  for(const width of [320,390,1280]){
    await p.setViewportSize({width,height:844});
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  }
  console.log('PASS visible shortcuts, save/storage error, reset/cancel/undo, share fallbacks, upper Options, simple tools, touch drag and two taps, keyboard/undo, half pitch, named save, PNG and offline reopening');
}finally{await browser.close();await new Promise(r=>server.close(r));}
