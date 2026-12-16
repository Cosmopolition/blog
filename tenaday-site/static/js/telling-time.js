/* Ten a Day · Telling Time
   One round = 10 questions, 6 seconds each (the first question waits for the
   first tap, like the other games). Mastered times live in localStorage under
   tenaday-time-v1; the chosen level lives under tenaday-time-v1-band.
   Nothing is sent anywhere. */
(function(){
  var KEY = 'tenaday-time-v1';
  var BAND_KEY = 'tenaday-time-v1-band';
  var TOTAL = 10, LIMIT = 6000;
  var ALL = [];
  for (var h = 1; h <= 12; h++) for (var m = 0; m < 60; m += 5) ALL.push([h, m]);

  /* Levels pick which times a round may draw from.
     Mastery is one shared 12 × 12 board (hours × five minutes), so a time lit
     in one level is lit everywhere. */
  var BANDS = {
    hours:   function(h, m){ return m === 0 || m === 30; },
    quarter: function(h, m){ return m % 15 === 0; },
    five:    function(h, m){ return true; }
  };
  var DEFAULT_BAND = 'hours';

  function keyOf(h, m){ return h + ',' + m; }
  function fmt(h, m){ return h + ':' + (m < 10 ? '0' + m : m); }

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

  var round = [], q = 0, correct = 0, phase = 'ready', answers = [];
  var raf = 0, t0 = 0, advanceTimer = 0;
  var choiceBtns = [];

  function $(id){ return document.getElementById(id); }
  var stage = $('stage'), fb = $('feedback'), timer = $('timer');
  var segs = Array.prototype.slice.call(timer.children);
  var choicesEl = $('choices');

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

  /* Clock face: 60 ticks, 12 numbers, two hands. */
  var CX = 120, CY = 118;
  function pt(r, deg){
    var a = (deg - 90) * Math.PI / 180;
    return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
  }
  var SVGNS = 'http://www.w3.org/2000/svg';
  function buildClock(){
    var ticks = $('clockTicks'), nums = $('clockNums');
    for (var i = 0; i < 60; i++){
      var major = i % 5 === 0;
      var p1 = pt(major ? 92 : 99, i * 6), p2 = pt(104, i * 6);
      var ln = document.createElementNS(SVGNS, 'line');
      ln.setAttribute('x1', p1[0].toFixed(1));
      ln.setAttribute('y1', p1[1].toFixed(1));
      ln.setAttribute('x2', p2[0].toFixed(1));
      ln.setAttribute('y2', p2[1].toFixed(1));
      ln.setAttribute('stroke', major ? '#17204A' : '#AEB8E8');
      ln.setAttribute('stroke-width', major ? '4.5' : '1.8');
      ln.setAttribute('stroke-linecap', 'round');
      ticks.appendChild(ln);
    }
    for (var n = 1; n <= 12; n++){
      var pos = pt(74, n * 30);
      var t = document.createElementNS(SVGNS, 'text');
      t.setAttribute('x', pos[0].toFixed(1));
      t.setAttribute('y', pos[1].toFixed(1));
      t.setAttribute('text-anchor', 'middle');
      t.setAttribute('dominant-baseline', 'central');
      t.setAttribute('font-family', 'Fredoka, sans-serif');
      t.setAttribute('font-weight', '600');
      t.setAttribute('font-size', '26');
      t.setAttribute('fill', '#17204A');
      t.textContent = n;
      nums.appendChild(t);
    }
  }
  function setClock(h, m){
    var hourDeg = (h % 12) * 30 + m * 0.5;
    $('hourHand').setAttribute('transform', 'rotate(' + hourDeg + ' ' + CX + ' ' + CY + ')');
    $('minuteHand').setAttribute('transform', 'rotate(' + (m * 6) + ' ' + CX + ' ' + CY + ')');
  }

  /* A strategy to rebuild the time, not just the answer again. */
  function hint(h, m){
    var next = h === 12 ? 1 : h + 1;
    if (m === 0) return 'The short hand points to ' + h + ' and the long hand points to 12 — ' + h + " o'clock.";
    if (m === 30) return 'The long hand points to 6 (6 × 5 = 30 minutes). The hour hand is halfway between ' + h + ' and ' + next + ' — half past ' + h + '.';
    var n = m / 5;
    return 'The long hand points to ' + n + ' (' + n + ' × 5 = ' + m + ' minutes). The hour hand is between ' + h + ' and ' + next + ', so the hour is ' + h + '.';
  }

  function shuffle(arr){
    var out = arr.slice();
    for (var i = out.length - 1; i > 0; i--){
      var j = Math.floor(Math.random() * (i + 1));
      var t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }

  /* Three plausible wrong times for a given time. */
  function makeChoices(h, m, lvl){
    var pool = [];
    function push(hh, mm){
      if (hh < 1 || hh > 12 || mm < 0 || mm > 55 || mm % 5 !== 0) return;
      if (hh === h && mm === m) return;
      for (var i = 0; i < pool.length; i++) if (pool[i][0] === hh && pool[i][1] === mm) return;
      pool.push([hh, mm]);
    }
    function pushMod(hh, mm){ push(hh, ((mm % 60) + 60) % 60); }
    if (lvl === 'hours'){
      push(h - 1, m); push(h + 1, m); push(h - 2, m); push(h + 2, m); push(h - 3, m); push(h + 3, m);
      push(h, m === 0 ? 30 : 0);
    } else if (lvl === 'quarter'){
      push(h - 1, m); push(h + 1, m); push(h - 2, m); push(h + 2, m);
      pushMod(h, m + 15); pushMod(h, m - 15);
      pushMod(h - 1, m + 15); pushMod(h + 1, m - 15);
      push(h, m === 0 ? 30 : 0);
    } else {
      push(h - 1, m); push(h + 1, m); push(h - 2, m); push(h + 2, m);
      pushMod(h, m + 5); pushMod(h, m - 5); pushMod(h, m + 10); pushMod(h, m - 10);
      pushMod(h, m + 30);
      pushMod(h - 1, m + 5); pushMod(h + 1, m - 5);
      pushMod(h + 1, m + 5); pushMod(h - 1, m - 5);
    }
    var wrong = shuffle(pool).slice(0, 3);
    var all = shuffle(wrong.concat([[h, m]]));
    var ci = 0;
    for (var j = 0; j < all.length; j++) if (all[j][0] === h && all[j][1] === m) ci = j;
    return { choices: all, correctIndex: ci };
  }

  /* Prefer times not yet lit inside the chosen level. */
  function randomRound(){
    var test = BANDS[band] || BANDS[DEFAULT_BAND];
    var unseen = [], seen = [];
    ALL.forEach(function(p){
      if (!test(p[0], p[1])) return;
      if (master[keyOf(p[0], p[1])]) seen.push(p); else unseen.push(p);
    });
    var ordered = shuffle(unseen).concat(shuffle(seen));
    var picked = ordered.slice(0, TOTAL);
    var k = 0;
    while (picked.length < TOTAL && ordered.length) picked.push(ordered[k++ % ordered.length]);
    return picked.map(function(p){
      var c = makeChoices(p[0], p[1], band);
      return { h: p[0], m: p[1], choices: c.choices, correctIndex: c.correctIndex };
    });
  }

  function buildChoices(item){
    choicesEl.innerHTML = '';
    choiceBtns = [];
    item.choices.forEach(function(c, i){
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'choice';
      b.setAttribute('data-i', i);
      b.setAttribute('data-time', fmt(c[0], c[1]));
      if (i === item.correctIndex) b.setAttribute('data-ok', '1');
      b.textContent = fmt(c[0], c[1]);
      choicesEl.appendChild(b);
      choiceBtns.push(b);
    });
  }

  function renderQuestion(){
    var item = round[q];
    setClock(item.h, item.m);
    buildChoices(item);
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

  function submit(timeout, idx){
    if (phase === 'done' || phase === 'feedback') return;
    phase = 'feedback';
    cancelAnimationFrame(raf);
    var item = round[q];
    var ok = !timeout && idx === item.correctIndex;
    if (ok){
      correct++;
      master[keyOf(item.h, item.m)] = 1;
      save();
    }
    answers[q] = { ok: ok };
    choiceBtns.forEach(function(btn, i){
      if (i === item.correctIndex) btn.classList.add('ok');
      else if (i === idx) btn.classList.add('no');
      else btn.classList.add('dim');
    });
    paintTimer(0);
    fb.className = 'feedback ' + (ok ? 'good' : 'bad');
    if (ok){
      fb.innerHTML = '<strong>Correct!</strong> ' + fmt(item.h, item.m) + '.';
    } else {
      fb.innerHTML = '<strong>' + (timeout ? "Time's up." : 'Not quite.') + '</strong> ' + fmt(item.h, item.m) + '. <span class="hint">' + hint(item.h, item.m) + '</span>';
    }
    renderProgress();
    renderGrid();
    advanceTimer = setTimeout(function(){
      q++;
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
      if (!ans.ok) missed.push(fmt(round[i].h, round[i].m));
    });
    $('doneMissed').textContent = missed.length ? 'See again: ' + missed.join(', ') + '.' : 'Clean sweep — all ten.';
    renderProgress();
    $('again').focus();
  }

  function startRound(list){
    clearTimeout(advanceTimer);
    cancelAnimationFrame(raf);
    answers = [];
    q = 0;
    correct = 0;
    round = list;
    phase = 'ready';
    stage.classList.remove('is-done');
    renderQuestion();
    fb.textContent = 'Read the clock. Tap the matching time.';
    fb.className = 'feedback';
    paintTimer(100);
  }

  choicesEl.addEventListener('click', function(e){
    var btn = e.target.closest('button.choice');
    if (!btn) return;
    if (phase !== 'ready' && phase !== 'active') return;
    submit(false, Number(btn.getAttribute('data-i')));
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

  $('again').addEventListener('click', function(){ startRound(randomRound()); });

  /* 12 × 12 board: rows are hours 1–12, columns are minutes 00–55. */
  function buildGrid(){
    var grid = $('grid'), hh, mm;
    var corner = document.createElement('span');
    corner.className = 'ghead';
    grid.appendChild(corner);
    for (mm = 0; mm < 60; mm += 5){
      var ch = document.createElement('span');
      ch.className = 'ghead';
      ch.textContent = mm < 10 ? '0' + mm : String(mm);
      grid.appendChild(ch);
    }
    for (hh = 1; hh <= 12; hh++){
      var rh = document.createElement('span');
      rh.className = 'ghead';
      rh.textContent = hh;
      grid.appendChild(rh);
      for (mm = 0; mm < 60; mm += 5){
        var c = document.createElement('span');
        c.className = 'gcell';
        c.setAttribute('data-h', hh);
        c.setAttribute('data-m', mm);
        c.setAttribute('data-g', hh <= 3 ? 1 : hh <= 6 ? 2 : hh <= 9 ? 3 : 4);
        c.title = fmt(hh, mm);
        grid.appendChild(c);
      }
    }
  }
  function renderGrid(){
    var grid = $('grid'), lit = 0;
    grid.querySelectorAll('.gcell').forEach(function(cell){
      var hh = Number(cell.getAttribute('data-h')), mm = Number(cell.getAttribute('data-m'));
      var on = !!master[keyOf(hh, mm)];
      cell.classList.toggle('lit', on);
      if (on) lit++;
    });
    $('litCount').textContent = lit;
    grid.setAttribute('aria-label', 'A 12 by 12 time board made of tiles: hours 1 to 12 down the side, minutes from 00 to 55 across the top. ' + lit + ' of 144 times are lit.');
  }

  $('reset').addEventListener('click', function(){
    master = {};
    save();
    renderGrid();
  });

  buildClock();
  buildGrid();
  paintBands();
  startRound(randomRound());
  renderGrid();
})();