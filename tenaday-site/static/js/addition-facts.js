/* Ten a Day · Addition Facts
   One round = 10 questions, 6 seconds each, started by the first digit.
   Mastered facts live in localStorage under tenaday-add-v1; the chosen level
   lives under tenaday-add-v1-band. Nothing is sent anywhere. */
(function(){
  var KEY = 'tenaday-add-v1';
  var BAND_KEY = 'tenaday-add-v1-band';
  var TOTAL = 10, LIMIT = 6000;
  var ALL = [];
  for (var a = 1; a <= 10; a++) for (var b = 1; b <= 10; b++) ALL.push([a, b]);

  /* A level picks which facts a round may draw from.
     Mastery is one shared 10 × 10 board, so a sum lit in one level is lit everywhere. */
  var BANDS = {
    within5:  function(a, b){ return a + b <= 5; },
    make10:   function(a, b){ return a + b === 10; },
    within10: function(a, b){ return a + b <= 10; },
    within20: function(a, b){ return true; }
  };
  var DEFAULT_BAND = 'within10';

  function keyOf(a, b){ return a + ',' + b; }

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

  /* A strategy to rebuild the answer, not just the answer again. */
  function hint(a, b){
    var sum = a + b;
    if (a === b) return 'Double ' + a + ' is ' + sum + '.';
    if (sum > 10){
      var need = 10 - a, rest = b - need;
      if (need > 0 && rest > 0) return a + ' + ' + need + ' = 10, then + ' + rest + ' = ' + sum + '.';
      need = 10 - b; rest = a - need;
      if (need > 0 && rest > 0) return b + ' + ' + need + ' = 10, then + ' + rest + ' = ' + sum + '.';
    }
    var lo = Math.min(a, b), hi = Math.max(a, b);
    if (lo >= 4 && hi - lo === 1) return lo + ' + ' + lo + ' = ' + (lo + lo) + ', add 1.';
    if (b > 1) return a + ' + ' + (b - 1) + ' = ' + (sum - 1) + ', add 1.';
    return 'Count on 1 from ' + a + '.';
  }

  function submit(timeout){
    if (phase !== 'active') return;
    phase = 'feedback';
    cancelAnimationFrame(raf);
    var a = round[q][0], b = round[q][1];
    var ok = !timeout && entry !== '' && Number(entry) === a + b;
    if (ok){
      correct++;
      master[keyOf(a, b)] = 1;
      master[keyOf(b, a)] = 1;
      save();
    }
    answers[q] = { ok: ok };
    ansEl.textContent = String(a + b);
    ansEl.classList.remove('empty');
    eq.classList.add(ok ? 'ok' : 'no');
    paintTimer(0);
    fb.className = 'feedback ' + (ok ? 'good' : 'bad');
    if (ok){
      fb.innerHTML = '<strong>Correct!</strong> ' + a + ' + ' + b + ' = ' + (a + b) + '.';
    } else {
      fb.innerHTML = '<strong>' + (timeout ? "Time's up." : 'Not quite.') + '</strong> ' + a + ' + ' + b + ' = ' + (a + b) + '. <span class="hint">' + hint(a, b) + '</span>';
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
      if (!ans.ok) missed.push(round[i][0] + ' + ' + round[i][1]);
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

  /* Prefer sums not yet lit inside the chosen level. a + b and b + a count as
     one fact, so a round never asks both — they light the same two tiles.
     Narrow levels (Within 5, Make ten) hold fewer than ten facts, so the round
     cycles through them again; that repetition is the point at that stage. */
  function randomRound(){
    var test = BANDS[band] || BANDS[DEFAULT_BAND];
    var unseen = [], seen = [];
    ALL.forEach(function(p){
      if (p[0] > p[1]) return;
      if (!test(p[0], p[1])) return;
      if (master[keyOf(p[0], p[1])]) seen.push(p); else unseen.push(p);
    });
    var ordered = shuffle(unseen).concat(shuffle(seen));
    var out = [], bag = [];
    while (out.length < TOTAL){
      if (!bag.length) bag = shuffle(ordered);
      var p = bag.shift();
      out.push(Math.random() < .5 ? [p[1], p[0]] : [p[0], p[1]]);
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
      if (ev.detail) btn.blur();  /* pointer pick: give the keyboard back to the game */
    });
  });

  document.addEventListener('keydown', function(e){
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Enter'){
      var t = e.target;
      /* Let the level buttons (and Again / Reset) take Enter themselves. */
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
    var grid = $('grid'), a, b;
    var corner = document.createElement('span');
    corner.className = 'ghead';
    grid.appendChild(corner);
    for (b = 1; b <= 10; b++){
      var h = document.createElement('span');
      h.className = 'ghead';
      h.textContent = b;
      grid.appendChild(h);
    }
    for (a = 1; a <= 10; a++){
      var rh = document.createElement('span');
      rh.className = 'ghead';
      rh.textContent = a;
      grid.appendChild(rh);
      for (b = 1; b <= 10; b++){
        var c = document.createElement('span');
        c.className = 'gcell';
        c.setAttribute('data-a', a);
        c.setAttribute('data-b', b);
        c.setAttribute('data-g', a <= 3 ? 1 : a <= 6 ? 2 : a <= 8 ? 3 : 4);
        c.title = a + ' + ' + b + ' = ' + (a + b);
        grid.appendChild(c);
      }
    }
  }
  function renderGrid(){
    var grid = $('grid'), lit = 0;
    grid.querySelectorAll('.gcell').forEach(function(cell){
      var a = Number(cell.getAttribute('data-a')), b = Number(cell.getAttribute('data-b'));
      var on = !!master[keyOf(a, b)];
      cell.classList.toggle('lit', on);
      cell.textContent = on ? String(a + b) : '';
      if (on) lit++;
    });
    $('litCount').textContent = lit;
    grid.setAttribute('aria-label', 'A 10 by 10 addition table made of tiles. ' + lit + ' of 100 facts are lit.');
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
