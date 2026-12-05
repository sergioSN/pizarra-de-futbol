/* @linked docs/specs/2026-12-05-ipad-legacy-design.md */
(function () {
  'use strict';
  var key = 'pizarra-de-futbol:ipad:v1', ns = 'http://www.w3.org/2000/svg';
  function byId(id) { return document.getElementById(id); }
  var pitch = byId('pitch'), selection = -1, start = null, gesture = null;
  var mode = 'move', undo = [], plays = [], storage, lastTouch = 0;
  var draft = initial();

  function initial() {
    var pieces = [], rows = [1, 3, 3, 1], n = 0, row, col, p;
    for (row = 0; row < rows.length; row++) {
      for (col = 0; col < rows[row]; col++) {
        pieces.push({x: Math.round(480 * (col + 1) / (rows[row] + 1)), y: 604 - row * 82, side: 'blue', number: ++n});
      }
    }
    for (n = 0; n < 8; n++) {
      p = pieces[n];
      pieces.push({x: 480 - p.x, y: 660 - p.y, side: 'orange', number: p.number});
    }
    pieces.push({x: 240, y: 330, side: 'ball', number: 0});
    return {pieces: pieces, arrows: []};
  }

  function copy(value) { return JSON.parse(JSON.stringify(value)); }
  function cleanPoint(p) {
    return p && typeof p.x === 'number' && typeof p.y === 'number' && isFinite(p.x) && isFinite(p.y);
  }
  function bound(p) {
    return {x: Math.round(Math.max(24, Math.min(456, p.x))), y: Math.round(Math.max(24, Math.min(636, p.y)))};
  }
  function clean(board) {
    var base = initial();
    if (!board || !Array.isArray(board.pieces) || board.pieces.length !== 17 || !Array.isArray(board.arrows)) return base;
    base.pieces.forEach(function (item, i) {
      if (!cleanPoint(board.pieces[i])) return;
      var point = bound(board.pieces[i]);
      item.x = point.x; item.y = point.y;
    });
    base.arrows = board.arrows.slice(0, 60).filter(function (a) {
      return a && cleanPoint(a.from) && cleanPoint(a.to);
    }).map(function (a) { return {from: bound(a.from), to: bound(a.to)}; });
    return base;
  }
  function status(text) { byId('status').textContent = text; }
  function persist(candidate, message) {
    try {
      if (!storage) throw Error('Local storage unavailable');
      storage.setItem(key, JSON.stringify({draft: draft, plays: candidate}));
      if (message) status(message);
      return true;
    } catch (e) {
      status('No se pudo guardar en este navegador. Puedes seguir usando la pizarra.');
      return false;
    }
  }
  try {
    storage = window.localStorage;
    var saved = JSON.parse(storage.getItem(key));
    if (saved) {
      draft = clean(saved.draft);
      if (Array.isArray(saved.plays)) {
        plays = saved.plays.slice(0, 30).filter(function (p) {
          return p && typeof p.title === 'string' && p.title.trim();
        }).map(function (p) { return {title: p.title.slice(0, 48), board: clean(p.board)}; });
      }
    }
  } catch (e) { /* Safari may block storage; persistence reports it explicitly. */ }

  function shape(name, attrs) {
    var node = document.createElementNS(ns, name);
    Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    return node;
  }
  function empty(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function endpoints(el, a, b) {
    el.setAttribute('x1', a.x); el.setAttribute('y1', a.y);
    el.setAttribute('x2', b.x); el.setAttribute('y2', b.y);
  }
  function distance(a, b) { var x = a.x - b.x, y = a.y - b.y; return x * x + y * y; }
  function render() {
    var pieces = byId('pieces'), arrows = byId('arrows'), guide = byId('guide');
    empty(pieces); empty(arrows);
    draft.arrows.forEach(function (a) {
      var line = shape('line', {stroke: '#fff869', 'stroke-width': 5, 'stroke-linecap': 'round', 'marker-end': 'url(#tip)'});
      endpoints(line, a.from, a.to); arrows.appendChild(line);
    });
    draft.pieces.forEach(function (item, index) {
      var p = gesture && gesture.moved && gesture.index === index ? gesture.to : item;
      var g = shape('g', {transform: 'translate(' + p.x + ' ' + p.y + ')', 'data-piece': index});
      var color = item.side === 'blue' ? '#173eac' : item.side === 'orange' ? '#f58e36' : '#fff';
      if (index === selection) g.appendChild(shape('circle', {r: 25, fill: 'none', stroke: '#fff869', 'stroke-width': 3}));
      g.appendChild(shape('circle', {r: 17, fill: color, stroke: item.side === 'ball' ? '#182022' : '#fff', 'stroke-width': 2}));
      if (item.side === 'ball') {
        g.appendChild(shape('path', {d: 'M0 -7L7 -2L4 6H-4L-7 -2Z M0 -7V-16 M7 -2L15 -5 M4 6L10 13 M-4 6L-10 13 M-7 -2L-15 -5', stroke: '#182022', fill: '#182022', 'stroke-width': 1.8}));
      } else {
        var label = shape('text', {x: 0, y: 5, 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 'bold', fill: item.side === 'blue' ? '#fff' : '#20170e'});
        label.textContent = item.number;
        g.appendChild(label);
      }
      pieces.appendChild(g);
    });
    guide.setAttribute('visibility', 'hidden');
    byId('undo').disabled = !undo.length;
    byId('hint').textContent = mode === 'move'
      ? (selection < 0 ? 'Arrastra una ficha o tócala y luego toca su destino.' : 'Toca dónde quieres colocar la ficha.')
      : (start ? 'Toca dónde termina la flecha.' : 'Arrastra para dibujar o toca el inicio y el final.');
  }
  function commit(next, label) {
    undo.push(copy(draft));
    if (undo.length > 30) undo.shift();
    draft = next; selection = -1; start = null;
    render(); persist(plays, label || '');
  }
  function setMode(next) {
    mode = next; selection = -1; start = null; gesture = null;
    byId('move').setAttribute('aria-pressed', next === 'move');
    byId('arrow').setAttribute('aria-pressed', next === 'arrow');
    render();
  }
  function at(event) {
    var box = pitch.getBoundingClientRect();
    return bound({x: (event.clientX - box.left) * 480 / box.width, y: (event.clientY - box.top) * 660 / box.height});
  }
  function nearest(p) {
    var index = -1, best = 30 * 30;
    draft.pieces.forEach(function (item, i) {
      var d = distance(p, item);
      if (d < best) { best = d; index = i; }
    });
    return index;
  }
  function down(event, finger) {
    var p = at(event);
    gesture = {from: p, to: p, finger: finger, index: mode === 'move' ? nearest(p) : -1, moved: false};
  }
  function drag(event) {
    gesture.to = at(event);
    gesture.moved = gesture.moved || distance(gesture.from, gesture.to) >= 10 * 10;
    if (!gesture.moved) return;
    if (mode === 'move' && gesture.index >= 0) {
      byId('pieces').childNodes[gesture.index].setAttribute('transform', 'translate(' + gesture.to.x + ' ' + gesture.to.y + ')');
    } else if (mode === 'arrow') {
      var guide = byId('guide');
      endpoints(guide, start || gesture.from, gesture.to);
      guide.setAttribute('visibility', 'visible');
    }
  }
  function finish(event) {
    var g = gesture, p = at(event), next = copy(draft), from;
    gesture = null;
    if (mode === 'move') {
      if (g.index >= 0 && g.moved) selection = g.index;
      else if (g.index >= 0) { selection = g.index === selection ? -1 : g.index; render(); return; }
      if (selection >= 0) {
        next.pieces[selection].x = p.x; next.pieces[selection].y = p.y;
        commit(next);
      } else render();
      return;
    }
    if (!start && !g.moved) { start = p; render(); return; }
    from = start || g.from;
    if (distance(from, p) >= 16 * 16) {
      if (next.arrows.length < 60) { next.arrows.push({from: from, to: p}); commit(next); return; }
      status('La pizarra ya tiene 60 flechas. Puedes deshacer o reiniciar.');
    }
    start = null; render();
  }
  function touchMatch(list) {
    var i;
    for (i = 0; gesture && i < list.length; i++) if (list[i].identifier === gesture.finger) return list[i];
    return null;
  }
  pitch.addEventListener('touchstart', function (e) {
    e.preventDefault(); lastTouch = Date.now();
    if (!gesture && e.touches.length === 1) down(e.touches[0], e.touches[0].identifier);
  }, false);
  pitch.addEventListener('touchmove', function (e) {
    var t = touchMatch(e.changedTouches);
    if (t) { e.preventDefault(); drag(t); }
  }, false);
  pitch.addEventListener('touchend', function (e) {
    var t = touchMatch(e.changedTouches);
    if (t) { e.preventDefault(); lastTouch = Date.now(); finish(t); }
  }, false);
  pitch.addEventListener('touchcancel', function () { gesture = null; render(); }, false);
  pitch.addEventListener('mousedown', function (e) {
    if (e.button !== 0 || Date.now() - lastTouch < 750) return;
    e.preventDefault(); down(e, null);
  }, false);
  window.addEventListener('mousemove', function (e) { if (gesture && gesture.finger === null) drag(e); }, false);
  window.addEventListener('mouseup', function (e) { if (gesture && gesture.finger === null) finish(e); }, false);

  byId('move').onclick = function () { setMode('move'); };
  byId('arrow').onclick = function () { setMode('arrow'); };
  byId('undo').onclick = function () {
    if (!undo.length) return;
    draft = undo.pop(); setMode(mode); persist(plays, 'Último cambio deshecho.');
  };
  byId('reset').onclick = function () {
    if (!window.confirm('¿Reiniciar el campo? Tus jugadas guardadas no se borran.')) return;
    commit(initial(), 'Campo reiniciado.'); setMode('move');
  };
  var form = byId('save-form'), title = byId('title'), panel = byId('library-panel');
  var libraryToggle = byId('library-toggle');
  function showLibrary(show) {
    panel.hidden = !show; libraryToggle.setAttribute('aria-expanded', show);
    if (show) renderLibrary();
  }
  function renderLibrary() {
    var list = byId('library');
    empty(list); byId('empty').hidden = plays.length > 0;
    plays.forEach(function (play, index) {
      var li = document.createElement('li'), name = document.createElement('strong');
      var open = document.createElement('button'), remove = document.createElement('button');
      name.textContent = play.title; open.textContent = 'Abrir'; open.type = 'button';
      remove.textContent = 'Borrar'; remove.type = 'button';
      remove.setAttribute('aria-label', 'Borrar ' + play.title);
      remove.onclick = function () {
        if (!window.confirm('¿Borrar la jugada «' + play.title + '»?')) return;
        var candidate = plays.slice();
        candidate.splice(index, 1);
        if (!persist(candidate, 'Jugada borrada.')) return;
        plays = candidate; renderLibrary(); libraryToggle.focus();
      };
      open.onclick = function () {
        showLibrary(false); setMode('move'); commit(copy(play.board), 'Jugada abierta.'); libraryToggle.focus();
      };
      li.appendChild(name); li.appendChild(open); li.appendChild(remove); list.appendChild(li);
    });
  }
  byId('save').onclick = function () { showLibrary(false); form.hidden = false; title.focus(); };
  byId('cancel').onclick = function () { form.hidden = true; byId('save').focus(); };
  libraryToggle.onclick = function () { form.hidden = true; showLibrary(panel.hidden); };
  form.onsubmit = function (e) {
    e.preventDefault();
    var name = title.value.trim().slice(0, 48);
    if (!name) { status('Escribe un nombre para la jugada.'); title.focus(); return; }
    if (plays.length >= 30) { status('Ya tienes 30 jugadas guardadas en esta pizarra.'); return; }
    var candidate = [{title: name, board: copy(draft)}].concat(plays);
    if (!persist(candidate, 'Jugada guardada.')) return;
    plays = candidate; title.value = ''; form.hidden = true; byId('save').focus();
  };
  render();
}());
