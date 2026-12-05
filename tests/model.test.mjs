import {test} from 'node:test';
import assert from 'node:assert/strict';
import {formation, move, addArrow, clean, load, save, archive} from '../model.mjs';
test('BOARD-1: aligned numbered teams, with no overlapping mirrored positions and moves remain on field', () => {
  for (const n of [5,7,8,11]) {
    const m=formation(n);
    assert.equal(m.pieces.length,n*2+1);
    assert.equal(new Set(m.pieces.map(p=>p.x+':'+p.y)).size,m.pieces.length);
    assert.deepEqual(move(m,m.pieces[0].id,{x:999,y:-99}).pieces[0],{...m.pieces[0],x:456,y:24});
  }
});
test('BOARD-2: a valid arrow can be added without modifying the input state', () => {
  const b=formation(5);
  assert.equal(addArrow(b,{x:10,y:15},{x:11,y:16}),b);
  assert.equal(addArrow(b,{x:45,y:30},{x:80,y:100}).arrows.length,1);
  assert.equal(b.arrows.length,0);
});
test('BOARD-3: sanitize storage, retain separate named snapshots and handle blocked storage', () => {
  let payload;const store={setItem:(k,v)=>payload=v,getItem:()=>payload};
  const b=formation(7);const a=archive([],b,' Mi jugada ');
  assert.equal(a[0].title,'Mi jugada');
  assert.equal(save(store,{draft:formation(5),plays:a}),true);
  assert.equal(load(store).plays[0].board.pieces.length,15);
  assert.equal(load(store).draft.pieces.length,11);
  assert.equal(save(null,{draft:b,plays:a}),false);
  assert.equal(clean({pieces:[{...b.pieces[0],id:'<script>'}],arrows:[]}).pieces.length,0);
});

test('MENU-4: use football 8 only for a new draft and keep a stored football 7 unchanged', () => {
  const cleanStart=load({getItem:()=>null});
  assert.equal(cleanStart.draft.pieces.length,17);
  assert.equal(cleanStart.draft.pieces.filter(p=>p.kind==='blue').length,8);
  assert.equal(cleanStart.draft.pieces.filter(p=>p.kind==='red').length,8);
  const old=move(formation(7),'blue-1',{x:101,y:550});
  const plays=archive([],old,'Mi dibujo');
  const current=load({getItem:()=>JSON.stringify({draft:old,plays})});
  assert.deepEqual(current.draft,old);
  assert.deepEqual(current.plays,plays);
});
