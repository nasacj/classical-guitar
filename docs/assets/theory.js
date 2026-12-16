/* Interactive widgets for the music-theory chapters: piano keyboard, staff, intervals,
   harmonics, beats, temperament, scales. Each widget is a <div class="w" data-w="...">.
   Piano sound: Salamander Grand Piano samples in assets/piano/ (CC BY 3.0); additive synth until loaded. */
(() => {
const L = 'CDEFGAB', LPC = [0, 2, 4, 5, 7, 9, 11], BLACK = [1, 3, 6, 8, 10];
const ACC = { '-2': '𝄫', '-1': '♭', '0': '', '1': '♯', '2': '𝄪' };
const BASE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* ---------- notes ---------- */
const midiOf = n => 12 * (n.o + 1) + LPC[n.l] + n.a;
const nameOf = (n, oct = true) => L[n.l] + ACC[n.a] + (oct ? n.o : '');
const freq = m => 440 * 2 ** ((m - 69) / 12);
function spell(m, pref) {
  const pc = ((m % 12) + 12) % 12, o = Math.floor(m / 12) - 1;
  let l = LPC.indexOf(pc);
  if (l >= 0) return { l, a: 0, o };
  if (pref < 0) return { l: LPC.indexOf(pc + 1), a: -1, o };
  return { l: LPC.indexOf(pc - 1), a: 1, o };
}
function both(m) { const s = spell(m, 1); return s.a ? nameOf(s) + ' / ' + nameOf(spell(m, -1)) : nameOf(s); }
function up(root, steps, st) {
  const l = root.l + steps, o = root.o + Math.floor(l / 7), ll = l % 7;
  return { l: ll, o, a: midiOf(root) + st - (12 * (o + 1) + LPC[ll]) };
}

/* ---------- sound ---------- */
let ac = null, bus = null, pload = null;
const PB = {}, PS = 'A2 C3 Ds3 Fs3 A3 C4 Ds4 Fs4 A4 C5 Ds5 Fs5 A5 C6'.split(' ');
const pm = n => 12 * (+n.slice(-1) + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[n[0]] + (n.includes('s') ? 1 : 0);
function ctx() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor();
    bus = ac.createGain(); bus.gain.value = .8; bus.connect(comp).connect(ac.destination);
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function loadPiano() {
  if (pload) return pload;
  ctx();
  pload = Promise.all(PS.map(n => fetch(BASE + 'piano/' + n + '.mp3')
    .then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })
    .then(a => new Promise((ok, no) => ac.decodeAudioData(a, ok, no)))
    .then(b => { PB[pm(n)] = b; }).catch(() => {})));
  return pload;
}
function piano(m, when = 0, vel = .8) {
  try {
    const a = ctx(), t = a.currentTime + when; loadPiano();
    let k = null; for (const x in PB) if (k === null || Math.abs(x - m) < Math.abs(k - m)) k = +x;
    if (k !== null && Math.abs(k - m) <= 2) {
      const s = a.createBufferSource(), g = a.createGain();
      s.buffer = PB[k]; s.playbackRate.value = 2 ** ((m - k) / 12);
      g.gain.setValueAtTime(vel, t); g.gain.setTargetAtTime(0, t + 2.4, .35);
      s.connect(g).connect(bus); s.start(t); s.stop(t + 4.5); return;
    }
    rich(freq(m), when, 2.2, vel * .6, true);
  } catch (e) {}
}
/* additive tone: piano-ish decay when pluck, steady otherwise; harmonics make beats audible */
function rich(f, when = 0, dur = 2, vol = .4, pluck = false) {
  try {
    const a = ctx(), t = a.currentTime + when, g = a.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015);
    if (pluck) g.gain.exponentialRampToValueAtTime(.001, t + dur);
    else { g.gain.setValueAtTime(vol, t + dur - .15); g.gain.linearRampToValueAtTime(0, t + dur); }
    g.connect(bus);
    [1, .5, .33, .25, .2, .16].forEach((amp, i) => {
      const o = a.createOscillator(), gg = a.createGain();
      o.frequency.value = f * (i + 1); gg.gain.value = amp * .35;
      o.connect(gg).connect(g); o.start(t); o.stop(t + dur + .05);
    });
  } catch (e) {}
}

/* ---------- drawing ---------- */
function keyboard(from, to, labels) {
  const W = 26, H = 118, BW = 16, BH = 72; let x = 0; const wh = [], bl = [];
  for (let m = from; m <= to; m++) {
    if (BLACK.includes(m % 12)) bl.push({ m, x: x - BW / 2 }); else { wh.push({ m, x }); x += W; }
  }
  return `<svg viewBox="0 0 ${x + 1} ${H + 2}" class="kb" role="group" aria-label="钢琴键盘">` +
    wh.map(k => `<rect class="wk" data-m="${k.m}" x="${k.x + .5}" y="1" width="${W - 1}" height="${H}" rx="3"><title>${both(k.m)}</title></rect>` +
      ((labels || k.m % 12 === 0) ? `<text class="kl" x="${k.x + W / 2}" y="${H - 9}" text-anchor="middle">${labels ? L[LPC.indexOf(k.m % 12)] + (k.m % 12 === 0 ? k.m / 12 - 1 : '') : 'C' + (k.m / 12 - 1)}</text>` : '')).join('') +
    bl.map(k => `<rect class="bk" data-m="${k.m}" x="${k.x}" y="1" width="${BW}" height="${BH}" rx="2"><title>${both(k.m)}</title></rect>`).join('') + '</svg>';
}
function mark(root, ms, cls) {
  root.querySelectorAll('.kb rect').forEach(r => { r.classList.remove('on', 'r'); });
  ms.forEach((m, i) => { const r = root.querySelector(`.kb rect[data-m="${m}"]`); if (r) r.classList.add(cls && cls[i] ? cls[i] : 'on'); });
}
/* staff: notes = [{n, x, c (color), acc (show accidental)}]; clef treble|bass */
function staff(notes, o = {}) {
  const s = 10, y0 = 34, clef = o.clef || 'treble', top = clef === 'treble' ? 38 : 26, bot = top - 8;
  const W = o.w || 420, Y = i => y0 + (top - i) * s / 2;
  let h = `<svg viewBox="0 0 ${W} ${o.h || 124}" class="st" style="max-width:${Math.round(W * 1.35)}px" aria-hidden="${o.label ? 'false' : 'true'}"${o.label ? ` role="img" aria-label="${esc(o.label)}"` : ''}>`;
  for (let k = 0; k < 5; k++) h += `<line x1="4" x2="${W - 4}" y1="${y0 + k * s}" y2="${y0 + k * s}" class="sl"></line>`;
  h += clef === 'treble'
    ? `<text x="8" y="${y0 + 3 * s}" font-size="${4 * s}" class="cl">𝄞</text>`
    : `<text x="8" y="${y0 + s}" font-size="${4 * s}" class="cl">𝄢</text>`;
  if (o.rows) o.rows.forEach(i => { h += `<rect class="hit" data-i="${i}" x="50" y="${Y(i) - s / 4}" width="${W - 56}" height="${s / 2}"></rect>`; });
  notes.forEach(q => {
    const i = q.n.l + 7 * q.n.o, x = q.x, y = Y(i), c = q.c || '#1b1411';
    for (let k = bot - 2; k >= i; k -= 2) h += `<line x1="${x - 11}" x2="${x + 11}" y1="${Y(k)}" y2="${Y(k)}" class="sl"></line>`;
    for (let k = top + 2; k <= i; k += 2) h += `<line x1="${x - 11}" x2="${x + 11}" y1="${Y(k)}" y2="${Y(k)}" class="sl"></line>`;
    if (q.n.a && q.acc !== false) h += `<text x="${x - 17}" y="${y}" font-size="${3 * s}" text-anchor="middle" dominant-baseline="central" class="ac" fill="${c}">${ACC[q.n.a]}</text>`;
    h += `<ellipse cx="${x}" cy="${y}" rx="6.6" ry="4.7" transform="rotate(-20 ${x} ${y})" fill="${c}"></ellipse>`;
    if (q.t) h += `<text x="${x}" y="${o.h ? o.h - 8 : 116}" text-anchor="middle" class="nt">${esc(q.t)}</text>`;
  });
  return h + '</svg>';
}
const posName = i => {
  const r = i - 30;
  if (r >= 0 && r <= 8) return r % 2 ? `第 ${(r + 1) / 2} 间` : `第 ${r / 2 + 1} 线`;
  const cn = ['', '一', '二', '三', '四'];
  if (r < 0) return r % 2 ? (r === -1 ? '第 1 线下方' : `下加${cn[(-r - 1) / 2]}线下方`) : `下加${cn[-r / 2]}线`;
  return r % 2 ? (r === 9 ? '第 5 线上方' : `上加${cn[(r - 9) / 2]}线上方`) : `上加${cn[(r - 8) / 2]}线`;
};
const btn = (label, attrs = '', pressed) => `<button type="button" ${attrs}${pressed === undefined ? '' : ` aria-pressed="${pressed}"`}>${label}</button>`;

/* ---------- interval data ---------- */
const IV = [
  { st: 0, d: 0, n: '纯一度', p: 1, q: 1, c: 0 }, { st: 1, d: 1, n: '小二度', p: 16, q: 15, c: 2 },
  { st: 2, d: 1, n: '大二度', p: 9, q: 8, c: 2 }, { st: 3, d: 2, n: '小三度', p: 6, q: 5, c: 1 },
  { st: 4, d: 2, n: '大三度', p: 5, q: 4, c: 1 }, { st: 5, d: 3, n: '纯四度', p: 4, q: 3, c: 0 },
  { st: 6, d: 3, n: '增四度', p: 45, q: 32, c: 2 }, { st: 7, d: 4, n: '纯五度', p: 3, q: 2, c: 0 },
  { st: 8, d: 5, n: '小六度', p: 8, q: 5, c: 1 }, { st: 9, d: 5, n: '大六度', p: 5, q: 3, c: 1 },
  { st: 10, d: 6, n: '小七度', p: 16, q: 9, c: 2 }, { st: 11, d: 6, n: '大七度', p: 15, q: 8, c: 2 },
  { st: 12, d: 7, n: '纯八度', p: 2, q: 1, c: 0 }];
const CLS = ['完全协和', '不完全协和', '不协和'];
const cents = r => 1200 * Math.log2(r);
const ROOTS = [[0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0], [3, 1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]];

/* ---------- widgets ---------- */
const W = {};

/* pitch: keyboard + frequency + waveform */
W.pitch = el => {
  let cur = 69;
  el.innerHTML = `<div class="rd" aria-live="polite"></div><svg class="wave" viewBox="0 0 600 90" aria-hidden="true"></svg>
  <div class="wb">${[45, 57, 69, 81].map(m => btn(`${nameOf(spell(m, 1))} · ${Math.round(freq(m))} Hz`, `data-m="${m}"`)).join('')}</div>${keyboard(48, 84)}`;
  const draw = () => {
    const f = freq(cur), cyc = f * .01; let d = '';
    for (let i = 0; i <= 600; i++) { const y = 45 - 36 * Math.sin(2 * Math.PI * cyc * i / 600); d += (i ? 'L' : 'M') + i + ' ' + y.toFixed(1); }
    el.querySelector('.wave').innerHTML = `<line x1="0" x2="600" y1="45" y2="45" class="ax"></line><path d="${d}" class="wv"></path>`;
    el.querySelector('.rd').innerHTML = `<b>${both(cur)}</b> 每秒振动 <b>${f.toFixed(1)}</b> 次（${f.toFixed(1)} Hz）。下图是 0.01 秒里的波形：${cyc.toFixed(1)} 个来回。`;
    mark(el, [cur]);
  };
  el.addEventListener('click', e => { const t = e.target.closest('[data-m]'); if (!t) return; cur = +t.dataset.m; piano(cur); draw(); });
  draw();
};

/* keys: name every key; two clicks show the distance */
W.keys = el => {
  let last = [];
  el.innerHTML = `<div class="rd" aria-live="polite">点任意一个键。再点第二个键，会显示两个键之间隔了几个半音。</div>${keyboard(60, 83, true)}`;
  el.addEventListener('click', e => {
    const t = e.target.closest('[data-m]'); if (!t) return; const m = +t.dataset.m; piano(m);
    last = [...last, m].slice(-2); mark(el, last, ['on', 'r']);
    let s = `<b>${both(m)}</b>${BLACK.includes(m % 12) ? '：黑键，有两个名字，可以看成左边白键升高半音，也可以看成右边白键降低半音。' : '：白键。'}`;
    if (last.length === 2 && last[0] !== last[1]) {
      const d = Math.abs(last[1] - last[0]);
      s += ` 和上一个键 ${both(last[0])} 相差 <b>${d}</b> 个半音${d === 1 ? '，也就是一个<b>半音</b>' : d === 2 ? '，也就是一个<b>全音</b>' : d === 12 ? '，正好一个<b>八度</b>' : ''}。`;
    }
    el.querySelector('.rd').innerHTML = s;
  });
};

/* staff: click a line or space, see the key */
W.staff = el => {
  const rows = []; for (let i = 26; i <= 42; i++) rows.push(i);
  let cur = 30, acc = 0;
  el.innerHTML = `<div class="wb">${btn('不加记号', 'data-a="0"', true)}${btn('加 ♯ 升半音', 'data-a="1"', false)}${btn('加 ♭ 降半音', 'data-a="-1"', false)}</div>
  <div class="stw"></div><div class="rd" aria-live="polite"></div>${keyboard(55, 84)}`;
  const draw = () => {
    const n = { l: cur % 7, o: Math.floor(cur / 7), a: acc }, m = midiOf(n);
    el.querySelector('.stw').innerHTML = staff([{ n, x: 230, c: '#d9381e' }], { rows, label: '点五线谱上的线或间' });
    el.querySelector('.rd').innerHTML = `<b>${nameOf(n)}</b>，写在${posName(cur)}${acc ? (acc > 0 ? '，前面的 ♯ 让它升高半音' : '，前面的 ♭ 让它降低半音') : ''}。键盘上是标红的那个键${n.a ? '（' + both(m) + '）' : ''}。`;
    mark(el, [m], ['r']);
    el.querySelectorAll('[data-a]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.a === acc));
    return m;
  };
  el.addEventListener('click', e => {
    const h = e.target.closest('.hit'), a = e.target.closest('[data-a]'), k = e.target.closest('rect[data-m]');
    if (h) { cur = +h.dataset.i; piano(draw()); }
    else if (a) { acc = +a.dataset.a; piano(draw()); }
    else if (k) { const n = spell(+k.dataset.m, acc < 0 ? -1 : 1); if (n.l + 7 * n.o < 26 || n.l + 7 * n.o > 42) return; cur = n.l + 7 * n.o; acc = n.a; piano(draw()); }
  });
  draw();
};

/* interval explorer */
W.interval = el => {
  let r = 0, v = 7;
  el.innerHTML = `<div class="lbl">起始音</div><div class="wb" data-g="r">${ROOTS.map((x, i) => btn(nameOf({ l: x[0], a: x[1], o: 4 }, false), `data-r="${i}"`, i === r)).join('')}</div>
  <div class="lbl">音程</div><div class="wb" data-g="v">${IV.map((x, i) => btn(x.n, `data-v="${i}"`, i === v)).join('')}</div>
  <div class="stw"></div><div class="rd" aria-live="polite"></div>
  <div class="wb">${btn('▶ 先后弹', 'data-p="mel"')}${btn('▶ 一起弹', 'data-p="har"')}</div>${keyboard(60, 84)}`;
  const notes = () => { const a = { l: ROOTS[r][0], a: ROOTS[r][1], o: 4 }, x = IV[v]; return [a, up(a, x.d, x.st)]; };
  const draw = () => {
    const [a, b] = notes(), x = IV[v], ma = midiOf(a), mb = midiOf(b), close = x.d === 1;
    el.querySelector('.stw').innerHTML = staff([{ n: a, x: 110 }, { n: b, x: 180 }, { n: a, x: 300 }, { n: b, x: close ? 313 : 300 }], { w: 400 });
    el.querySelector('.rd').innerHTML = `<b>${nameOf(a, false)} → ${nameOf(b, false)}：${x.n}</b>。在谱上数音名是 <b>${x.d + 1}</b> 个（${x.d + 1} 度），在键盘上数是 <b>${x.st}</b> 个半音。` +
      (x.st ? `理想的频率比约 <b>${x.p}:${x.q}</b>，属于<span class="chip c${x.c}">${CLS[x.c]}</span>音程。` : '两个音完全一样。');
    el.querySelectorAll('[data-r]').forEach(b2 => b2.setAttribute('aria-pressed', +b2.dataset.r === r));
    el.querySelectorAll('[data-v]').forEach(b2 => b2.setAttribute('aria-pressed', +b2.dataset.v === v));
    mark(el, [ma, mb], ['r', 'on']);
    return [ma, mb];
  };
  el.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.r) r = +t.dataset.r; if (t.dataset.v) v = +t.dataset.v;
    const [ma, mb] = draw();
    if (t.dataset.p === 'har') { piano(ma); piano(mb); } else { piano(ma); piano(mb, .55); }
  });
  draw();
};

/* harmonics: where the overtones of two notes meet or rub */
W.harmonics = el => {
  const pick = [12, 7, 5, 4, 3, 9, 8, 2, 1, 6, 11]; let v = 7;
  el.innerHTML = `<div class="wb">${pick.map(i => btn(IV[i].n, `data-v="${i}"`, i === v)).join('')}</div>
  <svg class="hm" viewBox="0 0 640 150" aria-hidden="true"></svg><div class="rd" aria-live="polite"></div>
  <div class="wb">${btn('▶ 听这个音程', 'data-p="1"')}</div>`;
  const draw = () => {
    const x = IV[v], ratio = x.p / x.q, N = 10, X = f => 20 + 600 * Math.log2(f) / Math.log2(N + .5);
    const lo = [], hi = []; for (let n = 1; n <= N; n++) lo.push(n); for (let n = 1; n * ratio <= N + .4; n++) hi.push(n * ratio);
    let h = `<text x="20" y="18" class="hl">低音的泛音</text><text x="20" y="142" class="hl">高音的泛音</text>`, meet = 0, rub = 0;
    lo.forEach(f => { h += `<line x1="${X(f)}" x2="${X(f)}" y1="26" y2="58" class="h1"></line>`; });
    hi.forEach(f => { h += `<line x1="${X(f)}" x2="${X(f)}" y1="92" y2="124" class="h2"></line>`; });
    lo.forEach(a => hi.forEach(b => {
      const c = Math.abs(cents(b / a));
      if (c < 12) { meet++; h += `<line x1="${X(a)}" x2="${X(b)}" y1="60" y2="90" class="mt"></line>`; }
      else if (c < 160) { rub++; h += `<path d="M${X(a)} 60 L${(X(a) + X(b)) / 2 - 4} 70 L${(X(a) + X(b)) / 2 + 4} 80 L${X(b)} 90" class="rb"></path>`; }
    }));
    el.querySelector('.hm').innerHTML = h;
    el.querySelector('.rd').innerHTML = `<b>${x.n}（${x.p}:${x.q}）</b>：绿线是重合的泛音 <b>${meet}</b> 处，红色折线是离得很近、会互相「打架」产生粗糙感的泛音 <b>${rub}</b> 处。<span class="chip c${x.c}">${CLS[x.c]}</span>`;
    el.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === v));
  };
  el.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.v) v = +t.dataset.v; draw();
    const x = IV[v], f = 220; rich(f, 0, 2.2, .3); rich(f * x.p / x.q, 0, 2.2, .3);
  });
  draw();
};

/* beats: two close pure tones */
W.beats = el => {
  let d = 3, on = null;
  el.innerHTML = `<div class="wb">${btn('▶ 播放', 'data-p="1"', false)}</div>
  <label class="sl2">两个音相差 <b class="dv"></b> Hz<input type="range" min="0" max="40" step="1" value="${d}" aria-label="两个音的频率差"></label>
  <svg class="wave" viewBox="0 0 600 90" aria-hidden="true"></svg><div class="rd" aria-live="polite"></div>`;
  const draw = () => {
    let p = ''; for (let i = 0; i <= 600; i++) { const t = i / 600 * 1, env = Math.abs(Math.cos(Math.PI * d * t)); p += (i ? 'L' : 'M') + i + ' ' + (45 - 38 * env).toFixed(1); }
    let q = ''; for (let i = 600; i >= 0; i--) { const t = i / 600, env = Math.abs(Math.cos(Math.PI * d * t)); q += 'L' + i + ' ' + (45 + 38 * env).toFixed(1); }
    el.querySelector('.wave').innerHTML = `<path d="${p}${q}Z" class="env"></path><line x1="0" x2="600" y1="45" y2="45" class="ax"></line>`;
    el.querySelector('.dv').textContent = d;
    el.querySelector('.rd').innerHTML = `440 Hz 和 ${440 + d} Hz 一起响。上图是 1 秒内音量的起伏：${d === 0 ? '两个音完全一样，没有起伏，听起来是一个干净的音。' : `每秒忽大忽小 <b>${d}</b> 次，这就是「拍」。` + (d <= 6 ? '慢的拍听起来像颤音，还算平稳。' : d <= 15 ? '拍变快了，开始发毛、发颤。' : '拍快到数不清，听起来粗糙、刺耳：这就是不协和感的主要来源。')}`;
    if (on) on.b.frequency.setTargetAtTime(440 + d, ctx().currentTime, .03);
  };
  el.addEventListener('input', e => { if (e.target.type === 'range') { d = +e.target.value; draw(); } });
  el.addEventListener('click', e => {
    const t = e.target.closest('[data-p]'); if (!t) return; const a = ctx();
    if (on) { on.g.gain.setTargetAtTime(0, a.currentTime, .05); const o = on; setTimeout(() => { o.a.stop(); o.b.stop(); }, 300); on = null; t.setAttribute('aria-pressed', 'false'); t.textContent = '▶ 播放'; return; }
    const g = a.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(.25, a.currentTime, .05); g.connect(bus);
    const o1 = a.createOscillator(), o2 = a.createOscillator(); o1.frequency.value = 440; o2.frequency.value = 440 + d;
    o1.connect(g); o2.connect(g); o1.start(); o2.start(); on = { a: o1, b: o2, g };
    t.setAttribute('aria-pressed', 'true'); t.textContent = '■ 停止';
  });
  draw();
};

/* stacking pure fifths never lands back on C */
W.fifths = el => {
  const names = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'C♯', 'G♯', 'D♯', 'A♯', 'E♯', 'B♯'];
  el.innerHTML = `<div class="rows">${names.map((n, k) => {
    const c = k * 1.955;
    return `<div class="row"><span class="nm">${k ? k + ' 个五度：' : '起点：'}<b>${n}</b></span><span class="bar"><i style="width:${(c / 23.46 * 100).toFixed(1)}%"></i></span><span class="v">${k ? '+' + c.toFixed(1) + ' 音分' : '0'}</span></div>`;
  }).join('')}</div><div class="rd">每叠一个纯五度（3:2），就比平均律的五度高出约 2 音分。叠满 12 个到达 B♯，本该和 C 是同一个音，却高出约 <b>23.5 音分</b>（约四分之一个半音）。这个差叫<b>毕达哥拉斯音差</b>。十二平均律的做法是把它平均摊到 12 个五度上，每个五度只少 2 音分，耳朵几乎听不出。</div>`;
};

/* just vs equal temperament */
W.temper = el => {
  const rows = [IV[7], IV[5], IV[4], IV[3], IV[9], IV[8], IV[2], IV[11]];
  el.innerHTML = `<div class="tw"><table><thead><tr><th>音程</th><th>理想比例</th><th>理想（音分）</th><th>平均律（音分）</th><th>差</th></tr></thead><tbody>${rows.map(x => {
    const j = cents(x.p / x.q), d = x.st * 100 - j;
    return `<tr><td>${x.n}</td><td>${x.p}:${x.q}</td><td>${j.toFixed(1)}</td><td>${x.st * 100}</td><td><span class="dbar"><i class="${d > 0 ? 'p' : 'm'}" style="width:${Math.min(50, Math.abs(d) * 2.4)}%"></i></span>${d > 0 ? '+' : ''}${d.toFixed(1)}</td></tr>`;
  }).join('')}</tbody></table></div>
  <div class="wb">${btn('▶ 理想大三度 5:4', 'data-j="5/4"')}${btn('▶ 平均律大三度', 'data-e="4"')}${btn('▶ 理想纯五度 3:2', 'data-j="3/2"')}${btn('▶ 平均律纯五度', 'data-e="7"')}</div>
  <div class="rd">平均律的纯五度只差 2 音分，几乎听不出；大三度高了约 14 音分，仔细听会发现它比理想的大三度多一点点「颤动」。这是十二平均律为了能在所有调上演奏而付出的代价。</div>`;
  el.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return; const f = 220;
    const r = t.dataset.j ? (([p, q]) => p / q)(t.dataset.j.split('/').map(Number)) : 2 ** (+t.dataset.e / 12);
    rich(f, 0, 2.6, .28); rich(f * r, 0, 2.6, .28);
  });
};

/* scales: major and minor on any tonic */
W.scale = el => {
  let r = 0, mode = 'maj';
  const M = { maj: ['大调', [2, 2, 1, 2, 2, 2, 1]], nat: ['自然小调', [2, 1, 2, 2, 1, 2, 2]], har: ['和声小调', [2, 1, 2, 2, 1, 3, 1]], mel: ['旋律小调（上行）', [2, 1, 2, 2, 2, 2, 1]] };
  el.innerHTML = `<div class="lbl">主音</div><div class="wb">${ROOTS.map((x, i) => btn(nameOf({ l: x[0], a: x[1], o: 4 }, false), `data-r="${i}"`, i === r)).join('')}</div>
  <div class="lbl">音阶</div><div class="wb">${Object.keys(M).map(k => btn(M[k][0], `data-k="${k}"`, k === mode)).join('')}</div>
  <div class="stw"></div><div class="steps"></div><div class="rd" aria-live="polite"></div>
  <div class="wb">${btn('▶ 弹音阶', 'data-p="s"')}${btn('▶ 弹主和弦', 'data-p="c"')}${btn('▶ 大调、小调对比', 'data-p="x"')}</div>${keyboard(60, 84)}`;
  const build = k => { const a = { l: ROOTS[r][0], a: ROOTS[r][1], o: 4 }; let st = 0; return [a, ...M[k][1].map((s, i) => { st += s; return up(a, i + 1, st); })]; };
  const draw = () => {
    const sc = build(mode), ms = sc.map(midiOf);
    el.querySelector('.stw').innerHTML = staff(sc.map((n, i) => ({ n, x: 70 + i * 44, c: i === 0 || i === 7 ? '#d9381e' : (i === 2 ? '#0b6e4f' : undefined), t: nameOf(n, false) })), { w: 430, h: 140 });
    el.querySelector('.steps').innerHTML = M[mode][1].map(s => `<span class="${s === 1 ? 'h' : s === 3 ? 'a' : ''}">${s === 2 ? '全' : s === 1 ? '半' : '全+半'}</span>`).join('');
    const third = ms[2] - ms[0];
    el.querySelector('.rd').innerHTML = `<b>${nameOf(sc[0], false)} ${M[mode][0]}</b>：${sc.map(n => nameOf(n, false)).join(' ')}。主音到第 3 个音（绿色）是 <b>${third === 4 ? '大三度（4 个半音）' : '小三度（3 个半音）'}</b>，这就是${third === 4 ? '大调明亮' : '小调暗淡'}的关键。`;
    el.querySelectorAll('[data-r]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.r === r));
    el.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === mode));
    mark(el, ms, ms.map((m, i) => i === 0 || i === 7 ? 'r' : 'on'));
    return ms;
  };
  el.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.dataset.r) r = +t.dataset.r; if (t.dataset.k) mode = t.dataset.k;
    const ms = draw(), p = t.dataset.p;
    if (p === 's' || t.dataset.r || t.dataset.k) ms.forEach((m, i) => piano(m, i * .32, .7));
    if (p === 'c') [0, 2, 4].forEach(i => piano(ms[i], 0, .7));
    if (p === 'x') {
      const a = build('maj').map(midiOf), b = build('nat').map(midiOf);
      [0, 2, 4].forEach(i => piano(a[i], 0, .7)); [0, 2, 4].forEach(i => piano(b[i], 1.6, .7));
    }
  });
  draw();
};

/* static staff figures: data-n="C4 E4 G4" data-clef */
W.fig = el => {
  const ns = el.dataset.n.split(' ').map(s => { const m = s.match(/^([A-G])(#|b)?(\d)$/); return { l: L.indexOf(m[1]), a: m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0, o: +m[3] }; });
  const labels = (el.dataset.t || '').split('|');
  el.innerHTML = staff(ns.map((n, i) => ({ n, x: 90 + i * 60, t: labels[i] || nameOf(n) })), { clef: el.dataset.clef, w: Math.max(240, 120 + ns.length * 60), h: 140 }) +
    `<div class="wb">${btn('▶ 听', 'data-p="1"')}</div>`;
  el.addEventListener('click', e => { if (e.target.closest('[data-p]')) ns.forEach((n, i) => piano(midiOf(n) - (el.dataset.oct ? 12 : 0), i * .45)); });
};

document.querySelectorAll('.w[data-w]').forEach(el => { const f = W[el.dataset.w]; if (f) f(el); });
document.addEventListener('pointerdown', () => { try { loadPiano(); } catch (e) {} }, { once: true });
})();
