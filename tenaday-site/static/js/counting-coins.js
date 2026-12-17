/* Ten a Day · Counting Coins
   One round = 10 questions, 6 seconds each, started by the first digit.
   Mastered totals (1 to 100 cents) live in localStorage under tenaday-coins-v1;
   the chosen level lives under tenaday-coins-v1-band. Nothing is sent anywhere. */
(function(){
  var KEY = 'tenaday-coins-v1';
  var BAND_KEY = 'tenaday-coins-v1-band';
  var TOTAL = 10, LIMIT = 6000;

  var BANDS = { pennies: 1, dimes: 1, quarters: 1 };
  var DEFAULT_BAND = 'dimes';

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
  for (var i = 0; i < TOTAL; i++){ var b = document.createElement('span'); b.className = 'blk'; blocks.appendChild(b); }
  var blks = Array.prototype.slice.call(blocks.children);

  /* ---------- coins ---------- */
  var LOOK = {
    25: { cls: 'quarter', r: 30, rim: '#8B98B4', face: '#D9E0EE', ring: '#B6C2D8', ink: '#17204A', text: '25¢', fs: 17 },
    10: { cls: 'dime',    r: 22, rim: '#8B98B4', face: '#D9E0EE', ring: '#B6C2D8', ink: '#17204A', text: '10¢', fs: 14 },
    5:  { cls: 'nickel',  r: 27, rim: '#8B98B4', face: '#D9E0EE', ring: '#B6C2D8', ink: '#17204A', text: '5¢',  fs: 19 },
    1:  { cls: 'penny',   r: 24, rim: '#9A5234', face: '#CB7A50', ring: '#AF5F3C', ink: '#FFF4E0', text: '1¢',  fs: 20 }
  };
  var NAMES = {
    25: ['quarter', 'quarters'],
    10: ['dime', 'dimes'],
    5:  ['nickel', 'nickels'],
    1:  ['penny', 'pennies']
  };
  var DENOMS = [25, 10, 5, 1];

  function coinSvg(v){
    var c = LOOK[v], cy = 29;
    return '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<circle cx="32" cy="34" r="' + c.r + '" fill="' + c.rim + '"/>' +
      '<circle cx="32" cy="' + cy + '" r="' + c.r + '" fill="' + c.face + '"/>' +
      '<circle cx="32" cy="' + cy + '" r="' + (c.r - 5) + '" fill="none" stroke="' + c.ring + '" stroke-width="1.6"/>' +
      '<text x="32" y="' + (cy + Math.round(c.fs * 0.36)) + '" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="' + c.fs + '" fill="' + c.ink + '">' + c.text + '</text>' +
      '</svg>';
  }

  function countOf(coins, v){
    var n = 0;
    for (var i = 0; i < coins.length; i++) if (coins[i] === v) n++;
    return n;
  }
  function sum(coins){
    var t = 0;
    for (var i = 0; i < coins.length; i++) t += coins[i];
    return t;
  }
  function between(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }

  /* A coin set for the current level, or null if the random draw did not fit. */
  function makeSet(){
    for (var tries = 0; tries < 60; tries++){
      var n, opts, coins = [], total = 0, i, v;
      if (band === 'pennies'){
        n = between(2, 5);
        opts = [1, 5];
      } else if (band === 'dimes'){
        n = between(3, 6);
        opts = [1, 5, 10];
      } else {
        n = between(2, 6);
        opts = [1, 5, 10, 25];
      }
      for (i = 0; i < n; i++){
        v = opts[Math.floor(Math.random() * opts.length)];
        coins.push(v);
        total += v;
      }
      if (band === 'pennies'){
        if (total > 25) continue;
      } else if (band === 'dimes'){
        if (countOf(coins, 10) === 0 || countOf(coins, 10) === n) continue;
        if (total > 50) continue;
      } else {
        if (countOf(coins, 25) === 0) continue;
        if (total > 100) continue;
      }
      coins.sort(function(x, y){ return y - x; });
      return coins;
    }
    return null;
  }

  function renderCoins(coins){
    var wrap = $('coins');
    wrap.innerHTML = '';
    var label = [];
    DENOMS.forEach(function(v){
      var c = countOf(coins, v);
      if (c) label.push(c + ' ' + NAMES[v][c > 1 ? 1 : 0]);
    });
    wrap.setAttribute('aria-label', label.join(', '));
    coins.forEach(function(v){
      var el = document.createElement('span');
      el.className = 'coin coin--' + LOOK[v].cls;
      el.setAttribute('data-v', v);
      el.innerHTML = coinSvg(v);
      wrap.appendChild(el);
    });
    wrap.setAttribute('data-count', coins.length);
  }

  /* A strategy to rebuild the total: count by coin value. */
  function hint(coins){
    var parts = [];
    DENOMS.forEach(function(v){
      var c = countOf(coins, v);
      if (c) parts.push(c + ' ' + NAMES[v][c > 1 ? 1 : 0] + ' = ' + (c * v) + '¢');
    });
    return parts.join(', ') + '.';
  }

  /* ---------- round ---------- */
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
    renderCoins(round[q]);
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

  function submit(timeout){
    if (phase !== 'active') return;
    phase = 'feedback';
    cancelAnimationFrame(raf);
    var coins = round[q], total = sum(coins);
    var ok = !timeout && entry !== '' && Number(entry) === total;
    if (ok){
      correct++;
      master[String(total)] = 1;
      save();
    }
    answers[q] = { ok: ok };
    ansEl.textContent = String(total);
    ansEl.classList.remove('empty');
    eq.classList.add(ok ? 'ok' : 'no');
    paintTimer(0);
    fb.className = 'feedback ' + (ok ? 'good' : 'bad');
    if (ok){
      fb.innerHTML = '<strong>Correct!</strong> ' + total + '¢.';
    } else {
      fb.innerHTML = '<strong>' + (timeout ? "Time's up." : 'Not quite.') + '</strong> The total is ' + total + '¢. <span class="hint">' + hint(coins) + '</span>';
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
      if (!ans.ok) missed.push(sum(round[i]) + '¢');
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

  /* Prefer totals not yet lit, inside the chosen level. Every round asks ten
     different totals, so a board tile never gets lit twice in one round. */
  function randomRound(){
    var byTotal = {}, order = [];
    for (var tries = 0; tries < 400 && order.length < 40; tries++){
      var coins = makeSet();
      if (!coins) continue;
      var total = sum(coins);
      if (byTotal[total]) continue;
      byTotal[total] = coins;
      order.push(total);
    }
    var unseen = [], seen = [];
    order.forEach(function(t){
      if (master[String(t)]) seen.push(t); else unseen.push(t);
    });
    var picked = shuffle(unseen).concat(shuffle(seen));
    var out = [];
    for (var i = 0; i < TOTAL; i++) out.push(byTotal[picked[i % picked.length]]);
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
    fb.textContent = 'Count the coins. Tap the total in cents.';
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
    var grid = $('grid');
    for (var v = 1; v <= 100; v++){
      var c = document.createElement('span');
      c.className = 'gcell';
      c.setAttribute('data-v', v);
      var row = Math.floor((v - 1) / 10) + 1;
      c.setAttribute('data-g', row <= 3 ? 1 : row <= 6 ? 2 : row <= 8 ? 3 : 4);
      c.title = v + ' cents';
      grid.appendChild(c);
    }
  }
  function renderGrid(){
    var grid = $('grid'), lit = 0;
    grid.querySelectorAll('.gcell').forEach(function(cell){
      var v = cell.getAttribute('data-v');
      var on = !!master[v];
      cell.classList.toggle('lit', on);
      cell.textContent = on ? v : '';
      if (on) lit++;
    });
    $('litCount').textContent = lit;
    grid.setAttribute('aria-label', 'A 10 by 10 chart of cent amounts from 1 cent to 100 cents. ' + lit + ' of 100 totals are lit.');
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
