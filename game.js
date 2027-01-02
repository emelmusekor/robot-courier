/* 로봇 택배 코딩 - 화면·조작 */
(function () {
  'use strict';
  window.onerror = function (m, s, l) { document.title = 'ERR ' + m + ' @' + l; };
  var CH = RCDATA.CHAPTERS, LEVELS = RCDATA.LEVELS.map(RC.compile);
  var $ = function (id) { return document.getElementById(id); };
  function h(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  var Q = new URLSearchParams(location.search);
  var DEV = Q.has('stage') || Q.has('all') || Q.has('auto');

  /* ---------- 저장 ---------- */
  var KEY = 'robot-courier:save';
  var save = { stars: {}, skin: 0, sound: true, grade: 6, seen: {} };
  try { var sv = JSON.parse(localStorage.getItem(KEY)); if (sv) { for (var k in sv) save[k] = sv[k]; } } catch (e) { }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } }
  function totalStars() { var n = 0; for (var k in save.stars) n += save.stars[k]; return n; }
  function isOpen(i) { return DEV || i === 0 || (save.stars[LEVELS[i - 1].id] || 0) > 0; }
  function nextOpenIndex() { for (var i = 0; i < LEVELS.length; i++) if (!(save.stars[LEVELS[i].id] > 0)) return i; return LEVELS.length - 1; }

  /* ---------- 소리 ---------- */
  var AC = null;
  function ac() {
    if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } }
    if (AC && AC.state === 'suspended') AC.resume();
    return AC;
  }
  function tone(f, d, type, v, delay) {
    if (!save.sound || Q.has('auto')) return;
    var a = ac(); if (!a) return;
    var t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(v || .05, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + .03);
  }
  var SFX = {
    tap: function () { tone(660, .07, 'triangle', .06); },
    del: function () { tone(220, .09, 'triangle', .06); },
    step: function () { tone(300, .05, 'square', .025); },
    turn: function () { tone(440, .06, 'triangle', .04); },
    pick: function () { tone(520, .08, 'triangle', .07); tone(780, .1, 'triangle', .07, .07); },
    drop: function () { tone(784, .1, 'triangle', .08); tone(1047, .16, 'triangle', .08, .09); },
    wait: function () { tone(200, .08, 'sine', .04); },
    fail: function () { tone(180, .25, 'sawtooth', .07); tone(120, .3, 'sawtooth', .07, .12); },
    win: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, .2, 'triangle', .08, i * .11); }); },
    star: function (i) { tone(700 + i * 160, .15, 'triangle', .08); }
  };

  /* ---------- 로봇 꾸미기 ---------- */
  var SKINS = [
    { n: '파랑이', c: '#4aa3ff', a: 'none', need: 0 }, { n: '빨강이', c: '#ff5a5a', a: 'cap', need: 6 },
    { n: '초록이', c: '#3ecf8e', a: 'phones', need: 12 }, { n: '노랑이', c: '#ffc83d', a: 'helmet', need: 20 },
    { n: '마법사', c: '#a66bff', a: 'wizard', need: 30 }, { n: '분홍이', c: '#ff6fa8', a: 'bow', need: 42 },
    { n: '금빛 왕', c: '#ffd34a', a: 'crown', need: 56 }, { n: '무지개', c: 'rainbow', a: 'star', need: 72 }
  ];

  /* ---------- 그리기 도구 ---------- */
  function rr(c, x, y, w, hh, r) {
    c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + hh - r); c.quadraticCurveTo(x + w, y + hh, x + w - r, y + hh); c.lineTo(x + r, y + hh);
    c.quadraticCurveTo(x, y + hh, x, y + hh - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }
  function circle(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, 6.2832); }
  function star5(c, cx, cy, R, r) {
    c.beginPath();
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r : R; c.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); }
    c.closePath();
  }
  function skinColor(sk, time) { return sk.c === 'rainbow' ? 'hsl(' + ((time * 0.08) % 360) + ',85%,60%)' : sk.c; }

  function drawParcel(c, cx, cy, s, wob) {
    c.save(); c.translate(cx, cy); c.rotate(wob || 0);
    c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(0, s * .24, s * .27, s * .08, 0, 0, 6.3); c.fill();
    c.fillStyle = '#c98b4a'; rr(c, -s * .27, -s * .24, s * .54, s * .48, s * .07); c.fill();
    c.lineWidth = s * .03; c.strokeStyle = '#8a5a26'; c.stroke();
    c.fillStyle = '#e8b574'; rr(c, -s * .27, -s * .24, s * .54, s * .16, s * .07); c.fill();
    c.fillStyle = '#f6e2b4'; c.fillRect(-s * .05, -s * .24, s * .1, s * .48);
    c.fillStyle = '#fff'; rr(c, s * .08, s * .04, s * .13, s * .1, s * .02); c.fill();
    c.restore();
  }
  function drawRobot(c, cx, cy, s, ang, skinIdx, time, hold, bounce) {
    var sk = SKINS[skinIdx] || SKINS[0], col = skinColor(sk, time);
    c.save(); c.translate(cx, cy);
    c.fillStyle = 'rgba(0,0,0,.28)'; c.beginPath(); c.ellipse(0, s * .3, s * .36, s * .12, 0, 0, 6.3); c.fill();
    c.translate(0, -(bounce || 0) * s);
    c.rotate(ang);
    c.fillStyle = '#1d2a49'; rr(c, -s * .3, -s * .4, s * .6, s * .17, s * .07); c.fill(); rr(c, -s * .3, s * .23, s * .6, s * .17, s * .07); c.fill();
    c.fillStyle = '#56648a';
    for (var i = -2; i <= 2; i++) { c.fillRect(i * s * .1 - s * .02, -s * .38, s * .04, s * .13); c.fillRect(i * s * .1 - s * .02, s * .25, s * .04, s * .13); }
    c.fillStyle = col; rr(c, -s * .37, -s * .29, s * .74, s * .58, s * .15); c.fill();
    c.lineWidth = s * .045; c.strokeStyle = 'rgba(0,0,0,.4)'; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.3)'; rr(c, -s * .32, -s * .25, s * .64, s * .13, s * .06); c.fill();
    c.fillStyle = 'rgba(0,0,0,.22)'; rr(c, -s * .31, -s * .13, s * .22, s * .26, s * .05); c.fill();
    c.fillStyle = '#14203f'; rr(c, s * .0, -s * .2, s * .33, s * .4, s * .1); c.fill();
    c.fillStyle = '#7ff3ff'; circle(c, s * .17, -s * .085, s * .065); c.fill(); circle(c, s * .17, s * .085, s * .065); c.fill();
    c.fillStyle = '#fff'; circle(c, s * .19, -s * .105, s * .02); c.fill(); circle(c, s * .19, s * .065, s * .02); c.fill();
    c.fillStyle = 'rgba(255,240,150,.85)'; circle(c, s * .38, 0, s * .04); c.fill();
    c.restore();
    // 머리 장식
    var ax = cx, ay = cy - s * .3 - (bounce || 0) * s;
    c.save(); c.translate(ax, ay);
    var a = sk.a;
    if (a === 'cap') { c.fillStyle = '#d02a2a'; c.beginPath(); c.arc(0, 0, s * .2, Math.PI, 0); c.fill(); c.fillStyle = '#a01c1c'; rr(c, -s * .05, -s * .01, s * .32, s * .06, s * .03); c.fill(); }
    else if (a === 'phones') { c.strokeStyle = '#2b2b3d'; c.lineWidth = s * .05; c.beginPath(); c.arc(0, s * .04, s * .24, Math.PI, 0); c.stroke(); c.fillStyle = '#ff6fa8'; circle(c, -s * .24, s * .06, s * .08); c.fill(); circle(c, s * .24, s * .06, s * .08); c.fill(); }
    else if (a === 'helmet') { c.fillStyle = '#ffd34a'; c.beginPath(); c.arc(0, s * .03, s * .24, Math.PI, 0); c.fill(); c.fillStyle = '#e88a00'; c.fillRect(-s * .24, s * .0, s * .48, s * .05); c.fillStyle = '#fff'; star5(c, 0, -s * .1, s * .07, s * .03); c.fill(); }
    else if (a === 'wizard') { c.fillStyle = '#6b3fd0'; c.beginPath(); c.moveTo(-s * .2, s * .04); c.lineTo(0, -s * .38); c.lineTo(s * .2, s * .04); c.closePath(); c.fill(); c.fillStyle = '#4a2a9a'; c.fillRect(-s * .28, s * .02, s * .56, s * .05); c.fillStyle = '#ffd34a'; star5(c, 0, -s * .12, s * .06, s * .025); c.fill(); }
    else if (a === 'bow') { c.fillStyle = '#ff3d8b'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-s * .2, -s * .12); c.lineTo(-s * .2, s * .1); c.closePath(); c.fill(); c.beginPath(); c.moveTo(0, 0); c.lineTo(s * .2, -s * .12); c.lineTo(s * .2, s * .1); c.closePath(); c.fill(); c.fillStyle = '#ffd1e3'; circle(c, 0, 0, s * .05); c.fill(); }
    else if (a === 'crown') { c.fillStyle = '#ffd34a'; c.beginPath(); c.moveTo(-s * .2, s * .04); c.lineTo(-s * .22, -s * .2); c.lineTo(-s * .1, -s * .08); c.lineTo(0, -s * .24); c.lineTo(s * .1, -s * .08); c.lineTo(s * .22, -s * .2); c.lineTo(s * .2, s * .04); c.closePath(); c.fill(); c.strokeStyle = '#b8860b'; c.lineWidth = s * .03; c.stroke(); c.fillStyle = '#ff4d6d'; circle(c, 0, -s * .02, s * .04); c.fill(); }
    else if (a === 'star') { c.fillStyle = '#fff3a0'; star5(c, 0, -s * .12, s * .17, s * .07); c.fill(); c.strokeStyle = '#e8a800'; c.lineWidth = s * .03; c.stroke(); }
    c.restore();
    if (hold > 0) {
      drawParcel(c, cx + s * .3, cy - s * .32 - (bounce || 0) * s, s * .55, 0);
      if (hold > 1) { c.fillStyle = '#fff'; c.font = '900 ' + Math.round(s * .26) + 'px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ff4d4d'; circle(c, cx + s * .46, cy - s * .42, s * .13); c.fill(); c.fillStyle = '#fff'; c.fillText(hold, cx + s * .46, cy - s * .33); }
    }
  }
  function drawObs(c, cx, cy, s, time) {
    c.save(); c.translate(cx, cy);
    var p = 1 + Math.sin(time * .008) * .08;
    c.fillStyle = 'rgba(255,70,50,.28)'; circle(c, 0, 0, s * .46 * p); c.fill();
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, s * .32, s * .26, s * .08, 0, 0, 6.3); c.fill();
    c.save(); c.rotate(time * .012); c.fillStyle = '#ffe27a';
    for (var i = 0; i < 4; i++) { c.rotate(Math.PI / 2); rr(c, s * .2, -s * .035, s * .2, s * .07, s * .03); c.fill(); }
    c.restore();
    c.fillStyle = '#ff4d3d'; circle(c, 0, 0, s * .27); c.fill(); c.lineWidth = s * .04; c.strokeStyle = '#8a1f1f'; c.stroke();
    c.fillStyle = '#ffd34a'; c.beginPath(); c.arc(0, 0, s * .27, Math.PI * .1, Math.PI * .9); c.lineTo(0, 0); c.fill();
    c.fillStyle = '#fff'; circle(c, 0, -s * .03, s * .13); c.fill();
    c.fillStyle = '#1a1a2e'; circle(c, Math.sin(time * .004) * s * .04, -s * .03, s * .06); c.fill();
    c.restore();
  }
  function drawWall(c, x, y, s) {
    c.fillStyle = '#2a3658'; rr(c, x + s * .03, y + s * .06, s * .94, s * .94, s * .1); c.fill();
    c.fillStyle = '#5f729f'; rr(c, x + s * .03, y + s * .0, s * .94, s * .9, s * .1); c.fill();
    c.fillStyle = '#7c91c2'; rr(c, x + s * .08, y + s * .05, s * .84, s * .12, s * .05); c.fill();
    var cols = ['#ff9a3d', '#ffd34a', '#ff6f91'];
    for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) {
      c.fillStyle = cols[(i + j * 2) % 3]; rr(c, x + s * (.14 + i * .38), y + s * (.24 + j * .32), s * .32, s * .26, s * .05); c.fill();
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x + s * (.14 + i * .38), y + s * (.24 + j * .32 + .18), s * .32, s * .08);
    }
  }
  function drawZone(c, x, y, s, time, del) {
    var p = .5 + .5 * Math.sin(time * .004);
    c.fillStyle = '#2fbf85'; rr(c, x + s * .04, y + s * .04, s * .92, s * .92, s * .14); c.fill();
    c.fillStyle = 'rgba(255,255,255,' + (.12 + p * .12) + ')'; rr(c, x + s * .1, y + s * .1, s * .8, s * .8, s * .1); c.fill();
    c.strokeStyle = '#d9ffe9'; c.lineWidth = s * .04; c.setLineDash([s * .1, s * .08]); rr(c, x + s * .12, y + s * .12, s * .76, s * .76, s * .08); c.stroke(); c.setLineDash([]);
    // 아래로 들어가는 화살표
    c.fillStyle = '#d9ffe9'; c.beginPath(); c.moveTo(x + s * .5, y + s * .68); c.lineTo(x + s * .32, y + s * .46); c.lineTo(x + s * .44, y + s * .46); c.lineTo(x + s * .44, y + s * .28); c.lineTo(x + s * .56, y + s * .28); c.lineTo(x + s * .56, y + s * .46); c.lineTo(x + s * .68, y + s * .46); c.closePath(); c.fill();
    for (var i = 0; i < del; i++) drawParcel(c, x + s * (.28 + (i % 3) * .22), y + s * (.78 - Math.floor(i / 3) * .12), s * .36, 0);
  }

  /* ---------- 화면 전환 ---------- */
  var screen = 'title';
  function show(id) {
    ['title', 'select', 'skin', 'game'].forEach(function (n) { $('scr-' + n).classList.toggle('on', n === id); });
    screen = id;
    if (id === 'select') buildSelect();
    if (id === 'skin') buildSkins();
    resizeAll();
  }

  /* ---------- 시작 화면 ---------- */
  function setGradeUI() {
    var bs = $('gradeSeg').querySelectorAll('button');
    for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', +bs[i].dataset.g === save.grade);
    $('btnSound').textContent = save.sound ? '♪' : '✕'; $('gSound').textContent = save.sound ? '♪' : '✕';
    $('btnSound').style.opacity = $('gSound').style.opacity = save.sound ? 1 : .55;
    $('btnSound').setAttribute('aria-pressed', !!save.sound); $('gSound').setAttribute('aria-pressed', !!save.sound);
  }
  $('gradeSeg').addEventListener('click', function (e) { var g = e.target.dataset && e.target.dataset.g; if (g) { save.grade = +g; persist(); setGradeUI(); SFX.tap(); } });
  function toggleSound() { save.sound = !save.sound; persist(); setGradeUI(); SFX.tap(); }
  $('btnSound').onclick = toggleSound; $('gSound').onclick = toggleSound;
  $('btnStart').onclick = function () { ac(); SFX.tap(); loadLevel(nextOpenIndex()); show('game'); };
  $('btnSelect').onclick = function () { ac(); SFX.tap(); show('select'); };
  $('btnSkin').onclick = function () { ac(); SFX.tap(); show('skin'); };
  $('selBack').onclick = function () { show('title'); };
  $('skinBack').onclick = function () { show('title'); };
  $('gBack').onclick = function () { stopRun(true); show('select'); };

  function buildSelect() {
    var b = $('selBody'); b.innerHTML = '';
    $('selStars').textContent = '★ ' + totalStars() + ' / ' + (LEVELS.length * 3);
    var nxt = nextOpenIndex();
    CH.forEach(function (ch) {
      var box = h('div', 'chap'), t = h('h3'); var dot = h('i'); dot.style.background = ch.color; t.appendChild(dot); t.appendChild(document.createTextNode(ch.id + '장 ' + ch.name));
      box.appendChild(t);
      var g = h('div', 'stgrid');
      LEVELS.forEach(function (lv, i) {
        if (lv.ch !== ch.id) return;
        var open = isOpen(i), st = save.stars[lv.id] || 0;
        var bt = h('button', 'stb ' + (open ? 'open' : 'lock') + (i === nxt && open ? ' next' : ''));
        bt.appendChild(h('span', '', String(lv.id)));
        bt.appendChild(h('span', 'st', st ? '★★★'.slice(0, st) : (open ? '' : '🔒')));
        bt.onclick = function () { ac(); SFX.tap(); loadLevel(i); show('game'); };
        g.appendChild(bt);
      });
      box.appendChild(g); b.appendChild(box);
    });
  }
  function buildSkins() {
    var ts = totalStars(); $('skinStars').textContent = '★ ' + ts;
    var list = $('skinList'); list.innerHTML = '';
    SKINS.forEach(function (sk, i) {
      var ok = ts >= sk.need, d = h('div', 'sk' + (save.skin === i ? ' on' : '') + (ok ? '' : ' lock'));
      var cv = h('canvas'); cv.width = 140; cv.height = 112; d.appendChild(cv);
      d.appendChild(h('div', '', ok ? sk.n : '★ ' + sk.need + ' 모으면'));
      var c = cv.getContext('2d'); drawRobot(c, 70, 66, 70, 0, i, 0, 0, 0);
      if (!ok) { c.fillStyle = 'rgba(10,16,40,.55)'; c.fillRect(0, 0, 140, 112); }
      d.onclick = function () { if (ok) { save.skin = i; persist(); SFX.pick(); buildSkins(); } };
      list.appendChild(d);
    });
  }

  /* ---------- 블록 정의 ---------- */
  var BLK = {
    F: { l: '↑ 앞으로', cls: 'mv' }, L: { l: '↰ 왼쪽 돌기', cls: 'mv' }, R: { l: '↱ 오른쪽 돌기', cls: 'mv' },
    G: { l: '⤒ 집기', cls: 'ac' }, D: { l: '⤓ 내려놓기', cls: 'ac' }, W: { l: '⏸ 기다리기', cls: 'wt' },
    rep: { l: '↻ 반복', cls: 'rep' }, if: { l: '? 만약', cls: 'if' }, C: { l: '★ 요령 실행', cls: 'fn' }
  };
  var KEYT = { F: 'F', L: 'L', R: 'R', G: 'G', D: 'D', W: 'W', N: 'rep', I: 'if', C: 'C' };
  var CONDL = { wall: '앞이 벽', clear: '앞이 길', parcel: '택배 위', zone: '도착 칸', danger: '장애물 옴' };

  /* ---------- 게임 상태 ---------- */
  var S = { lv: null, i: 0, prog: { main: [], f: [] }, cursor: null, sel: null, uid: 1, running: false, hearts: 3, capStar: 3, fails: 0, tLeft: 0, tTotal: 1, lists: [], speed: 1, errId: null, used: 0, calm: 0, tipped: {} };
  var V = null; // 화면에 보이는 상태

  function timeFor(lv) { return Math.round((45 + 7 * lv.par) * (save.grade === 5 ? 1.7 : 1)); }
  function totalBlocks() { return RC.countProg(S.prog); }

  /* 만들던 블록은 이 기기에 남겨 두고, 같은 단계를 다시 열면 이어서 한다 */
  var DKEY = 'robot-courier:draft';
  function saveDraft() {
    if (DEV || !S.lv) return;
    try { if (totalBlocks()) localStorage.setItem(DKEY, JSON.stringify({ id: S.lv.id, prog: S.prog })); else clearDraft(); } catch (e) { }
  }
  function clearDraft() { try { localStorage.removeItem(DKEY); } catch (e) { } }
  function readDraft(lv) {
    if (DEV) return null;
    try {
      var d = JSON.parse(localStorage.getItem(DKEY)); if (!d || d.id !== lv.id) return null;
      var ok = true, take = function (l, inF) {
        return l.map(function (b) {
          var o = { id: S.uid++, t: b.t }, key = { rep: 'N', if: 'I' }[b.t] || b.t;
          if (lv.allow.indexOf(key) < 0 || (inF && b.t === 'C')) ok = false;
          if (b.t === 'rep') { o.n = Math.max(2, Math.min(20, b.n | 0)); o.body = take(b.body, inF); }
          if (b.t === 'if') { o.c = lv.conds.indexOf(b.c) < 0 ? lv.conds[0] : b.c; o.body = take(b.body, inF); }
          return o;
        });
      };
      var p = { main: take(d.prog.main, false), f: take(d.prog.f, true) };
      return ok && RC.countProg(p) <= lv.lim ? p : null;
    } catch (e) { return null; }
  }

  function loadLevel(i) {
    stopRun(true);
    S.i = i; S.lv = LEVELS[i];
    S.prog = readDraft(LEVELS[i]) || { main: [], f: [] }; S.cursor = { list: S.prog.main, idx: S.prog.main.length }; S.sel = null; S.errId = null;
    S.undo = null; S.hint = 0; $('btnClear').textContent = '지우기'; $('btnHint').classList.remove('call');
    S.hearts = 3; S.capStar = 3; S.fails = 0; S.tTotal = S.tLeft = timeFor(S.lv);
    $('overlay').classList.remove('on');
    var tr = RC.run(S.lv, { main: [], f: [] }, { bat: 0 }).trace[0];
    V = newView(tr);
    $('gTitle').innerHTML = '';
    $('gTitle').appendChild(document.createTextNode(S.lv.id + '. ' + S.lv.name));
    var sm = h('small', '', CH[S.lv.ch - 1].id + '장 ' + CH[S.lv.ch - 1].name); $('gTitle').appendChild(sm);
    buildPalette(); renderProg(); updateHUD(); setBanner('', ''); S.tipped = {}; tip();
    $('cardF').style.display = S.lv.allow.indexOf('C') >= 0 ? '' : 'none';
    $('btnRun').textContent = '▶ 출발!'; $('btnRun').classList.remove('stop');
    var nb = $('newblk'); nb.classList.remove('show');
    if (S.lv.isNew && !save.seen[S.lv.isNew]) {
      var nm = { rep: '새 블록! ↻ 반복', W: '새 블록! ⏸ 기다리기', if: '새 블록! ? 만약', danger: '새 조건! 장애물 옴', C: '새 블록! ★ 요령' }[S.lv.isNew];
      nb.textContent = nm; nb.classList.add('show'); setTimeout(function () { nb.classList.remove('show'); }, 3800);
      save.seen[S.lv.isNew] = 1; persist();
      var key = { rep: 'N', W: 'W', if: 'I', C: 'C' }[S.lv.isNew];
      if (key) { var ch = $('palette').querySelector('[data-t="' + key + '"]'); if (ch) { ch.classList.add('new'); setTimeout(function () { ch.classList.remove('new'); }, 6000); } }
    }
    if (S.lv.id === 1 && !(save.stars[1] > 0) && !totalBlocks()) setBanner('블록을 차례로 눌러 택배를 초록 칸에 옮겨요', 'info', 0);
    SFX.tap(); resizeAll();
  }

  function newView(fr) {
    return { cur: fr, prev: fr, t0: 0, dur: 300, ang: fr.d, angFrom: fr.d, parts: [], shake: 0, flash: 0, bump: null, hop: 0, hopT: 0, lastAct: 'start' };
  }

  /* ---------- 팔레트 ---------- */
  function buildPalette() {
    var p = $('palette'); p.innerHTML = '';
    S.lv.allow.split('').forEach(function (k) {
      var t = KEYT[k], e = h('div', 'blk ' + BLK[t].cls, BLK[t].l); e.dataset.t = t; e.dataset.k = k;
      e.addEventListener('pointerdown', palDown);
      // 휙 끌고 손을 떼면 브라우저가 바로 다음 누름을 삼키는 때가 있어 막는다
      e.addEventListener('touchstart', function (ev) { ev.preventDefault(); }, { passive: false });
      p.appendChild(e);
    });
  }

  /* ---------- 프로그램 그리기 ---------- */
  function lidOf(list) { var k = S.lists.indexOf(list); if (k < 0) { S.lists.push(list); k = S.lists.length - 1; } return k; }
  function findRoot(list) {
    function has(l, target) { if (l === target) return true; for (var i = 0; i < l.length; i++) if (l[i].body && has(l[i].body, target)) return true; return false; }
    return has(S.prog.main, list) ? 'main' : (has(S.prog.f, list) ? 'f' : 'main');
  }
  function setCursor(list, idx) { S.cursor = { list: list, idx: idx }; S.sel = null; renderProg(); }
  function renderProg() {
    S.lists = [];
    var m = $('mainList'), f = $('fList'); m.innerHTML = ''; f.innerHTML = '';
    renderList(S.prog.main, m); renderList(S.prog.f, f);
    var root = findRoot(S.cursor.list);
    $('cardMain').classList.toggle('cur', root === 'main'); $('cardF').classList.toggle('cur', root === 'f');
    var n = totalBlocks(), lim = S.lv.lim;
    $('blkcount').textContent = '블록 ' + n + ' / ' + lim + '   ★★★ = ' + S.lv.par + '개 이하';
    $('blkcount').classList.toggle('full', n >= lim);
    if (n && S.undo) { S.undo = null; $('btnClear').textContent = '지우기'; }
    saveDraft();
    if (S.errId) { var er = document.querySelector('[data-id="' + S.errId + '"]'); if (er) er.classList.add('err'); }
    if (RP && !RP.live) { if (JSON.stringify(S.prog) !== RP.sig) rpClose(true); else showBlock(RP.tr[RP.k], true); }
  }
  function renderList(list, box) {
    var lid = lidOf(list); box.dataset.lend = lid;
    list.forEach(function (b, i) {
      if (S.cursor.list === list && S.cursor.idx === i) box.appendChild(h('div', 'caret'));
      box.appendChild(blockEl(b, list, i, lid));
    });
    var slot = h('div', 'slot' + (S.cursor.list === list && S.cursor.idx >= list.length ? ' cur' : ''), '＋');
    slot.dataset.lid = lid; slot.dataset.idx = list.length;
    slot.onclick = function (ev) { ev.stopPropagation(); if (S.running) return; setCursor(list, list.length); SFX.tap(); };
    box.appendChild(slot);
  }
  function blockEl(b, list, i, lid) {
    var def = BLK[b.t], el = h('div', 'blk ' + def.cls);
    el.dataset.id = b.id; el.dataset.lid = lid; el.dataset.idx = i;
    el.addEventListener('pointerdown', function (ev) {
      if (S.running || drag || ev.target.closest('button')) return;
      ev.stopPropagation();
      if (ev.pointerType !== 'mouse' && S.sel !== b) return; // 손가락은 먼저 고른 블록만 끌 수 있다(그냥 밀면 화면이 움직인다)
      drag = { t: b.t, x0: ev.clientX, y0: ev.clientY, on: false, id: ev.pointerId, el: el, ghost: null, mv: { b: b, list: list } };
    });
    function select(ev) {
      ev.stopPropagation(); if (S.running || movedAt > performance.now() - 250) return;
      S.cursor = { list: list, idx: i + 1 }; S.sel = S.sel === b ? null : b; renderProg(); SFX.tap();
      if (RP && !RP.live && S.sel) lookAt(b);
    }
    if (b.t === 'rep' || b.t === 'if') {
      el.classList.add('box');
      var hd = h('div', 'bh');
      if (b.t === 'rep') {
        var mi = h('button', 'sm', '−'), pl = h('button', 'sm', '+'), nn = h('span', 'nn', String(b.n));
        mi.onclick = function (ev) { ev.stopPropagation(); if (S.running) return; b.n = Math.max(2, b.n - 1); renderProg(); SFX.tap(); };
        pl.onclick = function (ev) { ev.stopPropagation(); if (S.running) return; b.n = Math.min(20, b.n + 1); renderProg(); SFX.tap(); };
        var ct = h('span', 'cnt'); ct.appendChild(mi); ct.appendChild(nn); ct.appendChild(pl);
        hd.appendChild(h('span', '', '↻')); hd.appendChild(ct); hd.appendChild(h('span', '', '번 반복'));
      } else {
        hd.appendChild(h('span', '', '? 만약'));
        var cc = h('button', 'cc', CONDL[b.c]);
        cc.onclick = function (ev) { ev.stopPropagation(); if (S.running) return; var cs = S.lv.conds; b.c = cs[(cs.indexOf(b.c) + 1) % cs.length]; renderProg(); SFX.tap(); };
        hd.appendChild(cc); hd.appendChild(h('span', 'ans', '이면'));
      }
      hd.onclick = select;
      el.appendChild(hd);
      var bb = h('div', 'bb'); renderList(b.body, bb); el.appendChild(bb);
    } else {
      el.textContent = def.l; el.onclick = select;
    }
    if (S.sel === b) {
      el.classList.add('sel');
      var del = h('button', 'del', '✕');
      del.onclick = function (ev) { ev.stopPropagation(); if (S.running) return; list.splice(i, 1); S.cursor = { list: list, idx: i }; S.sel = null; S.errId = null; renderProg(); SFX.del(); };
      el.appendChild(del);
    }
    return el;
  }

  /* ---------- 블록 넣기 ---------- */
  function insertBlock(t, list, idx) {
    if (S.running) return;
    clearErr();
    if (totalBlocks() >= S.lv.lim) { setBanner('블록이 가득 찼어요. 줄여 봐요!', 'bad', 1800); SFX.fail(); return; }
    if (t === 'C' && findRoot(list) === 'f') { setBanner('요령 안에서는 요령을 못 써요', 'bad', 1800); SFX.fail(); return; }
    var b = { id: S.uid++, t: t };
    if (t === 'rep') { b.n = 2; b.body = []; }
    if (t === 'if') { b.c = S.lv.conds[0]; b.body = []; }
    list.splice(idx, 0, b);
    S.cursor = b.body ? { list: b.body, idx: 0 } : { list: list, idx: idx + 1 };
    S.sel = null; renderProg(); SFX.tap();
    if (S.lv.id === 1) setBanner('', '');
    var pg = $('progwrap'); setTimeout(function () { var cu = pg.querySelector('.caret,.slot.cur'); if (cu && cu.scrollIntoView) cu.scrollIntoView({ block: 'nearest' }); }, 0);
  }

  /* 끌어서 넣기 */
  var drag = null, movedAt = -1e9;
  function moveBlock(m, list, idx) {
    if (S.running) return;
    var inB = false, hasC = false;
    (function w(b) { if (b.t === 'C') hasC = true; if (b.body) { if (b.body === list) inB = true; b.body.forEach(w); } })(m.b);
    if (inB) return;
    if (hasC && findRoot(list) === 'f') { setBanner('요령 안에서는 요령을 못 써요', 'bad', 1800); SFX.fail(); return; }
    var from = m.list.indexOf(m.b); if (from < 0) return;
    clearErr(); m.list.splice(from, 1); if (m.list === list && from < idx) idx--;
    list.splice(idx, 0, m.b); S.cursor = { list: list, idx: idx + 1 }; S.sel = null; renderProg(); SFX.tap();
  }
  function palDown(ev) {
    if (S.running) return;
    var el = ev.currentTarget;
    drag = { t: el.dataset.t, x0: ev.clientX, y0: ev.clientY, on: false, id: ev.pointerId, el: el, ghost: null };
    try { el.setPointerCapture(ev.pointerId); } catch (e) { }
  }
  window.addEventListener('pointermove', function (ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    if (!drag.on && Math.hypot(ev.clientX - drag.x0, ev.clientY - drag.y0) > 10) {
      drag.on = true; drag.ghost = drag.el.cloneNode(true); drag.ghost.classList.add('ghost'); document.body.appendChild(drag.ghost);
    }
    if (drag.on) {
      drag.ghost.style.left = ev.clientX + 'px'; drag.ghost.style.top = ev.clientY + 'px';
    }
  });
  function endDrag(ev, cancel) {
    if (!drag || ev.pointerId !== drag.id) return;
    var d = drag; drag = null;
    if (d.ghost) d.ghost.remove();
    if (cancel) return;
    if (!d.on) { if (!d.mv) insertBlock(d.t, S.cursor.list, S.cursor.idx); return; }
    if (d.mv) movedAt = performance.now();
    function put(l, n) { if (d.mv) moveBlock(d.mv, l, n); else insertBlock(d.t, l, n); }
    var els = document.elementsFromPoint(ev.clientX, ev.clientY), done = false;
    for (var i = 0; i < els.length && !done; i++) {
      var el = els[i];
      if (el.dataset && el.dataset.lid !== undefined && (el.classList.contains('blk') || el.classList.contains('slot'))) {
        var list = S.lists[+el.dataset.lid], idx = +el.dataset.idx;
        if (el.classList.contains('blk')) { var r = el.getBoundingClientRect(); if (ev.clientX > r.left + r.width / 2) idx++; }
        put(list, idx); done = true;
      } else if (el.dataset && el.dataset.lend !== undefined) {
        var l2 = S.lists[+el.dataset.lend]; put(l2, l2.length); done = true;
      }
    }
  }
  window.addEventListener('pointerup', function (ev) { endDrag(ev, false); });
  window.addEventListener('pointercancel', function (ev) { endDrag(ev, true); });
  ['mainList', 'fList'].forEach(function (id) {
    $(id).addEventListener('click', function (ev) { if (ev.target === ev.currentTarget && !S.running) { var l = id === 'mainList' ? S.prog.main : S.prog.f; setCursor(l, l.length); } });
  });
  $('cardF').addEventListener('click', function (ev) { if (ev.target === ev.currentTarget && !S.running) setCursor(S.prog.f, S.prog.f.length); });
  $('cardMain').addEventListener('click', function (ev) { if (ev.target === ev.currentTarget && !S.running) setCursor(S.prog.main, S.prog.main.length); });

  $('btnClear').onclick = function () {
    if (S.running) return; clearErr();
    var back = S.undo;
    if (!back && !totalBlocks()) return;
    var old = S.prog; S.undo = null;
    S.prog = back || { main: [], f: [] }; S.cursor = { list: S.prog.main, idx: S.prog.main.length }; S.sel = null; renderProg(); SFX.del();
    S.undo = back ? null : old; $('btnClear').textContent = back ? '지우기' : '되돌리기';
  };
  $('btnSpeed').onclick = function () { S.speed = S.speed === 1 ? 2 : (S.speed === 2 ? 4 : 1); $('btnSpeed').textContent = '×' + S.speed; SFX.tap(); };
  $('btnHint').onclick = function () {
    if (S.running) return;
    var kinds = [], lv = S.lv, p = RC.parse(lv.sol);
    $('btnHint').classList.remove('call');
    if (S.hint > 0) { stepHint(p); return; }
    S.hint = 1;
    (function w(l) { l.forEach(function (b) { var k = { rep: '반복', if: '만약', C: '요령', W: '기다리기' }[b.t]; if (k && kinds.indexOf(k) < 0) kinds.push(k); if (b.body) w(b.body); }); })(p.main.concat(p.f));
    setBanner('블록 ' + lv.par + '개로 풀 수 있어요' + (kinds.length ? ' · 쓸 블록: ' + kinds.join(', ') : ''), 'info', 4000); SFX.tap();
  };
  /* 힌트를 더 누르면 풀이를 앞에서부터 한 줄씩 보여 준다. 이때부터 별은 2개까지 */
  function say(l) {
    var out = [], NM = { F: '앞으로', L: '왼쪽 돌기', R: '오른쪽 돌기', G: '집기', D: '내려놓기', W: '기다리기', C: '요령 실행' };
    for (var i = 0; i < l.length; i++) {
      var b = l[i], n = 1;
      if (b.t === 'rep') { out.push(b.n + '번 반복(' + say(b.body) + ')'); continue; }
      if (b.t === 'if') { out.push('만약 ' + CONDL[b.c] + '이면(' + say(b.body) + ')'); continue; }
      while (i + 1 < l.length && l[i + 1].t === b.t) { n++; i++; }
      out.push(NM[b.t] + (n > 1 ? ' ' + n + '번' : ''));
    }
    return out.join(' → ');
  }
  function stepHint(p) {
    var rows = [], hasBox = function (l) { return l.some(function (b) { return b.body; }); };
    if (p.f.length) rows.push('요령: ' + say(p.f));
    var size = hasBox(p.main) ? 2 : 3;
    for (var i = 0; i < p.main.length; i += size) rows.push(say(p.main.slice(i, i + size)));
    var k = Math.min(S.hint, rows.length); S.hint = Math.min(S.hint + 1, rows.length + 1);
    if (S.capStar > 2) S.capStar = 2;
    setBanner(k + '/' + rows.length + '  ' + rows[k - 1], 'info', 9000); SFX.tap();
    if (k === rows.length) S.hint = 1;
  }
  function clearErr() {
    if (S.errId) { var e = document.querySelector('[data-id="' + S.errId + '"]'); if (e) e.classList.remove('err'); S.errId = null; }
  }

  /* ---------- 안내 띠 ---------- */
  var bannerTimer = null;
  function setBanner(txt, kind, ms) {
    var b = $('banner'); clearTimeout(bannerTimer);
    if (!txt) { b.classList.remove('show'); return; }
    b.textContent = txt; b.className = 'show ' + (kind === 'ok' ? 'ok' : (kind === 'info' ? 'info' : ''));
    if (ms !== 0) bannerTimer = setTimeout(function () { b.classList.remove('show'); }, ms || 2200);
  }

  /* ---------- HUD ---------- */
  function updateHUD(batUsed) {
    var hs = ''; for (var i = 0; i < 3; i++) hs += '<span class="' + (i < S.hearts ? '' : 'off') + '">♥</span>';
    $('hearts').innerHTML = hs;
    var tf = $('timeFill'); tf.style.width = Math.max(0, S.tLeft / S.tTotal * 100) + '%'; tf.classList.toggle('low', S.tLeft < 15);
    if (batUsed !== undefined) S.used = batUsed;
    $('batFill').style.width = Math.max(0, (1 - S.used / S.lv.bat) * 100) + '%';
  }
  // 막대가 처음 줄어들 때 무엇인지 알려 준다. 1단계에서는 늘, 다른 단계에서는 이 기기에서 한 번만. 막대를 누르면 언제든 나온다
  var TIP = { mTime: '시간이 다 되면 하트가 하나 줄어요', mBat: '로봇이 움직일 때마다 줄고, 다 쓰면 멈춰요' }, TKEY = 'robot-courier:tip', tipSeen = '', tipTimer = null;
  try { tipSeen = localStorage.getItem(TKEY) || ''; } catch (e) { }
  function tip(id) {
    clearTimeout(tipTimer); ['mTime', 'mBat'].forEach(function (k) { $(k).classList.toggle('look', k === id); });
    document.body.classList.toggle('tipping', !!id);
    var t = $('tip'); t.classList.toggle('on', !!id); if (!id) return;
    t.textContent = TIP[id];
    var a = $('top').getBoundingClientRect(), r = $(id).getBoundingClientRect(), c = r.left + r.width / 2 - a.left, x = Math.max(8, Math.min(a.width - t.offsetWidth - 8, c - t.offsetWidth / 2));
    t.style.left = x + 'px'; t.style.setProperty('--tail', (c - x) + 'px');
    S.tipped[id] = 1; tipTimer = setTimeout(tip, 4000);
    if (tipSeen.indexOf(id) < 0) { tipSeen += id; try { localStorage.setItem(TKEY, tipSeen); } catch (e) { } }
  }
  function firstTip(id) { if (!S.tipped[id] && (S.lv.id === 1 || tipSeen.indexOf(id) < 0)) tip(id); }
  ['mTime', 'mBat'].forEach(function (k) { $(k).onclick = function () { tip(k); }; });
  var timerId = setInterval(function () {
    if (document.hidden || screen !== 'game' || S.running || Q.has('auto') || Q.has('notimer') || $('overlay').classList.contains('on') || !S.lv) return;
    if (RP && performance.now() < S.calm) return; // 되감아 보는 동안은 시간이 멈춘다
    S.tLeft -= .2; updateHUD(); if (S.tLeft < S.tTotal * .85 && !$('banner').classList.contains('show')) firstTip('mTime');
    if (S.tLeft <= 0) { loseHeart('time'); }
  }, 200);

  function loseHeart(reason) {
    S.hearts--;
    var full = '';
    if (S.hearts <= 0) { S.hearts = 3; S.capStar = 2; full = '하트를 다시 채웠어요. 이번에는 별을 2개까지 받아요'; }
    S.tLeft = S.tTotal;
    if (reason === 'time') { setBanner('배송 시간이 끝났어요' + (full ? '. ' + full : ''), '', 3200); SFX.fail(); if (V) V.shake = 1; }
    else if (full) setBanner(full, 'info', 3400);
    updateHUD();
  }

  /* ---------- 실행 ---------- */
  var MSG = {
    wall: '벽에 쿵! 앞이 막혔어요', nothing: '여기에는 집을 택배가 없어요', empty: '들고 있는 택배가 없어요',
    nozone: '초록 칸에서만 내려놓을 수 있어요', hit: '순찰봇에 부딪혔어요', battery: '배터리가 다 떨어졌어요'
  };
  var run = null;
  function onRun() {
    if (S.running) { stopRun(false); return; }
    ac();
    if (!S.prog.main.length) { setBanner('먼저 블록을 넣어 봐요', 'info', 1800); return; }
    rpClose(false); clearErr(); S.sel = null; renderProg();
    var res = RC.run(S.lv, S.prog);
    run = { res: res, i: 0 };
    S.running = true; document.getElementById('panel').style.pointerEvents = 'auto';
    $('btnRun').textContent = '■ 멈춰'; $('btnRun').classList.add('stop');
    $('btnClear').disabled = true;
    V = newView(res.trace[0]); setBanner('', '');
    updateHUD(0); firstTip('mBat'); rpStart(res.trace);
    tickRun(true);
  }
  function stepMs() { return 460 / S.speed / (Q.has('auto') ? 8 : 1); }
  var runTimer = null;
  function tickRun(first) {
    clearTimeout(runTimer);
    if (!S.running) return;
    if (!first) {
      run.i++;
      var fr = run.res.trace[run.i];
      applyFrame(fr); rpTile(run.i); rpMark(run.i);
      if (run.i >= run.res.trace.length - 1) { runTimer = setTimeout(finishRun, stepMs() + 120); return; }
    }
    runTimer = setTimeout(function () { tickRun(false); }, first ? 250 : stepMs());
  }
  function moveView(fr, dur) {
    var now = performance.now(), v = V;
    v.prev = interp(v.prev, v.cur, frameE(now)); // 지금 보이는 자리에서 이어서
    v.angFrom = v.ang;
    var dd = ((fr.d - v.cur.d) % 4 + 4) % 4, delta = dd === 3 ? -1 : (dd === 2 ? 2 : dd);
    v.ang += delta;
    v.cur = fr; v.t0 = now; v.dur = dur; v.lastAct = fr.act;
    updateHUD(fr.t);
  }
  function applyFrame(fr) {
    moveView(fr, Math.max(80, stepMs() * .85)); showBlock(fr);
    var now = V.t0, v = V; v.fwd = true;
    if (fr.fail) {
      if (fr.fail === 'wall') v.bump = { t0: now };
      v.shake = 1; v.flash = 1; SFX.fail();
    } else if (fr.act === 'F') SFX.step();
    else if (fr.act === 'L' || fr.act === 'R') SFX.turn();
    else if (fr.act === 'G') { SFX.pick(); v.hop = 1; v.hopT = now; }
    else if (fr.act === 'D') { SFX.drop(); v.hop = 1; v.hopT = now; burst(fr.x, fr.y, 14); }
    else if (fr.act === 'W') SFX.wait();
  }
  function interp(a, b, e) {
    if (!a || !b) return b;
    return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, d: b.d, hold: b.hold, del: b.del, pk: b.pk, obs: b.obs.map(function (o, i) { var p = a.obs[i] || o; return [p[0] + (o[0] - p[0]) * e, p[1] + (o[1] - p[1]) * e]; }), t: b.t };
  }
  function frameE(now) { var e = Math.max(0, Math.min(1, (now - V.t0) / V.dur)); return e < .5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2; }
  function blkOf(id) { return document.querySelector('#progwrap [data-id="' + id + '"]'); }
  /* 그 걸음에 한 블록을 밝히고, 둘러싼 반복에는 몇 번째인지, 만약에는 답을 적는다 */
  function showBlock(fr, still) {
    unhighlight();
    if (!fr) return;
    fr.at.forEach(function (w) {
      var el = blkOf(w.id); if (!el) return;
      el.classList.add('on'); if (w.k) el.querySelector('.cnt').dataset.now = w.k + ' / ' + w.n;
    });
    for (var id in fr.ask) { var q = blkOf(id); if (q) q.classList.add(fr.ask[id] ? 'yes' : 'no'); }
    var hot = fr.b && blkOf(fr.b.id);
    if (hot) { hot.classList.add('hot'); if (!still && hot.scrollIntoView) hot.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  }
  function unhighlight() { var o = document.querySelectorAll('#progwrap .blk'); for (var i = 0; i < o.length; i++) o[i].classList.remove('hot', 'on', 'yes', 'no'); }

  function toStart() { if (S.lv && V) { V = newView(RC.run(S.lv, { main: [], f: [] }, { bat: 0 }).trace[0]); updateHUD(0); } }
  function stopRun(silent) {
    clearTimeout(runTimer);
    if (!S.running && !silent) return;
    var done = !silent && run ? run.i : 0;
    S.running = false; run = null;
    $('btnRun').textContent = '▶ 출발!'; $('btnRun').classList.remove('stop'); $('btnClear').disabled = false;
    if (done) { RP.tr = RP.tr.slice(0, done + 1); rpOpen(); return; } // 멈추면 거기까지 되감아 볼 수 있다
    rpClose(false); ghost = null; unhighlight(); toStart();
  }

  /* ---------- 걸음 줄 ----------
     달리는 동안 로봇이 한 일을 한 칸씩 늘어놓는다. 멈춘 뒤에는 칸을 눌러 그때로 돌아가 본다.
     블록을 바꾸면 줄은 닫히고, 지난번에 간 길만 지도에 옅게 둔다 */
  var RP = null;    // { tr: 걸음들, k: 보고 있는 걸음, live: 달리는 중, sig: 그때의 블록, h: 줄의 높이 }
  var ghost = null; // 지난번에 간 길
  var rpBox = $('replay'), strip = $('rpStrip');
  function rpStart(tr) {
    var deep = 0; tr.forEach(function (f) { deep = Math.max(deep, f.at.length); });
    RP = { tr: tr, k: 0, live: true, sig: JSON.stringify(S.prog), open: [], tiles: [], h: 0 }; ghost = null;
    strip.innerHTML = ''; strip.style.height = 55 + 19 * Math.min(deep, 3) + 'px';
    rpBox.className = 'on live'; RP.h = Math.max(stripRoom(), rpBox.offsetHeight + 20);
    rpTile(0); rpMark(0);
  }
  function rpTile(i) {
    var fr = RP.tr[i], at = fr.at.slice(-3), open = RP.open, p = 0, key = function (w) { return w.id + (w.k ? '.' + w.k : '*' + w.call); };
    while (p < open.length && p < at.length && open[p].key === key(at[p])) p++;
    open.length = p;
    for (; p < at.length; p++) {
      var g = h('div', 'rg' + (at[p].k ? '' : ' fn') + (p % 2 ? ' odd' : '')), row = h('div', 'rr');
      g.appendChild(h('b', '', at[p].k ? at[p].k + '번째' : '요령')); g.appendChild(row);
      (p ? open[p - 1].row : strip).appendChild(g); open.push({ key: key(at[p]), row: row });
    }
    var nm = fr.b ? BLK[fr.b.t].l.split(' ') : null;
    var t = h('button', 'rt ' + (fr.b ? BLK[fr.b.t].cls : 'txt') + (fr.fail ? ' bad' : ''), nm ? nm[0] : i ? '끝' : '처음');
    t.setAttribute('aria-label', (nm ? i + '번째, ' + nm.slice(1).join(' ') : i ? '끝' : '처음'));
    t.onclick = function () { if (RP && !RP.live) { ac(); SFX.tap(); look(i); rpUsed(); } };
    (open.length ? open[open.length - 1].row : strip).appendChild(t); RP.tiles.push(t);
  }
  function rpMark(k) {
    var n = RP.tiles.length, t = RP.tiles[k]; RP.k = k;
    RP.tiles.forEach(function (e, i) { e.classList.toggle('now', i === k); e.classList.toggle('later', i > k); if (i === k) e.setAttribute('aria-current', 'step'); else e.removeAttribute('aria-current'); });
    strip.scrollLeft = k === n - 1 ? 1e6 : strip.scrollLeft + t.getBoundingClientRect().left - strip.getBoundingClientRect().left - (strip.clientWidth - t.offsetWidth) / 2;
    $('rpPrev').classList.toggle('dim', RP.live || k === 0); $('rpNext').classList.toggle('dim', RP.live || k === n - 1);
  }
  function rpOpen(why) {
    RP.live = false; rpBox.className = 'on' + (save.seen.back ? '' : ' tip');
    if (window.innerHeight - rpBox.getBoundingClientRect().bottom < 52) rpBox.classList.add('up'); // 아래에 자리가 없으면 말풍선을 위로
    if (why) strip.appendChild(h('div', 'rsay', why));
    S.calm = performance.now() + 9000;
    rpMark(RP.tiles.length - 1); showBlock(RP.tr[RP.k]);
  }
  function rpClose(keep) {
    if (!RP) return;
    ghost = keep && RP.tr.length > 1 ? RP.tr : null; RP = null;
    rpBox.className = ''; strip.innerHTML = '';
    clearErr(); unhighlight(); toStart();
  }
  function rpUsed() { if (!save.seen.back) { save.seen.back = 1; persist(); rpBox.classList.remove('tip'); } }
  function look(k) {
    k = Math.max(0, Math.min(RP.tr.length - 1, k));
    var near = Math.abs(k - RP.k) === 1, fr = RP.tr[k];
    V.fwd = k === RP.k + 1;
    moveView(fr, near ? 190 : 1); if (!near) { V.prev = fr; V.angFrom = V.ang; }
    V.bump = null; V.parts.length = 0; S.calm = performance.now() + 9000;
    rpMark(k); showBlock(fr);
  }
  function lookAt(b) { // 고른 블록을 마지막으로 한 때로 간다
    for (var i = RP.tr.length - 1; i > 0; i--) {
      var f = RP.tr[i];
      if ((f.b && f.b.id === b.id) || b.id in f.ask || f.at.some(function (w) { return w.id === b.id; })) { look(i); return; }
    }
    setBanner('아직 하지 않은 블록이에요', 'info', 1600);
  }
  [['rpPrev', -1], ['rpNext', 1]].forEach(function (q) {
    var b = $(q[0]), tm = null;
    function go() { var ok = RP && !RP.live && RP.tr[RP.k + q[1]]; if (ok) { look(RP.k + q[1]); rpUsed(); } return ok; }
    function off() { clearTimeout(tm); }
    b.addEventListener('pointerdown', function () { ac(); off(); if (!go()) return; SFX.tap(); tm = setTimeout(function more() { if (go()) tm = setTimeout(more, 150); }, 450); });
    b.addEventListener('click', function (ev) { if (ev.detail === 0) go(); }); // 자판으로 누를 때
    window.addEventListener('pointerup', off); window.addEventListener('pointercancel', off);
  });
  window.addEventListener('keydown', function (ev) {
    var d = { ArrowLeft: -1, ArrowRight: 1 }[ev.key];
    if (d && screen === 'game' && RP && !RP.live && RP.tr[RP.k + d]) { ev.preventDefault(); look(RP.k + d); rpUsed(); }
  });
  var AUTO = Q.has('auto') ? { res: [], start: 0 } : null;
  function finishRun() {
    var res = run.res; S.running = false; $('btnClear').disabled = false;
    $('btnRun').textContent = '▶ 출발!'; $('btnRun').classList.remove('stop');
    if (res.ok) { onWin(res); }
    else {
      if (res.b) { S.errId = res.b.id; var er = blkOf(res.b.id); if (er) er.classList.add('err'); }
      S.fails++;
      if (S.fails >= 2 && !S.hint) $('btnHint').classList.add('call');
      loseHeart('run');
      var txt = MSG[res.reason];
      if (res.reason === 'full') txt = '한 번에 ' + S.lv.cap + '개까지 들 수 있어요';
      if (res.reason === 'incomplete') txt = res.final.hold ? '든 택배를 초록 칸에 내려놓아요' : res.final.del ? '택배가 아직 ' + (S.lv.total - res.final.del) + '개 있어요' : '택배가 있는 칸에서 집기를 해요';
      if (AUTO) { AUTO.res.push('X' + S.lv.id); document.title = 'AUTO FAIL ' + S.lv.id + ' ' + res.reason; return; }
      rpOpen(txt);
    }
  }
  $('btnRun').onclick = onRun;

  function onWin(res) {
    unhighlight();
    var blocks = RC.countProg(S.prog), stars = Math.min(RC.starsFor(S.lv, blocks), S.capStar);
    var prev = save.stars[S.lv.id] || 0, firstTime = !(prev > 0);
    if (stars > prev) save.stars[S.lv.id] = stars; persist(); clearDraft();
    SFX.win();
    if (AUTO) {
      AUTO.res.push(S.lv.id + ':' + stars); document.title = 'AUTO ' + AUTO.res.join(' ');
      setTimeout(autoNext, 30); return;
    }
    var ov = $('overlay'); ov.innerHTML = ''; ov.classList.add('on');
    var pop = h('div', 'pop');
    pop.appendChild(h('h2', '', firstTime && nextAllDone() ? '30단계 모두 배달 완료!' : stars === 3 ? '완벽해요!' : (S.fails ? '해냈어요!' : '배달 성공!')));
    var st = h('div', 'stars');
    for (var i = 0; i < 3; i++) {
      (function (i) {
        var on = i < stars, svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 64 64');
        var pg = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        var pts = []; for (var j = 0; j < 10; j++) { var a = -Math.PI / 2 + j * Math.PI / 5, r = j % 2 ? 13 : 29; pts.push((32 + Math.cos(a) * r).toFixed(1) + ',' + (34 + Math.sin(a) * r).toFixed(1)); }
        pg.setAttribute('points', pts.join(' ')); pg.setAttribute('fill', on ? '#ffd34a' : '#ffffff30'); pg.setAttribute('stroke', on ? '#c78a00' : '#ffffff40'); pg.setAttribute('stroke-width', '3'); pg.setAttribute('stroke-linejoin', 'round');
        svg.appendChild(pg); st.appendChild(svg);
        if (on) setTimeout(function () { svg.classList.add('in'); SFX.star(i); }, 250 + i * 300);
      })(i);
    }
    pop.appendChild(st);
    var lines = [];
    lines.push('블록 ' + blocks + '개');
    if (stars < 3 && S.capStar === 3) lines.push('블록 ' + S.lv.par + '개 이하면 별 3개!');
    else if (stars < 3) lines.push('하트를 지키고 힌트 없이 풀면 별 3개!');
    pop.appendChild(h('p', '', lines.join(' · ')));
    var nu = skinUnlockedNow(prev, stars);
    if (nu) pop.appendChild(h('p', '', '새 로봇 꾸미기 열림: ' + nu));
    var btns = h('div', 'btns');
    var again = h('button', '', '다시'); again.onclick = function () { ov.classList.remove('on'); loadLevel(S.i); };
    var last = S.i >= LEVELS.length - 1;
    var go = h('button', 'go', last ? '단계 고르기' : '다음 단계');
    go.onclick = function () { ov.classList.remove('on'); if (last) show('select'); else loadLevel(S.i + 1); };
    btns.appendChild(again); btns.appendChild(go); pop.appendChild(btns); ov.appendChild(pop);
  }
  function nextAllDone() { return LEVELS.every(function (l) { return save.stars[l.id] > 0; }); }
  function skinUnlockedNow(prev, stars) {
    var after = totalStars(), before = after - Math.max(0, stars - prev);
    for (var i = 0; i < SKINS.length; i++) if (SKINS[i].need > before && SKINS[i].need <= after) return SKINS[i].n;
    return null;
  }

  /* ---------- 자동 시험 ---------- */
  function fromParsed(list) { return list.map(function (b) { var o = { id: S.uid++, t: b.t }; if (b.t === 'rep') { o.n = b.n; o.body = fromParsed(b.body); } if (b.t === 'if') { o.c = b.c; o.body = fromParsed(b.body); } return o; }); }
  function fillSol() {
    var p = RC.parse(S.lv.sol); S.prog = { main: fromParsed(p.main), f: fromParsed(p.f) };
    S.cursor = { list: S.prog.main, idx: S.prog.main.length }; S.sel = null; renderProg();
  }
  function autoNext() {
    var n = S.i + 1;
    if (n >= LEVELS.length) { document.title = 'AUTO DONE ' + AUTO.res.join(' '); return; }
    loadLevel(n); fillSol(); setTimeout(onRun, 40);
  }

  /* ---------- 그리기 ---------- */
  var cv = $('cv'), cx2 = cv.getContext('2d'), tcv = $('titleCv'), tcx = tcv.getContext('2d'), scv = $('skinCv'), scx = scv.getContext('2d');
  var DPR = Math.min(2, window.devicePixelRatio || 1);
  function fit(c) {
    var w = c.clientWidth, hh = c.clientHeight;
    if (!w || !hh) return false;
    if (c.width !== Math.round(w * DPR) || c.height !== Math.round(hh * DPR)) { c.width = Math.round(w * DPR); c.height = Math.round(hh * DPR); }
    return true;
  }
  function stripRoom() { return S.lv.allow.indexOf('N') < 0 ? 75 : 94; } // 지도 아래에 미리 비워 두는 걸음 줄 자리
  function layoutStage() {
    var st = $('stage'), land = window.matchMedia('(min-aspect-ratio:1/1) and (min-width:700px)').matches;
    if (land || !S.lv) { st.style.flex = ''; return; }
    var hh = Math.min(window.innerWidth / S.lv.w * S.lv.h + 36 + stripRoom(), window.innerHeight * .5);
    st.style.flex = '0 0 ' + Math.round(Math.max(150, hh)) + 'px';
  }
  function resizeAll() { layoutStage(); fit(cv); fit(tcv); fit(scv); }
  window.addEventListener('resize', function () { resizeAll(); });

  function burst(gx, gy, n) {
    for (var i = 0; i < n; i++) V.parts.push({ x: gx + .5, y: gy + .5, vx: (Math.random() - .5) * 4, vy: -Math.random() * 3.5 - 1, life: 1, c: ['#ffd34a', '#ff6fa8', '#7ff3ff', '#a6ff7a'][i % 4] });
  }
  /* 로봇이 지나간 길. 갈 때와 올 때가 겹치지 않게 가는 쪽의 오른편에 긋는다 */
  function drawWay(c, tr, from, to, ox, oy, s, grow) {
    var arr = [], on = false; c.beginPath();
    for (var i = Math.max(1, from); i <= to; i++) {
      var a = tr[i - 1], b = tr[i], wall = b.fail === 'wall';
      if (b.act !== 'F' || (!wall && a.x === b.x && a.y === b.y)) continue;
      var dx = RC.DX[b.d], dy = RC.DY[b.d], x = ox + (a.x + .5 - dy * .07) * s, y = oy + (a.y + .5 + dx * .07) * s, len = (wall ? .4 : 1) * s * (i === to ? grow : 1);
      if (on) c.lineTo(x, y); else c.moveTo(x, y);
      on = true; c.lineTo(x + dx * len, y + dy * len);
      if (!wall && len > s * .6) arr.push([x + dx * s * .58, y + dy * s * .58, dx, dy]);
    }
    c.stroke(); c.setLineDash([]); c.beginPath();
    arr.forEach(function (p) { var r = s * .1; c.moveTo(p[0] + p[2] * r, p[1] + p[3] * r); c.lineTo(p[0] - p[2] * r - p[3] * r, p[1] - p[3] * r + p[2] * r); c.lineTo(p[0] - p[2] * r + p[3] * r, p[1] - p[3] * r - p[2] * r); c.closePath(); });
    c.fill();
  }
  function wayStyle(c, s, col, dash) { c.strokeStyle = c.fillStyle = col; c.lineWidth = Math.max(3, s * .075); c.lineCap = c.lineJoin = 'round'; c.setLineDash(dash ? [s * .02, s * .15] : []); }
  function drawBad(c, fr, ox, oy, s, col, r) { // 막힌 자리
    var w = fr.fail === 'wall', x = ox + (fr.x + .5 + (w ? RC.DX[fr.d] * .5 : .34)) * s, y = oy + (fr.y + .5 + (w ? RC.DY[fr.d] * .5 : -.34)) * s, q = s * r * .42;
    x = Math.max(s * r + 2, Math.min(cv.clientWidth - s * r - 2, x)); y = Math.max(s * r + 2, y);
    c.fillStyle = col; circle(c, x, y, s * r); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = s * r * .28; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - q, y - q); c.lineTo(x + q, y + q); c.moveTo(x + q, y - q); c.lineTo(x - q, y + q); c.stroke(); c.lineCap = 'butt';
  }
  function ring(c, x, y, s, now) { c.strokeStyle = '#e03131'; c.lineWidth = s * .06; c.setLineDash([s * .14, s * .1]); c.lineDashOffset = -now * .02; circle(c, x, y, s * .44); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0; }
  var lastNow = 0, G = { s: 0, oy: 0 };
  function drawGame(now) {
    if (!fit(cv) || !S.lv || !V) return;
    var c = cx2, W = cv.clientWidth, H = cv.clientHeight, lv = S.lv;
    c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, W, H);
    var dt = Math.min(.05, (now - lastNow) / 1000); lastNow = now;
    var pad = 10, low = RP ? RP.h : 0, s = Math.max(16, Math.floor(Math.min((W - pad * 2) / lv.w, (H - pad * 2 - 6 - low) / lv.h, 110)));
    if (!RP) low = Math.max(0, Math.min(stripRoom(), H - pad * 2 - 6 - s * lv.h));
    var oy = Math.floor((H - s * lv.h - low) / 2);
    if (RP && RP.top !== oy + s * lv.h + 16) { RP.top = oy + s * lv.h + 16; rpBox.style.top = RP.top + 'px'; }
    // 줄이 나오면서 지도가 작아질 때는 부드럽게
    if (G.lv !== lv || G.W !== W || G.H !== H || Math.abs(G.s - s) < .5) G.s = s; else G.s += (s - G.s) * .3;
    if (G.lv !== lv || G.W !== W || G.H !== H || Math.abs(G.oy - oy) < .5) G.oy = oy; else G.oy += (oy - G.oy) * .3;
    G.lv = lv; G.W = W; G.H = H; s = G.s; oy = G.oy;
    var ox = Math.floor((W - s * lv.w) / 2);
    var sx = 0, sy = 0;
    if (V.shake > 0) { sx = (Math.random() - .5) * 8 * V.shake; sy = (Math.random() - .5) * 8 * V.shake; V.shake = Math.max(0, V.shake - dt * 2.2); }
    c.save(); c.translate(sx, sy);
    // 판
    c.fillStyle = '#0b1230'; rr(c, ox - 8, oy - 6, s * lv.w + 16, s * lv.h + 18, 18); c.fill();
    c.fillStyle = '#e6d9bd'; rr(c, ox - 4, oy - 4, s * lv.w + 8, s * lv.h + 8, 14); c.fill();
    for (var y = 0; y < lv.h; y++) for (var x = 0; x < lv.w; x++) {
      var px = ox + x * s, py = oy + y * s;
      if (lv.wall[y][x]) { c.fillStyle = '#d3c4a5'; c.fillRect(px, py, s, s); continue; }
      c.fillStyle = (x + y) % 2 ? '#efe3c8' : '#e6d9bd'; c.fillRect(px, py, s, s);
    }
    // 시작 자리
    var stt = lv.start; c.strokeStyle = '#37a5c9'; c.lineWidth = Math.max(2, s * .05); c.setLineDash([s * .1, s * .07]);
    circle(c, ox + (stt[0] + .5) * s, oy + (stt[1] + .5) * s, s * .42); c.stroke(); c.setLineDash([]);
    // 순찰 경로
    lv.obs.forEach(function (o) {
      o.path.forEach(function (p) {
        c.fillStyle = 'rgba(255,170,0,.28)'; c.fillRect(ox + p[0] * s + 2, oy + p[1] * s + 2, s - 4, s - 4);
        c.strokeStyle = 'rgba(214,100,0,.75)'; c.lineWidth = 2; c.setLineDash([5, 4]); c.strokeRect(ox + p[0] * s + 3, oy + p[1] * s + 3, s - 6, s - 6); c.setLineDash([]);
        c.fillStyle = 'rgba(214,100,0,.8)'; c.font = '900 ' + Math.round(s * .3) + 'px sans-serif'; c.textAlign = 'center'; c.fillText('!', ox + (p[0] + .5) * s, oy + (p[1] + .5) * s + s * .1);
      });
    });
    var e = V.t0 ? frameE(now) : 1;
    var cur = V.cur, rob = interp(V.prev, cur, e);
    // 도착 칸
    var delivered = cur.del;
    for (y = 0; y < lv.h; y++) for (x = 0; x < lv.w; x++) if (lv.zone[y][x]) drawZone(c, ox + x * s, oy + y * s, s, now, delivered);
    // 지나간 길
    if (ghost) { wayStyle(c, s, '#b5a98c', true); drawWay(c, ghost, 1, ghost.length - 1, ox, oy, s, 1); }
    if (RP) {
      if (RP.k < RP.tr.length - 1 && !RP.live) { wayStyle(c, s, '#b5a98c', true); drawWay(c, RP.tr, RP.k + 1, RP.tr.length - 1, ox, oy, s, 1); }
      wayStyle(c, s, '#4156a6'); drawWay(c, RP.tr, 1, RP.k, ox, oy, s, V.fwd ? e : 1);
    }
    // 벽
    for (y = 0; y < lv.h; y++) for (x = 0; x < lv.w; x++) if (lv.wall[y][x]) drawWall(c, ox + x * s, oy + y * s, s);
    // 택배
    lv.parcels.forEach(function (p, i) { if (cur.pk[i]) drawParcel(c, ox + (p[0] + .5) * s, oy + (p[1] + .5) * s, s, Math.sin(now * .004 + i) * .05); });
    // 로봇
    var rxp = rob.x, ryp = rob.y;
    if (V.bump) { var be = (now - V.bump.t0) / 260; if (be < 1) { var k2 = Math.sin(be * Math.PI) * .22; rxp += RC.DX[cur.d] * k2; ryp += RC.DY[cur.d] * k2; } else V.bump = null; }
    var ang = (V.angFrom + (V.ang - V.angFrom) * e) * Math.PI / 2;
    var hop = 0; if (V.hop) { var he = (now - V.hopT) / 300; if (he < 1) hop = Math.sin(he * Math.PI) * .18; else V.hop = 0; }
    if (!S.running && !V.t0) hop = Math.abs(Math.sin(now * .003)) * .03;
    drawRobot(c, ox + (rxp + .5) * s, oy + (ryp + .5) * s, s, ang, save.skin, now, cur.hold, hop);
    // 막힌 자리, 아직 나르지 않은 택배
    if (ghost && ghost[ghost.length - 1].fail) drawBad(c, ghost[ghost.length - 1], ox, oy, s, '#c98b7c', .13);
    if (RP && !RP.live && RP.k === RP.tr.length - 1) {
      if (cur.fail) drawBad(c, cur, ox, oy, s, '#e03131', .19 + Math.sin(now * .006) * .015);
      if (cur.act === 'end') {
        if (cur.hold) { for (y = 0; y < lv.h; y++) for (x = 0; x < lv.w; x++) if (lv.zone[y][x]) ring(c, ox + (x + .5) * s, oy + (y + .5) * s, s, now); }
        else lv.parcels.forEach(function (p, i) { if (cur.pk[i]) ring(c, ox + (p[0] + .5) * s, oy + (p[1] + .5) * s, s, now); });
      }
    }
    // 순찰봇
    rob.obs.forEach(function (o) { drawObs(c, ox + (o[0] + .5) * s, oy + (o[1] + .5) * s, s, now); });
    // 알갱이
    for (var i = V.parts.length - 1; i >= 0; i--) {
      var p = V.parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 9 * dt; p.life -= dt * 1.2;
      if (p.life <= 0) { V.parts.splice(i, 1); continue; }
      c.globalAlpha = Math.max(0, p.life); c.fillStyle = p.c; circle(c, ox + p.x * s, oy + p.y * s, s * .06); c.fill(); c.globalAlpha = 1;
    }
    if (V.flash > 0) { c.fillStyle = 'rgba(255,60,60,' + (V.flash * .25) + ')'; c.fillRect(ox - 8, oy - 6, s * lv.w + 16, s * lv.h + 18); V.flash = Math.max(0, V.flash - dt * 2); }
    c.restore();
  }

  /* 시작 화면 */
  function drawTitle(now) {
    if (!fit(tcv)) return;
    var c = tcx, W = tcv.clientWidth, H = tcv.clientHeight;
    c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, W, H);
    for (var i = 0; i < 40; i++) { var sx = (i * 137.5) % W, sy = (i * 71.3) % (H * .5); c.fillStyle = 'rgba(255,255,255,' + (.25 + .25 * Math.sin(now * .002 + i)) + ')'; c.fillRect(sx, sy, 2, 2); }
    var s = Math.min(W / 9, H / 7, 90), gy = H * .86;
    c.fillStyle = '#0b1230'; c.fillRect(0, gy + s * .3, W, H);
    c.fillStyle = '#e6d9bd'; c.fillRect(0, gy - s * .5, W, s * .8);
    for (var x = 0; x < W / s + 1; x++) { c.fillStyle = x % 2 ? '#efe3c8' : '#e6d9bd'; c.fillRect(x * s, gy - s * .5, s, s * .8); }
    for (x = 0; x < Math.ceil(W / s); x += 2) { drawWall(c, x * s + s * .1, gy - s * 1.5, s * .9); }
    var tt = (now * .00035) % 1, rx = -s + tt * (W + 2 * s);
    drawParcel(c, W * .62, gy - s * .1, s * .9, 0);
    drawZone(c, W * .8 - s / 2, gy - s * .5, s, now, 0);
    drawRobot(c, rx, gy - s * .1, s * 1.1, 0, save.skin, now, rx > W * .62 ? 1 : 0, Math.abs(Math.sin(now * .012)) * .05);
  }
  function drawSkinStage(now) {
    if (!fit(scv)) return;
    var c = scx, W = scv.clientWidth, H = scv.clientHeight; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, W, H);
    var s = Math.min(W * .45, H * .6);
    c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.ellipse(W / 2, H * .72, s * .9, s * .22, 0, 0, 6.3); c.fill();
    drawRobot(c, W / 2, H * .58, s, Math.sin(now * .002) * .35, save.skin, now, 0, Math.abs(Math.sin(now * .004)) * .05);
  }
  function loop(now) {
    if (screen === 'game') drawGame(now); else if (screen === 'title') drawTitle(now); else if (screen === 'skin') drawSkinStage(now);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  /* ---------- 시작 ---------- */
  setGradeUI();
  var sp = Q.get('screen');
  if (Q.has('stage')) {
    var si = Math.max(0, Math.min(LEVELS.length - 1, (+Q.get('stage') || 1) - 1));
    loadLevel(si); show('game');
    if (Q.has('fill') || Q.has('run')) fillSol();
    if (Q.has('run')) setTimeout(onRun, 300);
    if (Q.has('fail')) { var fb = { id: S.uid++, t: 'F' }; S.prog.main.push(fb, { id: S.uid++, t: 'F' }, { id: S.uid++, t: 'F' }, { id: S.uid++, t: 'F' }, { id: S.uid++, t: 'F' }, { id: S.uid++, t: 'F' }, { id: S.uid++, t: 'F' }, { id: S.uid++, t: 'F' }, { id: S.uid++, t: 'F' }); S.cursor = { list: S.prog.main, idx: S.prog.main.length }; renderProg(); setTimeout(onRun, 300); }
    if (Q.has('auto')) { AUTO.start = si; S.speed = 1; fillSol(); setTimeout(onRun, 100); }
  } else if (sp === 'select') show('select');
  else if (sp === 'skin') show('skin');
  if (Q.has('testdrag')) setTimeout(function () {
    var chip = document.querySelector('#palette [data-t="F"]'), slot = document.querySelector('#mainList .slot');
    function ev(t, el, x, y) { el.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, clientX: x, clientY: y })); }
    var r1 = chip.getBoundingClientRect(), r2 = slot.getBoundingClientRect();
    ev('pointerdown', chip, r1.left + 5, r1.top + 5); ev('pointermove', window, r1.left + 40, r1.top - 30);
    ev('pointermove', window, r2.left + 5, r2.top + 5); ev('pointerup', window, r2.left + 5, r2.top + 5);
    chip.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 8, clientX: r1.left + 5, clientY: r1.top + 5 })); window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 8, clientX: r1.left + 5, clientY: r1.top + 5 }));
    document.title = 'DRAG ' + S.prog.main.length;
  }, 300);
  if (Q.has('tdraw')) setInterval(function () { if (screen === 'game') drawGame(performance.now()); else if (screen === 'title') drawTitle(performance.now()); }, 40);
  window.__RC = { S: function () { return S; }, LEVELS: LEVELS };
})();
