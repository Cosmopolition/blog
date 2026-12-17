/* Ten a Day · Division Facts
   One round = 10 questions, 6 seconds each, started by the first digit.
   Mastered facts live in localStorage under tenaday-div-v1. Nothing is sent anywhere. */
(function(){
  var KEY = 'tenaday-div-v1';
  var TOTAL = 10, LIMIT = 6000;

  /* A fact is a pair: divisor d and quotient r; the number you start from is d × r.
     Every tile is one division fact (12 ÷ 3 and 12 ÷ 4 are different facts). */
  var ALL = [];
  for (var d = 1; d <= 12; d++) for (var r = 1; r <= 12; r++) ALL.push([d, r]);
  function keyOf(d, r){ return d + ',' + r; }

  var master = {};
  try {
    var raw = localStorage.getItem(KEY);
    var parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) master = parsed;
  } catch (e) { master = {}; }
  function save(){ try { localStorage.setItem(KEY, JSON.stringify(master)); } catch (e) {} }

  var round = [], q = 0, entry = '', correct = 0, phase = 'ready', answers = [];
  var raf = 0, t0 = 0;

  function $(id){ return document.getElementById(id); }
  var stage = $('stage'), eq = $('eq'), ansEl = $('eqAns'), fb = $('feedback'), timer = $('timer');
  var segs = Array.prototype.slice.call(timer.children);

  var blocks = $('blocks');
  for (var i = 0; i < TOTAL; i++){ var b = document.createElement('span'); b.className = 'blk'; blocks.appendChild(b); }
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
    var d = round[q][0], r = round[q][1];
    $('eqA').textContent = d * r;
    $('eqB').textContent = d;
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

  /* Division as a missing factor: the times-table fact is the way back. */
  function hint(d, r){
    var n = d * r;
    return 'Think: ' + d + ' × ? = ' + n + '. ' + d + ' × ' + r + ' = ' + n + '.';
  }

  function submit(timeout){
    if (phase !== 'active') return;
    phase = 'feedback';
    cancelAnimationFrame(raf);
    var d = round[q][0], r = round[q][1], n = d * r;
    var ok = !timeout && entry !== '' && Number(entry) === r;
    if (ok){
      correct++;
      master[keyOf(d, r)] = 1;
      save();
    }
    answers[q] = { ok: ok };
    ansEl.textContent = String(r);
    ansEl.classList.remove('empty');
    eq.classList.add(ok ? 'ok' : 'no');
    paintTimer(0);
    fb.className = 'feedback ' + (ok ? 'good' : 'bad');
    if (ok){
      fb.innerHTML = '<strong>Correct!</strong> ' + n + ' ÷ ' + d + ' = ' + r + '.';
    } else {
      fb.innerHTML = '<strong>' + (timeout ? "Time's up." : 'Not quite.') + '</strong> ' + n + ' ÷ ' + d + ' = ' + r + '. <span class="hint">' + hint(d, r) + '</span>';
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
      if (!ans.ok) missed.push((round[i][0] * round[i][1]) + ' ÷ ' + round[i][0]);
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

  /* Prefer facts not yet lit, among the ones worth practicing (divisor and answer
     both above 2). If unlit facts run out, reuse lit ones, then the easy ÷1 / ÷2
     rows and answers. */
  function randomRound(){
    var unseen = [], seen = [], easy = [];
    ALL.forEach(function(p){
      if (p[0] > 2 && p[1] > 2){
        if (master[keyOf(p[0], p[1])]) seen.push(p); else unseen.push(p);
      } else easy.push(p);
    });
    return shuffle(unseen).concat(shuffle(seen), shuffle(easy)).slice(0, TOTAL);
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
    var grid = $('grid'), d, r;
    var corner = document.createElement('span');
    corner.className = 'ghead';
    grid.appendChild(corner);
    for (r = 1; r <= 12; r++){
      var h = document.createElement('span');
      h.className = 'ghead';
      h.textContent = r;
      grid.appendChild(h);
    }
    for (d = 1; d <= 12; d++){
      var rh = document.createElement('span');
      rh.className = 'ghead';
      rh.textContent = d;
      grid.appendChild(rh);
      for (r = 1; r <= 12; r++){
        var c = document.createElement('span');
        c.className = 'gcell';
        c.setAttribute('data-d', d);
        c.setAttribute('data-r', r);
        c.setAttribute('data-g', d <= 3 ? 1 : d <= 6 ? 2 : d <= 9 ? 3 : 4);
        c.title = (d * r) + ' ÷ ' + d + ' = ' + r;
        grid.appendChild(c);
      }
    }
  }
  function renderGrid(){
    var grid = $('grid'), lit = 0;
    grid.querySelectorAll('.gcell').forEach(function(cell){
      var d = Number(cell.getAttribute('data-d')), r = Number(cell.getAttribute('data-r'));
      var on = !!master[keyOf(d, r)];
      cell.classList.toggle('lit', on);
      cell.textContent = on ? String(d * r) : '';
      if (on) lit++;
    });
    $('litCount').textContent = lit;
    grid.setAttribute('aria-label', 'A 12 by 12 division table made of tiles. ' + lit + ' of 144 facts are lit.');
  }

  $('reset').addEventListener('click', function(){
    master = {};
    save();
    renderGrid();
  });

  buildGrid();
  startRound(randomRound());
  renderGrid();
})();
