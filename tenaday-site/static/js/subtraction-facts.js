/* Ten a Day · Subtraction Facts
   One round = 10 questions, 6 seconds each, started by the first digit.
   Mastered facts live in localStorage under tenaday-sub-v1; the chosen level
   lives under tenaday-sub-v1-band. Nothing is sent anywhere. */
(function(){
  var KEY = 'tenaday-sub-v1';
  var BAND_KEY = 'tenaday-sub-v1-band';
  var TOTAL = 10, LIMIT = 6000;

  /* Every fact is a pair: take away s, leave d, start from s + d.
     Such a pair is the same as s + d and covers everything within 20 whose
     parts are both 1 to 10 (100 facts, one tile each). */
  var BANDS = {
    within5:  function(s, d){ return s + d <= 5; },
    within10: function(s, d){ return s + d <= 10; },
    within20: function(s, d){ return true; },
    missing:  function(s, d){ return true; }
  };
  var DEFAULT_BAND = 'within10';

  function keyOf(s, d){ return s + ',' + d; }

  var master = {};
  try {
    var raw = localStorage.getItem(KEY);
    var parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) master = parsed;
  } catch (e) { master = {}; }
  function save(){ try { localStorage.setItem(KEY, JSON.stringify(master)); } catch (e) {} }

  var band = DEFAULT_BAND;
  try {
    var savedBand = localStorage.getItem(BAND_KEY);
    if (savedBand && BANDS[savedBand]) band = savedBand;
  } catch (e) {}

  var round = [], q = 0, entry = '', correct = 0, phase = 'ready', answers = [];
  var raf = 0, t0 = 0, advanceTimer = 0;

  function $(id){ return document.getElementById(id); }
  var stage = $('stage'), eq = $('eq'), eqA = $('eqA'), eqB = $('eqB'), eqOp = $('eqOp'), eqEq = $('eqEq');
  var ansEl = $('eqAns'), fb = $('feedback'), timer = $('timer');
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

  var PARTS = [eqA, eqOp, eqB, eqEq, ansEl];
  function setOrder(order){
    PARTS.forEach(function(el, i){ el.style.order = order ? order[i] : ''; });
  }

  /* Question forms. res: m − s = ?   sub: m − ? = d   min: ? − s = d
     The answer box (#eqAns) slides into whichever slot is missing. */
  function renderQuestion(){
    var it = round[q], s = it.s, d = it.d, m = s + d;
    eq.classList.remove('ok', 'no');
    if (it.mode === 'sub'){
      eqA.textContent = m;
      eqB.textContent = d;
      setOrder([1, 2, 5, 4, 3]);
    } else if (it.mode === 'min'){
      eqA.textContent = d;
      eqB.textContent = s;
      setOrder([5, 2, 3, 4, 1]);
    } else {
      eqA.textContent = m;
      eqB.textContent = s;
      setOrder(null);
    }
    ansEl.textContent = entry || '?';
    ansEl.classList.toggle('empty', !entry);
    $('qNow').textContent = q + 1;
    paintTimer(100);
    fb.textContent = 'Tap a number to start the clock.';
    fb.className = 'feedback';
    renderProgress();
    renderGrid();
  }

  function expectedOf(it){
    if (it.mode === 'sub') return it.s;
    if (it.mode === 'min') return it.s + it.d;
    return it.d;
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

  /* A strategy to rebuild the answer, not just the answer again. */
  function hint(m, s, d){
    if (s === 1) return 'Count back 1 from ' + m + ': ' + d + '.';
    if (s === 2) return 'Count back 2 from ' + m + ': ' + d + '.';
    if (s === d) return 'Double ' + d + ' is ' + m + ', so half of ' + m + ' is ' + d + '.';
    if (m > 10 && d < 10){
      var to10 = m - 10;
      if (s > to10) return m + ' − ' + to10 + ' = 10, then take away ' + (s - to10) + ' more = ' + d + '.';
    }
    if (m === 10) return 'Make ten: ' + s + ' + ' + d + ' = 10.';
    return 'Think: ' + s + ' + ' + d + ' = ' + m + '.';
  }

  function showSolved(it){
    var s = it.s, d = it.d, m = s + d;
    setOrder(null);
    eqA.textContent = m;
    eqOp.textContent = '−';
    eqB.textContent = s;
    eqEq.textContent = '=';
    ansEl.textContent = String(d);
    ansEl.classList.remove('empty');
  }

  function submit(timeout){
    if (phase !== 'active') return;
    phase = 'feedback';
    cancelAnimationFrame(raf);
    var it = round[q], s = it.s, d = it.d, m = s + d;
    var ok = !timeout && entry !== '' && Number(entry) === expectedOf(it);
    if (ok){
      correct++;
      master[keyOf(s, d)] = 1;
      save();
    }
    answers[q] = { ok: ok };
    showSolved(it);
    eq.classList.add(ok ? 'ok' : 'no');
    paintTimer(0);
    fb.className = 'feedback ' + (ok ? 'good' : 'bad');
    if (ok){
      fb.innerHTML = '<strong>Correct!</strong> ' + m + ' − ' + s + ' = ' + d + '.';
    } else {
      fb.innerHTML = '<strong>' + (timeout ? "Time's up." : 'Not quite.') + '</strong> ' + m + ' − ' + s + ' = ' + d + '. <span class="hint">' + hint(m, s, d) + '</span>';
    }
    renderProgress();
    renderGrid();
    advanceTimer = setTimeout(function(){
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
      if (!ans.ok) missed.push((round[i].s + round[i].d) + ' − ' + round[i].s);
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

  /* Prefer facts not yet lit inside the chosen level. */
  function randomRound(){
    var test = BANDS[band] || BANDS[DEFAULT_BAND];
    var unseen = [], seen = [];
    for (var s = 1; s <= 10; s++){
      for (var d = 1; d <= 10; d++){
        if (!test(s, d)) continue;
        if (master[keyOf(s, d)]) seen.push([s, d]); else unseen.push([s, d]);
      }
    }
    var ordered = shuffle(unseen).concat(shuffle(seen));
    var out = [], bag = [];
    while (out.length < TOTAL){
      if (!bag.length) bag = shuffle(ordered);
      var p = bag.shift();
      out.push({ s: p[0], d: p[1], mode: 'res' });
    }
    if (band === 'missing'){
      var base = ['res', 'sub', 'min'];
      var modes = shuffle(base.concat(base, base, [base[Math.floor(Math.random() * 3)]]));
      out.forEach(function(it, i){ it.mode = modes[i]; });
    }
    return out;
  }

  function startRound(list){
    clearTimeout(advanceTimer);
    cancelAnimationFrame(raf);
    answers = [];
    q = 0;
    entry = '';
    correct = 0;
    round = list;
    phase = 'ready';
    stage.classList.remove('is-done');
    renderQuestion();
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

  var bandBtns = Array.prototype.slice.call(document.querySelectorAll('.band'));
  function paintBands(){
    bandBtns.forEach(function(btn){
      btn.setAttribute('aria-pressed', btn.getAttribute('data-band') === band ? 'true' : 'false');
    });
  }
  function chooseBand(next){
    if (!BANDS[next] || next === band) return;
    band = next;
    try { localStorage.setItem(BAND_KEY, band); } catch (e) {}
    paintBands();
    startRound(randomRound());
  }
  bandBtns.forEach(function(btn){
    btn.addEventListener('click', function(ev){
      chooseBand(btn.getAttribute('data-band'));
      if (ev.detail) btn.blur();
    });
  });

  document.addEventListener('keydown', function(e){
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Enter'){
      var t = e.target;
      if (t && t.closest && t.closest('button') && !t.closest('#pad')) return;
      pressCheck();
      e.preventDefault();
      return;
    }
    if (e.key === 'Backspace'){ pressBack(); e.preventDefault(); }
    else if (/^[0-9]$/.test(e.key)){
      var active = document.activeElement;
      if (active && active.classList && active.classList.contains('band')) active.blur();
      pressDigit(e.key);
      e.preventDefault();
    }
  });
  $('again').addEventListener('click', function(){ startRound(randomRound()); });

  function buildGrid(){
    var grid = $('grid'), s, d;
    var corner = document.createElement('span');
    corner.className = 'ghead';
    grid.appendChild(corner);
    for (d = 1; d <= 10; d++){
      var h = document.createElement('span');
      h.className = 'ghead';
      h.textContent = d;
      grid.appendChild(h);
    }
    for (s = 1; s <= 10; s++){
      var rh = document.createElement('span');
      rh.className = 'ghead';
      rh.textContent = s;
      grid.appendChild(rh);
      for (d = 1; d <= 10; d++){
        var c = document.createElement('span');
        c.className = 'gcell';
        c.setAttribute('data-s', s);
        c.setAttribute('data-d', d);
        c.setAttribute('data-g', s <= 3 ? 1 : s <= 6 ? 2 : s <= 8 ? 3 : 4);
        c.title = (s + d) + ' − ' + s + ' = ' + d;
        grid.appendChild(c);
      }
    }
  }
  function renderGrid(){
    var grid = $('grid'), lit = 0;
    grid.querySelectorAll('.gcell').forEach(function(cell){
      var s = Number(cell.getAttribute('data-s')), d = Number(cell.getAttribute('data-d'));
      var on = !!master[keyOf(s, d)];
      cell.classList.toggle('lit', on);
      cell.textContent = on ? String(s + d) : '';
      if (on) lit++;
    });
    $('litCount').textContent = lit;
    grid.setAttribute('aria-label', 'A 10 by 10 subtraction table made of tiles. ' + lit + ' of 100 facts are lit.');
  }

  $('reset').addEventListener('click', function(){
    master = {};
    save();
    renderGrid();
  });

  buildGrid();
  paintBands();
  startRound(randomRound());
  renderGrid();
})();
