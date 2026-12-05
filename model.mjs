// @linked docs/specs/2026-12-05-first-board-design.md
export const KEY = 'pizarra-de-futbol:v1';
export const TYPES = Object.freeze({blue:'Equipo azul',red:'Equipo naranja',ball:'Balón',cone:'Cono'});
const limits = (value,min,max) => Math.round(Math.max(min,Math.min(max,value)));
const validId = id => typeof id === 'string' && /^[a-z0-9-]{1,60}$/i.test(id);
const validPoint = p => Number.isFinite(p?.x) && Number.isFinite(p?.y);
export function bound(p,half=false){return {x:limits(p.x,24,456),y:limits(p.y,half?344:24,636)};}
let sequence = 0;
const uid = () => globalThis.crypto?.randomUUID?.() ?? ('p-'+Date.now()+'-'+(++sequence));
// @linked docs/specs/2026-12-05-simple-board-design.md
const rows = {5:[1,2,2],7:[1,3,2,1],8:[1,3,3,1],11:[1,4,3,3]};
// @linked docs/specs/2026-12-05-board-options-design.md
export function formation(n=8){
  const groups = rows[n];
  if (!groups) throw new RangeError('Alineación no disponible');
  let number=0;
  const blue=groups.flatMap((size,row)=>Array.from({length:size},(_,col)=>({
    id:'blue-'+(++number),kind:'blue',number,
    x:Math.round(480*(col+1)/(size+1)),y:604-row*(groups.length===3?103:82),
  })));
  const red=blue.map(p=>({...p,id:'red-'+p.number,kind:'red',x:480-p.x,y:660-p.y}));
  return {pieces:[...blue,...red,{id:'ball',kind:'ball',number:0,x:240,y:330}],arrows:[],half:false};
}
export function move(board,id,p){
  if (!validPoint(p)) return board;
  const target=bound(p,board.half);
  return {...board,pieces:board.pieces.map(item=>item.id===id?{...item,...target}:item)};
}
export function addPiece(board,kind,p){
  if(!Object.hasOwn(TYPES,kind)||!validPoint(p)||board.pieces.length>=48) return board;
  const numbers=new Set(board.pieces.filter(x=>x.kind===kind).map(x=>x.number));
  let number=1;
  while(numbers.has(number)) number++;
  return {...board,pieces:[...board.pieces,{id:uid(),kind,number,...bound(p,board.half)}]};
}
export function addArrow(board,a,b){
  if(!validPoint(a)||!validPoint(b)||Math.hypot(a.x-b.x,a.y-b.y)<16||board.arrows.length>=80) return board;
  const from=bound(a,board.half), to=bound(b,board.half);
  if(Math.hypot(to.x-from.x,to.y-from.y)<16) return board;
  return {...board,arrows:[...board.arrows,{id:uid(),from,to}]};
}
export function remove(board,id){
  return {...board,pieces:board.pieces.filter(p=>p.id!==id),arrows:board.arrows.filter(a=>a.id!==id)};
}
export function clean(board){
  if(!Array.isArray(board?.pieces)||!Array.isArray(board?.arrows))return formation();
  const ids=new Set();
  const acceptable=p=>validId(p?.id)&&!ids.has(p.id)&&Boolean(ids.add(p.id));
  const pieces=board.pieces.slice(0,48).filter(p=>validPoint(p)&&Object.hasOwn(TYPES,p.kind)&&acceptable(p)).map(p=>({
    id:p.id,kind:p.kind,number:limits(Number.isFinite(p.number)?p.number:0,0,99),...bound(p),
  }));
  const arrows=board.arrows.slice(0,80).filter(a=>validPoint(a?.from)&&validPoint(a?.to)&&acceptable(a)).map(a=>({
    id:a.id,from:bound(a.from),to:bound(a.to),
  }));
  return {pieces,arrows,half:board.half===true};
}
export function load(storage){
  try{
    const data=JSON.parse(storage.getItem(KEY));
    const plays=Array.isArray(data?.plays)?data.plays.slice(0,30).filter(p=>validId(p?.id)&&typeof p.title==='string').map(p=>({id:p.id,title:p.title.slice(0,48),board:clean(p.board)})):[];
    return {draft:clean(data?.draft),plays};
  }catch{return {draft:formation(),plays:[]};}
}
export function save(storage,data){
  try{storage.setItem(KEY,JSON.stringify(data));return true;}catch{return false;}
}
export function archive(plays,board,title){
  const text=title.trim().slice(0,48);
  return !text||plays.length>=30?null:[{id:uid(),title:text,board:clean(board)},...plays];
}
