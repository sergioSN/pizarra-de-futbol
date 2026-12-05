// @linked docs/specs/2026-12-05-first-board-design.md
import {TYPES, formation, bound, move, addArrow, addPiece, remove, load, save, archive} from './model.mjs';
const $=id=>document.getElementById(id);
const pitch=$('pitch'), ns='http://www.w3.org/2000/svg';
const svg=(kind, attrs={})=>{
  const node=document.createElementNS(ns,kind);
  for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value);
  return node;
};
let storage;
try{storage=localStorage;}catch{}
let {draft:board,plays}=load(storage);
let mode='move', chosen=null, pending=null, gesture=null, targetDelete=null, installPrompt;
const undoStack=[];

// @linked docs/specs/2026-12-05-board-update-design.md
let updateReady=false, unsavedDraft=false, sharing=false;
const updateStrip=$('update-board'), updateButton=$('apply-update'), updateError=$('update-error');
// @linked docs/specs/2026-12-05-board-options-design.md
const options=$('options-dialog'), optionsButton=$('options-open');
let switchingDialog=false;
// @linked docs/specs/2026-12-05-board-shortcuts-design.md
const quickButtons=['share-app','save-play','reset-board'];
const editsInProgress=()=>Boolean(gesture||pending||sharing);
const blockingUpdate=()=>editsInProgress()||switchingDialog||options.open||
  ['save-dialog','delete-dialog','reset-dialog','share-dialog'].some(id=>$(id).open);
function restoreShortcut(id){
  // When the browser does native focus restoration, never steal focus later.
  const active=document.activeElement;
  if(!active||active===document.body)$(id).focus({preventScroll:true});
  renderUpdate();
}
function quickMessage(text=''){$('quick-message').textContent=text;}
function showOptions(focusId){
  if(!options.open)options.showModal();
  $(focusId).focus({preventScroll:true});
  renderUpdate();
}
function showOptionChild(id,focusId){
  switchingDialog=true;
  options.close();
  $(id).showModal();
  $(focusId).focus({preventScroll:true});
  renderUpdate();
}
function restoreOptions(focusId){
  showOptions(focusId);
  switchingDialog=false;
  renderUpdate();
}
optionsButton.addEventListener('click',()=>showOptions('options-close'));
$('options-close').addEventListener('click',()=>options.close());
options.addEventListener('close',()=>{
  // Native dialog close already restores focus on most browsers; do not steal
  // it back if the player has already moved to a different control.
  const active=document.activeElement;
  if(!switchingDialog&&!options.open&&(!active||active===document.body||options.contains(active)))optionsButton.focus({preventScroll:true});
  renderUpdate();
});
function renderUpdate(){
  const blocked=blockingUpdate();
  // A new strip must not move the pitch during a gesture. An existing one stays in place.
  if(updateReady&&!blocked)updateStrip.hidden=false;
  updateButton.disabled=blocked;
  for(const id of quickButtons)$(id).disabled=editsInProgress();
}
updateButton.addEventListener('click',()=>{
  if(!updateReady||blockingUpdate())return;
  if(unsavedDraft&&!persist()){
    updateError.hidden=false;
    updateError.textContent='No se pudo guardar el borrador. La pizarra sigue abierta.';
    return;
  }
  location.reload();
});
$('delete-dialog').addEventListener('close',renderUpdate);
// @linked docs/specs/2026-12-05-simple-board-design.md
const modes={move:'Arrastra una ficha o tócala.',arrow:'Toca o arrastra desde donde empieza.',add:'Elige una ficha. Toca el campo.'};
function showHint(){
  const text=mode==='arrow'&&pending?'Ahora toca dónde acaba.':
    mode==='move'&&board.pieces.some(p=>p.id===chosen)?'Ahora toca dónde va.':modes[mode];
  if($('tool-help').textContent!==text)$('tool-help').textContent=text;
  renderUpdate();
}
const transform=(g,p)=>g.setAttribute('transform',`translate(${p.x} ${p.y})`);
const item=(id)=>pitch.querySelector(`[data-id="${id}"]`);
const line=(from,to,attrs={})=>svg('line',{x1:from.x,y1:from.y,x2:to.x,y2:to.y,...attrs});
function message(text=''){
  $('message').textContent=blockingDialog()? '' :text;
  $('options-message').textContent=blockingDialog()?text:'';
}
function blockingDialog(){return options.open||switchingDialog;}
function persist(text,draftChanged=false){
  const done=save(storage,{draft:board,plays});
  if(!done){
    if(draftChanged)unsavedDraft=true;
    message('No se pudo guardar en este navegador. Descarga una imagen si quieres conservarla.');
  }else{
    unsavedDraft=false;
    updateError.hidden=true;
    if(text)message(text);
  }
  return done;
}
function render(){
  const focused=document.activeElement?.dataset?.id;
  pitch.setAttribute('viewBox',board.half?'0 330 480 330':'0 0 480 660');
  $('view').textContent=board.half?'Ver campo completo':'Ver medio campo';
  $('view').setAttribute('aria-pressed',board.half);
  $('pieces').replaceChildren(...board.pieces.filter(p=>!board.half||p.y>=344).map(p=>{
    const g=svg('g',{transform:`translate(${p.x} ${p.y})`,tabindex:0,role:'button','data-id':p.id,'aria-label':TYPES[p.kind]+(p.kind==='blue'||p.kind==='red'?' '+p.number:''),'aria-pressed':chosen===p.id});
    const halo=svg('circle',{r:23,fill:'none',stroke:'#fff869','stroke-width':3,class:'highlight',opacity:chosen===p.id?1:0});
    const hit=svg('circle',{r:33,fill:'transparent','pointer-events':'all'});
    g.append(hit,halo);
    if(p.kind==='cone'){
      g.append(svg('path',{d:'M0 -13 11 8H-11Z',fill:'#ffd15d',stroke:'#392915','stroke-width':2}),svg('path',{d:'M-13 9H13',stroke:'#ffd15d','stroke-width':4}));
    }else if(p.kind==='ball'){
      const art=svg('g',{'pointer-events':'none','data-ball-art':''});
      const ink='#182022';
      art.append(svg('circle',{r:15.5,fill:'#fff',stroke:ink,'stroke-width':2}));
      const patches=svg('g',{'clip-path':'url(#soccer-ball-clip)'});
      patches.append(
        svg('path',{d:'M0 -6V-14 M5.7 -1.9 13 -4.4 M3.5 4.9 8.6 12 M-3.5 4.9-8.6 12 M-5.7-1.9-13-4.4',fill:'none',stroke:ink,'stroke-width':1.4}),
        svg('path',{d:'M0 -6 5.7-1.9 3.5 4.9H-3.5L-5.7-1.9Z M-6 -15-3-10H3L6-15Z M-15-9-10-6-10-1-16 1Z M15-9 10-6 10-1 16 1Z M-13 11-7 9-5 15-10 18Z M13 11 7 9 5 15 10 18Z',fill:ink})
      );
      art.append(patches);g.append(art);
    }else{
      const blue=p.kind==='blue';
      g.append(svg('circle',{r:17,fill:blue?'#173eac':'#f58e36',stroke:'#fff','stroke-width':2.5}));
      const t=svg('text',{x:0,y:5,'text-anchor':'middle',fill:blue?'#fff':'#20170e','font-size':15,'font-family':'system-ui, sans-serif','font-weight':850,'pointer-events':'none'});
      t.textContent=p.number;g.append(t);
    }
    return g;
  }));
  $('arrows').replaceChildren(...board.arrows.map((a,i)=>{
    const g=svg('g',{tabindex:board.half&&a.from.y<330&&a.to.y<330?-1:0,role:'button','data-id':a.id,'aria-label':`Flecha ${i+1}`,'aria-pressed':chosen===a.id});
    g.append(line(a.from,a.to,{stroke:'transparent','stroke-width':30,'pointer-events':'stroke'}),line(a.from,a.to,{stroke:'#fff869','stroke-width':chosen===a.id?8:5,'stroke-linecap':'round','marker-end':'url(#arrow-tip)','pointer-events':'none'}));
    return g;
  }));
  $('undo').disabled=!undoStack.length;
  $('remove').hidden=!chosen;
  showHint();
  if(focused) item(focused)?.focus({preventScroll:true});
}
function renderLibrary(){
  $('empty').hidden=plays.length>0;
  $('library').replaceChildren(...plays.map(p=>{
    const li=document.createElement('li'), title=document.createElement('strong');
    title.textContent=p.title;li.append(title);
    for(const [label,action] of [['Abrir',()=>{options.close();commit(p.board);message('Jugada abierta.');}],['Borrar',()=>{targetDelete=p.id;$('delete-name').textContent=p.title;$('delete-dialog').returnValue='cancel';showOptionChild('delete-dialog','delete-cancel');}]]){
      const button=document.createElement('button');button.type='button';button.textContent=label;button.setAttribute('aria-label',label+' '+p.title);button.addEventListener('click',action);li.append(button);
    }
    return li;
  }));
}
function commit(next,text){
  if(next===board)return false;
  undoStack.push(board);if(undoStack.length>40)undoStack.shift();
  board=next;chosen=pending=null;hideGuide();render();return persist(text,true);
}
function position(e){
  const point=pitch.createSVGPoint();point.x=e.clientX;point.y=e.clientY;
  return bound(point.matrixTransform(pitch.getScreenCTM().inverse()),board.half);
}
function guide(from,to){
  const g=$('guide');
  for(const [key,v] of Object.entries({x1:from.x,y1:from.y,x2:to.x,y2:to.y,visibility:'visible'}))g.setAttribute(key,v);
}
function hideGuide(){$('guide').setAttribute('visibility','hidden');}
document.querySelectorAll('[data-mode]').forEach(button=>button.addEventListener('click',()=>{
  mode=button.dataset.mode;pending=chosen=null;hideGuide();render();
  $('piece-option').hidden=mode!=='add';message();
  document.querySelectorAll('[data-mode]').forEach(x=>x.setAttribute('aria-pressed',x===button));
}));
pitch.addEventListener('pointerdown',e=>{
  if(gesture||e.button!==0)return;
  const from=position(e), id=e.target.closest('[data-id]')?.dataset.id;
  gesture={pointer:e.pointerId,from,id,clientX:e.clientX,clientY:e.clientY,moved:false};
  pitch.setPointerCapture(e.pointerId);renderUpdate();
});
pitch.addEventListener('pointermove',e=>{
  if(gesture?.pointer!==e.pointerId)return;
  if(Math.hypot(e.clientX-gesture.clientX,e.clientY-gesture.clientY)>5)gesture.moved=true;
  if(!gesture.moved)return;
  const at=position(e);
  if(mode==='arrow')guide(pending??gesture.from,at);
  if(mode==='move'&&board.pieces.some(p=>p.id===gesture.id)){
    const g=item(gesture.id);if(g)transform(g,at);
  }
});
pitch.addEventListener('pointercancel',()=>{
  gesture=null;hideGuide();render();
});
pitch.addEventListener('pointerup',e=>{
  if(gesture?.pointer!==e.pointerId)return;
  const {id,from,moved}=gesture;gesture=null;
  const at=position(e);hideGuide();
  if(mode==='add'){commit(addPiece(board,$('piece-kind').value,at),'Ficha añadida.');renderUpdate();return;}
  if(mode==='arrow'){
    if(moved||pending){
      const next=addArrow(board,pending??from,at);pending=null;
      if(next===board){showHint();message('Prueba con dos puntos más separados.');}
      else commit(next,'Flecha añadida.');
    }else{pending=at;message();showHint();guide(at,{x:at.x+1,y:at.y+1});}
    return;
  }
  if(moved&&board.pieces.some(p=>p.id===id)){commit(move(board,id,at),'Ficha movida.');return;}
  if(id){chosen=id;render();message();}
  else if(board.pieces.some(p=>p.id===chosen))commit(move(board,chosen,at),'Ficha movida.');
  else{chosen=null;render();}
});
pitch.addEventListener('keydown',e=>{
  const id=e.target.dataset.id;
  if(!id)return;
  const directions={ArrowUp:[0,-10],ArrowDown:[0,10],ArrowLeft:[-10,0],ArrowRight:[10,0]};
  if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();commit(remove(board,id),'Elemento borrado.');$('remove').blur();$('campo-titulo').focus();return;}
  if(e.key==='Enter'||e.key===' '){e.preventDefault();chosen=id;render();return;}
  const piece=board.pieces.find(p=>p.id===id);
  if(piece&&directions[e.key]){e.preventDefault();const [x,y]=directions[e.key];commit(move(board,id,{x:piece.x+x,y:piece.y+y}),'Ficha movida.');item(id)?.focus({preventScroll:true});}
});
$('undo').addEventListener('click',()=>{
  const previous=undoStack.pop();if(!previous)return;
  quickMessage();
  board=previous;pending=chosen=null;hideGuide();render();persist('Cambio deshecho.',true);
});
$('remove').addEventListener('click',()=>{if(chosen){commit(remove(board,chosen),'Elemento borrado.');$('campo-titulo').focus();}});
$('view').addEventListener('click',()=>commit({...board,half:!board.half},board.half?'Campo completo.':'Viendo la mitad inferior. Las otras fichas siguen guardadas.'));
$('apply').addEventListener('click',()=>commit($('formation').value==='empty'?{pieces:[],arrows:[],half:false}:formation(Number($('formation').value)),'Ejemplo cargado. Puedes deshacerlo.'));
$('save-play').addEventListener('click',()=>{
  if(editsInProgress())return;
  quickMessage();
  $('play-title').value='';
  $('save-dialog').returnValue='cancel';
  $('save-dialog').showModal();$('play-title').focus({preventScroll:true});
  renderUpdate();
});
$('save-dialog').addEventListener('close',()=>{
  restoreShortcut('save-play');
  if($('save-dialog').returnValue!=='save')return;
  const next=archive(plays,board,$('play-title').value);
  if(!next){quickMessage(plays.length>=30?'Ya tienes 30 jugadas guardadas. Borra una antes de guardar otra.':'Escribe un nombre para tu jugada.');return;}
  const previous=plays;plays=next;
  if(persist()){
    $('library-panel').open=true;renderLibrary();
    quickMessage('Jugada guardada. Puedes abrirla en Opciones → Mis jugadas.');
  }else{
    plays=previous;
    quickMessage('No se pudo guardar la jugada. El borrador sigue abierto.');
  }
});
$('reset-board').addEventListener('click',()=>{
  if(editsInProgress())return;
  quickMessage();
  $('reset-dialog').returnValue='cancel';
  $('reset-dialog').showModal();renderUpdate();
});
$('reset-dialog').addEventListener('close',()=>{
  restoreShortcut('reset-board');
  if($('reset-dialog').returnValue!=='reset')return;
  document.querySelector('[data-mode=move]').click();
  $('formation').value='8';
  const stored=commit(formation());
  quickMessage(stored?'Pizarra reiniciada. Puedes tocar Deshacer.':'Pizarra reiniciada, pero no se pudo guardar el borrador.');
});
$('delete-dialog').addEventListener('close',()=>{
  restoreOptions('library-summary');
  if($('delete-dialog').returnValue!=='delete')return;
  const previous=plays;plays=plays.filter(p=>p.id!==targetDelete);
  if(persist('Jugada borrada.'))renderLibrary();
  else plays=previous;
});
$('export').addEventListener('click',async()=>{
  let url;
  try{
    const clone=pitch.cloneNode(true), height=board.half?330:660;
    clone.querySelector('#guide').remove();
    clone.querySelectorAll('.highlight').forEach(node=>node.remove());
    clone.setAttribute('width',480);clone.setAttribute('height',height);
    url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml;charset=utf-8'}));
    const image=new Image();image.src=url;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=960;canvas.height=2*height;
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
    const file=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!file)throw Error('PNG');
    const download=URL.createObjectURL(file), link=document.createElement('a');
    link.href=download;link.download='jugada-de-futbol.png';document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(download),30000);message('Imagen PNG preparada.');
  }catch{message('No se pudo preparar la imagen en este navegador.');}
  finally{if(url)URL.revokeObjectURL(url);}
});
// @linked docs/specs/2026-12-05-board-update-design.md#compartir-la-app
const publicAppUrl='https://sergiosn.github.io/pizarra-de-futbol/';
$('share-app').addEventListener('click',async()=>{
  if(editsInProgress())return;
  sharing=true;quickMessage();renderUpdate();
  const field=$('share-link');
  const data={title:'Pizarra de fútbol',url:publicAppUrl};
  try{
    try{
      if(typeof navigator.share==='function'&&(!navigator.canShare||navigator.canShare(data))){
        await navigator.share(data);
        quickMessage('Enlace listo para compartir.');
        return;
      }
    }catch(error){
      if(error?.name==='AbortError'){quickMessage('No se compartió el enlace.');return;}
    }
    try{
      await navigator.clipboard.writeText(publicAppUrl);
      quickMessage('Enlace copiado.');
    }catch{
      field.value=publicAppUrl;
      $('share-dialog').showModal();field.focus({preventScroll:true});field.select();
    }
  }finally{sharing=false;renderUpdate();if(!$('share-dialog').open)restoreShortcut('share-app');}
});
$('share-dialog').addEventListener('close',()=>restoreShortcut('share-app'));
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install').hidden=false;});
$('install').addEventListener('click',async()=>{if(!installPrompt)return;const prompt=installPrompt;installPrompt=null;$('install').hidden=true;try{await prompt.prompt();}catch{}});
const network=()=>{$('offline-state').hidden=navigator.onLine;};
window.addEventListener('online',network);window.addEventListener('offline',network);network();
if('serviceWorker' in navigator){
  const workers=navigator.serviceWorker;
  let previous=workers.controller;
  workers.addEventListener('controllerchange',()=>{
    const active=workers.controller;
    if(active&&previous&&active!==previous){updateReady=true;renderUpdate();}
    previous=active;
  });
  workers.register('./sw.js',{updateViaCache:'none'}).then(registration=>{
    const check=()=>{
      if(navigator.onLine&&!document.hidden)void registration.update().catch(()=>{});
    };
    document.addEventListener('visibilitychange',check);
    window.addEventListener('online',check);
    window.addEventListener('pageshow',event=>{if(event.persisted)check();});
    check();
    return workers.ready;
  }).then(()=>{
    $('cache-state').textContent='Pizarra preparada para abrirla sin conexión en este navegador.';
  }).catch(()=>{$('cache-state').textContent='Este navegador no pudo preparar el acceso sin conexión.';});
}
// The selector suggests the stored team size without replacing the draft.
const blueCount=board.pieces.filter(piece=>piece.kind==='blue').length;
const redCount=board.pieces.filter(piece=>piece.kind==='red').length;
if(blueCount===redCount&&[5,7,8,11].includes(blueCount))$('formation').value=String(blueCount);
render();renderLibrary();
