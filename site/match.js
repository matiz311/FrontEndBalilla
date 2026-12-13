// The hero table plays a match on a loop: 8-8, team A scores (9-8), the ball is served again at midfield from the side
// of the team that conceded, team B equalises (9-9), then a new match starts from 8-8 with a serve at midfield. The ball
// follows a fixed script; the rods react to it: the team in possession opens gaps and the holder keeps the ball at its
// feet, the other team shadows the ball a little late and just misses it. Runs only while the table is on screen;
// nothing moves with reduced motion.
(() => {
  const svg = document.querySelector('svg.table');
  if (!svg || !window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const FY = 80, FH = 440, LEFT = 90, RIGHT = 910;   // playing field
  const HALF_W = 15 + 11, CLEAR = 34;                // a man's half width plus the ball radius; vertical clearance
  const LAG = 220, KICK_MS = 280;
  const ball = svg.querySelector('.ball');
  const rods = [...svg.querySelectorAll('.rod')].map(g => {
    const men = [...g.querySelectorAll('.man')].map(el => ({el, fig: el.querySelector('.fig'), y: +el.dataset.y}));
    const first = men[0].y, last = men[men.length - 1].y, one = men.length === 1;
    return {g, men, team: g.dataset.team === 'a' ? 'A' : 'B', dir: g.dataset.team === 'a' ? 1 : -1, x: +g.dataset.x,
      min: one ? -90 : FY + 24 - first, max: one ? 90 : FY + FH - 24 - last, off: 0, phase: Math.random() * 6.3, kick: null, swung: -1};
  });
  const beads = {A: svg.querySelector('.bead9[data-team="a"]'), B: svg.querySelector('.bead9[data-team="b"]')};
  if (rods.length !== 8 || !ball || !beads.A || !beads.B) return;

  // Rods left to right: 0 A goalkeeper, 1 A defence, 2 B attack, 3 A midfield, 4 B midfield, 5 A attack, 6 B defence,
  // 7 B goalkeeper. A ball held by a rod sits 27 px in front of it (just touching the feet). The serve comes in through
  // the side wall at the centre line, on the side of the team that conceded (team A's handles at the bottom, B's at the
  // top), and rolls to midfield between the two five-man rods.
  const out = p => 1 - (1 - p) * (1 - p), inOut = p => p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p), shot = p => 1 - Math.pow(1 - p, 1.4);
  const script = [
    {appear: [500, 506], dur: 300, team: 'A', reset: true},              // new match: serve from team A's side
    {to: [476, 292], dur: 1100, team: 'A', ease: out},                  // rolls to midfield, A midfield takes it
    {to: [476, 316], dur: 500, hold: 3, ease: inOut},                   // midfield drags the ball
    {to: [681, 232], dur: 650, kick: 3, hold: 5, ease: out},            // pass to the attack
    {to: [681, 330], dur: 480, hold: 5, ease: inOut},                   // pull
    {to: [925, 290], dur: 430, kick: 5, goal: 'A', ease: shot},         // shot: 9-8
    {pause: 1000},
    {appear: [500, 94], dur: 300, team: 'B'},                           // serve from the side of B, who conceded
    {to: [524, 308], dur: 1100, team: 'B', ease: out},                  // B midfield takes it
    {to: [524, 262], dur: 600, hold: 4, ease: inOut},
    {to: [319, 318], dur: 650, kick: 4, hold: 2, ease: out},
    {to: [319, 238], dur: 480, hold: 2, ease: inOut},
    {to: [75, 312], dur: 430, kick: 2, goal: 'B', ease: shot},          // shot: 9-9
    {pause: 1500},
  ];
  let t0 = 0, last = [500, 506];
  for (const s of script) {
    s.t0 = t0; s.dur = s.dur ?? s.pause;
    if (s.appear) { s.from = s.appear; s.to = s.appear; }
    else if (s.to) s.from = last;
    if (s.to) last = s.to;
    s.team = s.team ?? (s.kick !== undefined ? rods[s.kick].team : null);
    t0 += s.dur;
  }
  const LOOP = t0;

  const segmentAt = t => script.find(s => t >= s.t0 && t < s.t0 + s.dur) ?? script[script.length - 1];
  function ballAt(t) {
    t = ((t % LOOP) + LOOP) % LOOP;
    const s = segmentAt(t), p = Math.min(1, (t - s.t0) / s.dur);
    if (s.pause) return {x: 500, y: 300, o: 0, s, p};
    if (s.appear) return {x: s.from[0], y: s.from[1], o: Math.min(1, p * 2.5), s, p};
    const e = s.ease(p), x = s.from[0] + (s.to[0] - s.from[0]) * e, y = s.from[1] + (s.to[1] - s.from[1]) * e;
    const o = s.goal ? Math.max(0, Math.min(1, x < LEFT ? (x - 75) / (LEFT - 75) : x > RIGHT ? (925 - x) / (925 - RIGHT) : 1)) : 1;
    return {x, y, o, s, p};
  }

  const clamp = (v, r) => Math.max(r.min, Math.min(r.max, v));
  // Offset that brings the man best placed to reach `y` onto it (within the rod's travel).
  function align(r, y) {
    let best = 0, bestRes = Infinity, bestAbs = Infinity;
    for (const m of r.men) {
      const d = y - m.y, c = clamp(d, r), res = Math.abs(d - c);
      if (res < bestRes - 0.5 || (Math.abs(res - bestRes) <= 0.5 && Math.abs(d) < bestAbs)) { best = c; bestRes = res; bestAbs = Math.abs(d); }
    }
    return best;
  }
  // Offset that leaves the ball in the gap between two men (a goalkeeper steps aside).
  function gap(r, y) {
    if (r.men.length === 1) { const d = y - r.men[0].y; return clamp(d + (d > 0 || d === 0 && r.off < 0 ? -48 : 48), r); }
    let best = 0, bestRes = Infinity;
    for (let k = 0; k + 1 < r.men.length; k++) {
      const d = y - (r.men[k].y + r.men[k + 1].y) / 2, c = clamp(d, r), res = Math.abs(d - c) + Math.abs(c - r.off) * 0.01;
      if (res < bestRes) { best = c; bestRes = res; }
    }
    return best;
  }
  // Moves the offset the least so that no man of the rod covers the ball.
  function clear(r, off, y) {
    for (const m of r.men) {
      const dy = y - (m.y + off);
      if (Math.abs(dy) >= CLEAR) continue;
      const options = [y - m.y - CLEAR, y - m.y + CLEAR].filter(o => o >= r.min - 0.1 && o <= r.max + 0.1);
      if (options.length) off = options.sort((a, b) => Math.abs(a - off) - Math.abs(b - off))[0];
    }
    return off;
  }
  function kick(r, y, now) {
    let man = r.men[0];
    for (const m of r.men) if (Math.abs(m.y + r.off - y) < Math.abs(man.y + r.off - y)) man = m;
    if (r.kick && r.kick.man !== man) r.kick.man.fig.removeAttribute('transform');
    r.kick = {man, at: now};
  }
  function score(team, on) {
    const b = beads[team];
    b.style.transform = on ? 'translateY(-106px)' : '';
    b.style.opacity = on ? '1' : '';
  }

  let clock = 0, prevLoop = -1, prevSeg = null, running = false, lastFrame = 0;
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now; clock += dt * 1000;
    const t = clock % LOOP, b = ballAt(t), s = b.s, late = ballAt(clock - LAG);

    // Script events: a new segment kicks, a finished goal segment moves the abacus, a new loop resets it to 8-8.
    if (s !== prevSeg) {
      const loop = Math.floor(clock / LOOP);
      if (prevSeg && prevSeg.goal) score(prevSeg.goal, true);
      if (s.reset && loop !== prevLoop) { score('A', false); score('B', false); prevLoop = loop; }
      if (s.kick !== undefined) kick(rods[s.kick], b.y, clock);
      rods.forEach(r => { r.swung = -1; });
      prevSeg = s;
    }

    const moving = s.to && !s.appear && !s.pause, forward = moving ? Math.sign(s.to[0] - s.from[0]) : 0;
    // Where the ball will cross a rod it is heading to, in this segment (null if it will not reach it).
    const crossing = r => {
      if (!moving || (r.x - b.x) * forward <= 0 || (s.to[0] - r.x) * forward < 0 || Math.abs(r.x - b.x) > 180) return null;
      return s.from[1] + (s.to[1] - s.from[1]) * (r.x - s.from[0]) / (s.to[0] - s.from[0]);
    };
    rods.forEach((r, i) => {
      const ahead = r.dir * (b.x - r.x), visible = b.o > 0.05;
      let target, rate;
      if (!visible) { target = 0; rate = 2; }
      else if (i === s.hold && ahead >= HALF_W) { target = align(r, b.y); rate = 22; }
      else if (r.team === s.team) {
        if (ahead < 0 && forward === r.dir) { target = gap(r, b.y); rate = 10; }   // the ball will pass: open the way
        else { target = align(r, b.y); rate = 4; }
      } else { target = align(r, late.y); rate = 7; }                                // the defence reacts a little late
      const holding = i === s.hold && ahead >= HALF_W, cross = holding ? null : crossing(r);
      if (cross !== null && r.team === s.team && i !== s.hold) target = gap(r, cross);   // open the way where it will pass
      if (!holding) target += 3 * Math.sin(clock / 700 + r.phase);
      if (cross !== null) target = clear(r, target, cross);                              // defenders arrive just too late
      else if (visible && Math.abs(b.x - r.x) < 70 && !holding) target = clear(r, target, b.y);
      r.off = clamp(r.off + (target - r.off) * (1 - Math.exp(-rate * dt)), r);
      if (visible && Math.abs(b.x - r.x) < HALF_W && !holding) r.off = clamp(clear(r, r.off, b.y), r);
      // A defender swings at a ball that is passing by.
      if (visible && moving && r.team !== s.team && Math.abs(b.x - r.x) < 60 && r.swung !== i) { r.swung = i; kick(r, b.y, clock); }
      r.g.setAttribute('transform', `translate(0 ${r.off.toFixed(1)})`);
      if (r.kick) {
        const p = (clock - r.kick.at) / KICK_MS;
        if (p >= 1) { r.kick.man.fig.removeAttribute('transform'); r.kick = null; }
        else { const k = 1 + 0.6 * Math.sin(Math.PI * p); r.kick.man.fig.setAttribute('transform', `translate(${(r.dir * 15 * (k - 1)).toFixed(1)} 0) scale(${k.toFixed(3)} 1)`); }
      }
    });
    ball.setAttribute('cx', b.x.toFixed(1)); ball.setAttribute('cy', b.y.toFixed(1)); ball.setAttribute('opacity', b.o.toFixed(2));
    requestAnimationFrame(frame);
  }
  function play(on) {
    if (on === running) return;
    running = on;
    if (on) requestAnimationFrame(now => { lastFrame = now; frame(now); });
  }
  let onScreen = true;
  const update = () => play(onScreen && document.visibilityState === 'visible');
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { onScreen = es[0].isIntersecting; update(); }).observe(svg);
  document.addEventListener('visibilitychange', update);
  update();
})();
