/* 로봇 택배 코딩 - 규칙 엔진 (브라우저·node 공용) */
(function (root) {
  'use strict';
  var DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

  /* ---------- 프로그램 문자열 파서 (모범 풀이용) ----------
     F L R G D W C : 한 칸 블록, 3*[ ... ] : 반복, ?wall[ ... ] : 만약, '|' 뒤는 함수 본문 */
  function parseSeq(s) {
    var i = 0;
    function seq() {
      var out = [];
      while (i < s.length) {
        var ch = s[i];
        if (ch === ' ' || ch === '\n') { i++; continue; }
        if (ch === ']') break;
        if (/[0-9]/.test(ch)) {
          var n = 0;
          while (/[0-9]/.test(s[i])) { n = n * 10 + (+s[i]); i++; }
          i += 2; // *[
          var body = seq(); i++;
          out.push({ t: 'rep', n: n, body: body });
          continue;
        }
        if (ch === '?') {
          i++; var c = '';
          while (s[i] !== '[') { c += s[i]; i++; }
          i++; var b = seq(); i++;
          out.push({ t: 'if', c: c, body: b });
          continue;
        }
        out.push({ t: ch }); i++;
      }
      return out;
    }
    return seq();
  }
  function parse(src) {
    var p = src.split('|');
    return { main: parseSeq(p[0]), f: p[1] ? parseSeq(p[1]) : [] };
  }
  function count(list) {
    var n = 0;
    for (var i = 0; i < list.length; i++) { n++; if (list[i].body) n += count(list[i].body); }
    return n;
  }
  function countProg(p) { return count(p.main) + count(p.f); }

  /* ---------- 칸·장애물 ---------- */
  function isWall(lv, x, y) { return x < 0 || y < 0 || x >= lv.w || y >= lv.h || lv.wall[y][x]; }
  function isZone(lv, x, y) { return lv.zone[y][x]; }
  function obsPos(o, t) {
    var m = o.path.length;
    if (m === 1) return o.path[0];
    var per = 2 * (m - 1);
    var k = (((t + (o.ph || 0)) % per) + per) % per;
    return o.path[k < m ? k : per - k];
  }
  function obsAll(lv, t) { return lv.obs.map(function (o) { return obsPos(o, t); }); }

  function init(lv) {
    return { x: lv.start[0], y: lv.start[1], d: lv.start[2], hold: 0, del: 0, t: 0, pk: lv.parcels.map(function () { return 1; }) };
  }
  function parcelAt(lv, st, x, y) {
    for (var i = 0; i < lv.parcels.length; i++)
      if (st.pk[i] && lv.parcels[i][0] === x && lv.parcels[i][1] === y) return i;
    return -1;
  }
  function cond(lv, st, c) {
    var fx = st.x + DX[st.d], fy = st.y + DY[st.d];
    if (c === 'wall') return isWall(lv, fx, fy);
    if (c === 'clear') return !isWall(lv, fx, fy);
    if (c === 'parcel') return parcelAt(lv, st, st.x, st.y) >= 0;
    if (c === 'zone') return isZone(lv, st.x, st.y);
    if (c === 'danger') {
      return lv.obs.some(function (o) { var p = obsPos(o, st.t + 1); return p[0] === fx && p[1] === fy; });
    }
    return false;
  }
  /* 기본 동작 한 번. 돌려주는 값 {s:새상태, bad:실패이유|null} */
  function apply(lv, st, a) {
    var s = { x: st.x, y: st.y, d: st.d, hold: st.hold, del: st.del, t: st.t, pk: st.pk.slice() };
    var bad = null;
    if (a === 'F') {
      var nx = s.x + DX[s.d], ny = s.y + DY[s.d];
      if (isWall(lv, nx, ny)) bad = 'wall'; else { s.x = nx; s.y = ny; }
    } else if (a === 'L') s.d = (s.d + 3) % 4;
    else if (a === 'R') s.d = (s.d + 1) % 4;
    else if (a === 'G') {
      var i = parcelAt(lv, s, s.x, s.y);
      if (i < 0) bad = 'nothing'; else if (s.hold >= lv.cap) bad = 'full'; else { s.pk[i] = 0; s.hold++; }
    } else if (a === 'D') {
      if (s.hold <= 0) bad = 'empty'; else if (!isZone(lv, s.x, s.y)) bad = 'nozone'; else { s.hold--; s.del++; }
    }
    if (bad) return { s: st, bad: bad };
    var t0 = s.t; s.t++;
    for (var k = 0; k < lv.obs.length; k++) {
      var p0 = obsPos(lv.obs[k], t0), p1 = obsPos(lv.obs[k], s.t);
      if (p1[0] === s.x && p1[1] === s.y) return { s: s, bad: 'hit' };
      if ((st.x !== s.x || st.y !== s.y) && p1[0] === st.x && p1[1] === st.y && p0[0] === s.x && p0[1] === s.y) return { s: s, bad: 'hit' };
    }
    return { s: s, bad: null };
  }

  /* ---------- 실행 ---------- */
  function frame(lv, st, b, act, extra) {
    var f = { x: st.x, y: st.y, d: st.d, hold: st.hold, del: st.del, t: st.t, pk: st.pk.slice(), obs: obsAll(lv, st.t), b: b, act: act };
    if (extra) for (var k in extra) f[k] = extra[k];
    return f;
  }
  /* 걸음마다 지금 어느 반복의 몇 번째인지(at)와 이번 바퀴에 물은 조건의 답(ask)도 적는다.
     블록을 다 하고도 택배가 있으면 끝에 'end' 걸음을 하나 더한다 */
  function run(lv, prog, opt) {
    opt = opt || {};
    var bat = opt.bat !== undefined ? opt.bat : lv.bat;
    var st = init(lv), trace = [], steps = 0, res = null;
    var at = [], ask = {}, late = null, calls = 0;
    function copy(o) { var q = {}; for (var k in o) q[k] = o[k]; return q; }
    function note(s, b, act, fail) {
      trace.push(frame(lv, s, b, act, { at: at.slice(), ask: copy(ask) }));
      if (fail) trace[trace.length - 1].fail = fail;
      late = null;
    }
    function prim(b) {
      if (res) return false;
      if (steps >= bat) { res = { ok: false, reason: 'battery', b: b }; note(st, b, b.t, 'battery'); return false; }
      steps++;
      var r = apply(lv, st, b.t);
      if (r.bad) {
        res = { ok: false, reason: r.bad, b: b };
        note(r.s, b, b.t, r.bad);
        return false;
      }
      st = r.s;
      note(st, b, b.t);
      if (st.del >= lv.total) { res = { ok: true, b: b }; return false; }
      return true;
    }
    function inside(where, list, inF) {
      var keep = ask, ok;
      ask = copy(keep); at.push(where);
      ok = exec(list, inF);
      at.pop(); ask = keep;
      return ok;
    }
    function exec(list, inF) {
      for (var i = 0; i < list.length; i++) {
        var b = list[i];
        if (b.t === 'rep') {
          for (var k = 1; k <= b.n; k++) {
            var was = steps;
            if (!inside({ id: b.id, k: k, n: b.n }, b.body, inF)) return false;
            if (steps === was && k < b.n - 1) k = b.n - 1; // 한 바퀴에 아무 일도 없으면 뒤 바퀴도 같으니 마지막 바퀴로
          }
        }
        else if (b.t === 'if') {
          var yes = cond(lv, st, b.c); ask[b.id] = yes; late = { at: at.slice(), ask: copy(ask) };
          if (yes && !exec(b.body, inF)) return false;
        }
        else if (b.t === 'C') { if (!inF && !inside({ id: b.id, call: ++calls }, prog.f, true)) return false; }
        else if (!prim(b)) return false;
      }
      return true;
    }
    note(st, null, 'start');
    exec(prog.main, false);
    if (!res) {
      res = { ok: false, reason: 'incomplete' };
      trace.push(frame(lv, st, null, 'end', late || { at: [], ask: {} }));
    }
    res.steps = steps; res.trace = trace; res.final = st;
    return res;
  }

  /* ---------- 단계 데이터 만들기 ---------- */
  function compile(raw) {
    var lv = {}; for (var k in raw) lv[k] = raw[k];
    var rows = raw.map; lv.h = rows.length; lv.w = rows[0].length;
    lv.wall = []; lv.zone = []; lv.parcels = [];
    for (var y = 0; y < lv.h; y++) {
      lv.wall.push([]); lv.zone.push([]);
      for (var x = 0; x < lv.w; x++) {
        var ch = rows[y][x];
        lv.wall[y].push(ch === '#'); lv.zone[y].push(ch === 'Z');
        if (ch === 'P') lv.parcels.push([x, y]);
      }
    }
    lv.total = lv.parcels.length; lv.cap = raw.cap || 1; lv.obs = raw.obs || [];
    var prog = parse(raw.sol);
    lv.par = countProg(prog);
    lv.bat = 1e9;
    var r = run(lv, prog);
    lv.steps = r.steps; lv.solOk = r.ok; lv.solReason = r.reason;
    lv.bat = raw.bat || Math.max(r.steps + 8, Math.ceil(r.steps * 1.5));
    lv.lim = lv.par + 4;
    return lv;
  }
  function starsFor(lv, blocks) { return blocks <= lv.par ? 3 : (blocks <= lv.par + 2 ? 2 : 1); }

  var API = { DX: DX, DY: DY, parse: parse, count: count, countProg: countProg, init: init, apply: apply, cond: cond, run: run,
    compile: compile, starsFor: starsFor, obsPos: obsPos, obsAll: obsAll, isWall: isWall, isZone: isZone, parcelAt: parcelAt };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.RC = API;
})(typeof window !== 'undefined' ? window : this);
