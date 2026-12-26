/* 로봇 택배 코딩 - 단계 데이터. start=[x,y,방향(0동 1남 2서 3북)] */
(function (root) {
  'use strict';
  var CHAPTERS = [
    { id: 1, name: '순서대로', color: '#4aa3ff' },
    { id: 2, name: '반복해요', color: '#a66bff' },
    { id: 3, name: '만약에', color: '#3ecf8e' },
    { id: 4, name: '요령 만들기', color: '#ff6fa8' },
    { id: 5, name: '종합 배달', color: '#ffb02e' }
  ];
  var L = [];
  function add(ch, name, map, start, sol, extra) {
    var o = { ch: ch, name: name, map: map, start: start, sol: sol };
    if (extra) for (var k in extra) o[k] = extra[k];
    L.push(o);
  }
  var P3 = function (x) { return [[x, 0], [x, 1], [x, 2]]; };

  /* 1장 순서대로 : F L R G D */
  add(1, '첫 배달', ['......', '..PZ..', '......'], [0, 1, 0], 'F F G F D');
  add(1, '모퉁이 돌기', ['..P..', '.###.', '....Z'], [0, 0, 0], 'F F G F F R F F D');
  add(1, '위로 올라가요', ['...Z.', '.....', '...P.'], [0, 2, 0], 'F F F G L F F D');
  add(1, '벽 돌아가기', ['..#.Z', '.P#..', '.....'], [0, 0, 0], 'F R F G F L F F F L F F D');
  add(1, '두 개 배달', ['......', '.PZP..', '......'], [0, 1, 0], 'F G F D F G L L F D');
  add(1, '계단 길', ['..###', '#P.##', '##.Z#'], [0, 0, 0], 'F R F G L F R F L F D');
  add(1, '먼 길 배달', ['...P', '.##.', 'Z...'], [0, 0, 0], 'F F F G R F F R F F F D');

  /* 2장 반복 */
  add(2, '긴 복도', ['........', '......PZ', '........'], [0, 1, 0], '6*[F] G F D');
  add(2, 'ㄱ자 길', ['....P', '.###.', '.###.', '.###.', '....Z'], [0, 0, 0], '4*[F] G R 4*[F] D');
  add(2, '계단 반복', ['..###', '#..##', '##..#', '###PZ'], [0, 0, 0], '3*[F R F L] G F D');
  add(2, '싹쓸이', ['........', '.PPP.Z..', '........'], [0, 1, 0], '3*[F G] 2*[F] 3*[D]', { cap: 3 });
  add(2, '네모 한 바퀴', ['.PPP', '.##P', 'Z##P', 'PPPP'], [0, 0, 0], '3*[3*[F G] R] F 9*[D]', { cap: 9 });
  add(2, '지나가는 순찰봇', ['###.###', '.P....Z', '###.###'], [0, 1, 0], 'F G W 5*[F] D', { obs: [{ path: P3(3), ph: 1 }] });
  add(2, '순찰봇 둘', ['###.##.##', '.P......Z', '###.##.##'], [0, 1, 0], 'F G W 3*[F] W 4*[F] D', { obs: [{ path: P3(3), ph: 1 }, { path: P3(6), ph: 1 }] });

  /* 3장 만약에 */
  add(3, '택배 찾기', ['........', '..P..P.Z', '........'], [0, 1, 0], '7*[F ?parcel[G]] D D', { cap: 2 });
  add(3, '돌아가는 길', ['.....', '.###.', '.###.', '.###.', 'Z...P'], [0, 0, 0], '12*[?parcel[G] ?wall[R] F] D');
  add(3, '번갈아 배달', ['#######', '.PZPZPZ', '#######'], [0, 1, 0], '6*[F ?parcel[G] ?zone[D]]');
  add(3, '반대로 한 바퀴', ['..Z...', '.####.', '.####P', '.####.', '...P..'], [0, 0, 1], '16*[?parcel[G] ?wall[L] F] D D', { cap: 2 });
  add(3, '꼬불꼬불 길', ['...###', '##P###', '##....', '###Z..'], [0, 0, 0], '10*[?parcel[G] ?wall[R ?wall[L L]] F] D');
  add(3, '순찰봇 피하기', ['###.##.##', '.P.....PZ', '###.##.##'], [0, 1, 0], '8*[?parcel[G] ?danger[W] F] D D', { cap: 2, obs: [{ path: P3(3), ph: 0 }, { path: P3(6), ph: 2 }] });

  /* 4장 요령(함수) */
  add(4, '허들 넘기', ['#...#.....#', '..#.P.#.#.Z', '###########'], [0, 1, 0], 'F C F G F C C F D | L F R F F R F L');
  add(4, '곁방 택배', ['##P#P##P##', '.........Z', '##########'], [0, 1, 0], '2*[F F C] 3*[F] C 2*[F] 3*[D] | L F G L L F L', { cap: 3 });
  add(4, '지그재그 청소', ['.PPP.', 'PPP..', '.PPPZ'], [0, 0, 0], 'C R F R C L F L C F 9*[D] | 3*[F G]', { cap: 9 });
  add(4, '허들 위 택배', ['#.P.P.#.P.#', '..#.#...#.Z', '###########'], [0, 1, 0], 'F C C 2*[F] C F 3*[D] | L F R F G F R F L', { cap: 3 });

  /* 5장 종합 */
  add(5, '야간 순찰', ['###.##.#####', '.P...P....PZ', '###.##.#.###'], [0, 1, 0], '11*[?parcel[G] ?danger[W] F] 3*[D]',
    { cap: 3, obs: [{ path: P3(3), ph: 0 }, { path: P3(6), ph: 1 }, { path: [[8, 1], [8, 2]], ph: 0 }] });
  add(5, '순찰 고리', ['...P.', 'Z#.#.', '.##..', 'P#.#.', '.....'], [0, 0, 0], '15*[?parcel[G] ?wall[R] ?danger[W] F] D D',
    { cap: 2, obs: [{ path: [[4, 2], [3, 2]], ph: 0 }, { path: [[2, 0], [2, 1]], ph: 1 }, { path: [[2, 4], [2, 3]], ph: 0 }] });
  add(5, '반대 고리', ['..Z...', '.###..', '..###P', '.###..', '...P..'], [0, 0, 1], '16*[?parcel[G] ?wall[L] ?danger[W] F] D D',
    { cap: 2, obs: [{ path: [[0, 2], [1, 2]], ph: 0 }, { path: [[4, 4], [4, 3]], ph: 1 }, { path: [[5, 1], [4, 1]], ph: 0 }] });
  add(5, '꼬불길 순찰', ['...#....', '##.#.##.', '##P..##.', '#######Z'], [0, 0, 0], '14*[?parcel[G] ?wall[R ?wall[L L]] ?danger[W] F] D',
    { obs: [{ path: [[1, 0], [1, 1]], ph: 1 }, { path: [[3, 2], [3, 1]], ph: 1 }, { path: [[6, 0], [6, 1]], ph: 1 }] });
  add(5, '곁방과 순찰봇', ['##P##.##P###', '...........Z', '#####.######'], [0, 1, 0], '2*[F] C 2*[F] ?danger[W] 4*[F] C 3*[F] D D | L F G L L F L',
    { cap: 2, obs: [{ path: P3(5), ph: 0 }] });
  add(5, '대형 창고', ['.P..P.', '..P..P', 'P....Z'], [0, 0, 0], 'C R F R C L F L C 5*[D] | 6*[?parcel[G] ?clear[F]]', { cap: 5 });

  /* 처음 등장하는 블록 알림 / 쓸 수 있는 블록 */
  var NEWAT = { 8: 'rep', 13: 'W', 15: 'if', 20: 'danger', 21: 'C' };
  L.forEach(function (lv, i) {
    var n = i + 1; lv.id = n;
    var a = 'FLRGD';
    if (lv.ch >= 2) a += 'N';
    if (n >= 13) a += 'W';
    if (lv.ch >= 3) a += 'I';
    if (lv.ch >= 4) a += 'C';
    lv.allow = a;
    lv.conds = lv.ch < 3 ? [] : (n >= 20 ? ['wall', 'clear', 'parcel', 'zone', 'danger'] : ['wall', 'clear', 'parcel', 'zone']);
    if (NEWAT[n]) lv.isNew = NEWAT[n];
  });
  var API = { CHAPTERS: CHAPTERS, LEVELS: L };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.RCDATA = API;
})(typeof window !== 'undefined' ? window : this);
