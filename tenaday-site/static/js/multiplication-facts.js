/* Ten a Day · Multiplication Facts
   One round = 10 questions, 6 seconds each, started by the first digit.
   Mastered facts live in localStorage under tenaday-mul-v1; nothing is sent anywhere. */
(function(){
  var KEY = 'tenaday-mul-v1';
  var ALL = [];
  for (var a = 1; a <= 12; a++) for (var b = 1; b <= 12; b++) ALL.push([a, b]);
  function keyOf(a, b){ return a + ',' + b; }

  var master = {};
  try {
    var raw = localStorage.getItem(KEY);
    var parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) master = parsed;
  } catch (e) { master = {}; }
  function save(){ try { localStorage.setItem(KEY, JSON.stringify(master)); } catch (e) {} }

  var TOTAL = 10, LIMIT = 6000;
  var round = [], q = 0, entry = '', correct = 0, phase = 'ready', answers = [];
  var raf = 0, t0 = 0;

  function $(id){ return document.getElementById(id); }
  var stage = $('stage'), eq = $('eq'), ansEl = $('eqAns'), fb = $('feedback'), timer = $('timer');
  var segs = Array.prototype.slice.call(timer.children);

  var blocks = $('blocks');
  for (var i = 0; i < TOTAL; i++){ var d = document.createElement('span'); d.className = 'blk'; blocks.appendChild(d); }
  var blks = Array.prototype.slice.call(blocks.children);

  function renderProgress(){
    blks.forEach(function(el, i){
      el.classList.remove('good', 'bad', 'now');
      if (answers[i]) el.classList.add(answers[i].ok ? 'good' : 'bad');
      if (i === q && phase !== 'done') el.classList.add('now');
    });
  }
  function paintTimer(pct){
    var lit = Math.ceil(pct / 100 * 6);
    segs.forEach(function(s, i){ s.classList.toggle('off', i >= lit); });
  }

  function renderQuestion(){
    var a = round[q][0], b = round[q][1];
    $('eqA').textContent = a;
    $('eqB').textContent = b;
    ansEl.textContent = entry || '?';
    ansEl.classList.toggle('empty', !entry);
    eq.classList.remove('ok', 'no');
    $('qNow').textContent = q + 1;
    paintTimer(100);
    fb.textContent = '';
    fb.className = 'feedback';
    renderProgress();
    renderGrid();
  }

  function begin(){
    phase = 'active';
    t0 = performance.now();
    function tick(now){
      if (phase !== 'active') return;
      var left = Math.max(0, LIMIT - (now - t0));
      paintTimer(left / LIMIT * 100);
      if (left <= 0){ submit(true); return; }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
  }

  function hint(a, b){
    if (b > 1) return a + ' × ' + (b - 1) + ' = ' + (a * (b - 1)) + ', add ' + a + '.';
    if (a > 1) return (a - 1) + ' × ' + b + ' = ' + ((a - 1) * b) + ', add ' + b + '.';
    return a + ' × ' + b + ' = ' + (a * b) + '.';
  }

  function submit(timeout){
    if (phase !== 'active') return;
    phase = 'feedback';
    cancelAnimationFrame(raf);
    var a = round[q][0], b = round[q][1];
    var ok = !timeout && entry !== '' && Number(entry) === a * b;
    if (ok){
      correct++;
      master[keyOf(a, b)] = 1;
      master[keyOf(b, a)] = 1;
      save();
    }
    answers[q] = { ok: ok };
    ansEl.textContent = String(a * b);
    ansEl.classList.remove('empty');
    eq.classList.add(ok ? 'ok' : 'no');
    paintTimer(0);
    fb.className = 'feedback ' + (ok ? 'good' : 'bad');
    if (ok){
      fb.innerHTML = '<strong>Correct!</strong> ' + a + ' × ' + b + ' = ' + (a * b) + '.';
    } else {
      fb.innerHTML = '<strong>' + (timeout ? "Time's up." : 'Not quite.') + '</strong> ' + a + ' × ' + b + ' = ' + (a * b) + '. <span class="hint">' + hint(a, b) + '</span>';
    }
    renderProgress();
    renderGrid();
    setTimeout(function(){
      q++;
      entry = '';
      if (q >= TOTAL){ finish(); }
      else { renderQuestion(); begin(); }
    }, ok ? 750 : 1900);
  }

  function finish(){
    phase = 'done';
    stage.classList.add('is-done');
    $('scoreNum').textContent = correct;
    $('doneMsg').textContent = correct >= 9 ? 'Sharp!' : correct >= 7 ? 'Nice work!' : 'Good practice.';
    var missed = [];
    answers.forEach(function(ans, i){
      if (!ans.ok) missed.push(round[i][0] + ' × ' + round[i][1]);
    });
    $('doneMissed').textContent = missed.length ? 'See again: ' + missed.join(', ') + '.' : 'Clean sweep — all ten.';
    renderProgress();
    $('again').focus();
  }

  function shuffle(arr){
    var out = arr.slice();
    for (var i = out.length - 1; i > 0; i--){
      var j = Math.floor(Math.random() * (i + 1));
      var t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }

  /* Prefer facts not yet lit, among the ones worth practicing (both factors > 2).
     Count a × b and b × a as one fact, so a round never asks both — they light the
     same two tiles. If unlit facts run out, reuse lit ones, then the easy 1/2 rows.
     Each pick is shown in a random order. */
  function randomRound(){
    var unseen = [], seen = [], easy = [];
    ALL.forEach(function(p){
      if (p[0] > p[1]) return;
      if (p[0] > 2){
        if (master[keyOf(p[0], p[1])]) seen.push(p); else unseen.push(p);
      } else easy.push(p);
    });
    var picked = shuffle(unseen).concat(shuffle(seen), shuffle(easy)).slice(0, TOTAL);
    return picked.map(function(p){
      return Math.random() < .5 ? [p[1], p[0]] : [p[0], p[1]];
    });
  }

  function startRound(list){
    answers = [];
    q = 0;
    entry = '';
    correct = 0;
    round = list;
    phase = 'ready';
    stage.classList.remove('is-done');
    renderQuestion();
    fb.textContent = 'Tap a number to start the clock.';
    fb.className = 'feedback';
    paintTimer(100);
  }

  function pressDigit(d){
    if (phase === 'done' || phase === 'feedback') return;
    if (phase === 'ready') begin();
    if (entry.length >= 3) return;
    entry += d;
    ansEl.textContent = entry;
    ansEl.classList.remove('empty');
  }
  function pressBack(){
    if (phase === 'done' || phase === 'feedback' || !entry) return;
    entry = entry.slice(0, -1);
    ansEl.textContent = entry || '?';
    ansEl.classList.toggle('empty', !entry);
  }
  function pressCheck(){
    if (phase === 'done' || phase === 'feedback') return;
    if (phase === 'ready'){
      if (!entry) return;
      begin();
    }
    if (entry !== '') submit(false);
  }

  $('pad').addEventListener('click', function(e){
    var btn = e.target.closest('button');
    if (!btn) return;
    var k = btn.getAttribute('data-k');
    if (k === 'back') pressBack();
    else if (k === 'check') pressCheck();
    else pressDigit(k);
  });
  document.addEventListener('keydown', function(e){
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[0-9]$/.test(e.key)){ pressDigit(e.key); e.preventDefault(); }
    else if (e.key === 'Backspace'){ pressBack(); e.preventDefault(); }
    else if (e.key === 'Enter'){ pressCheck(); e.preventDefault(); }
  });
  $('again').addEventListener('click', function(){ startRound(randomRound()); });

  function buildGrid(){
    var grid = $('grid'), a, b;
    var corner = document.createElement('span');
    corner.className = 'ghead';
    grid.appendChild(corner);
    for (b = 1; b <= 12; b++){
      var h = document.createElement('span');
      h.className = 'ghead';
      h.textContent = b;
      grid.appendChild(h);
    }
    for (a = 1; a <= 12; a++){
      var rh = document.createElement('span');
      rh.className = 'ghead';
      rh.textContent = a;
      grid.appendChild(rh);
      for (b = 1; b <= 12; b++){
        var c = document.createElement('span');
        c.className = 'gcell';
        c.setAttribute('data-a', a);
        c.setAttribute('data-b', b);
        c.setAttribute('data-g', a <= 3 ? 1 : a <= 6 ? 2 : a <= 9 ? 3 : 4);
        c.title = a + ' × ' + b + ' = ' + (a * b);
        grid.appendChild(c);
      }
    }
  }
  function renderGrid(){
    var grid = $('grid'), lit = 0;
    grid.querySelectorAll('.gcell').forEach(function(cell){
      var on = !!master[keyOf(Number(cell.getAttribute('data-a')), Number(cell.getAttribute('data-b')))];
      cell.classList.toggle('lit', on);
      cell.textContent = on ? cell.getAttribute('data-a') * cell.getAttribute('data-b') : '';
      if (on) lit++;
    });
    $('litCount').textContent = lit;
    grid.setAttribute('aria-label', 'A 12 by 12 multiplication table made of tiles. ' + lit + ' of 144 facts are lit.');
  }

  $('reset').addEventListener('click', function(){
    master = {};
    save();
    renderGrid();
  });

  buildGrid();
  startRound(randomRound());
})();
