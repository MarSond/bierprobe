/* Siegerehrung mit Ton und Konfetti */
let AC;
function ac() {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === "suspended") AC.resume();
    return AC;
  } catch (e) {
    return null;
  }
}
function drum(sec) {
  const c = ac();
  if (!c) return;
  const buf = c.createBuffer(1, (c.sampleRate * 0.06) | 0, c.sampleRate),
    d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  const t0 = c.currentTime,
    n = (sec / 0.055) | 0;
  for (let i = 0; i < n; i++) {
    const s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = buf;
    f.type = "bandpass";
    f.frequency.value = 700 + i * 3;
    g.gain.value = 0.12 + (0.5 * i) / n;
    s.connect(f);
    f.connect(g);
    g.connect(c.destination);
    s.start(t0 + i * 0.055);
  }
}
function tone(seq, type) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  seq.forEach(([fq, s, d, v]) => {
    const o = c.createOscillator(),
      g = c.createGain(),
      lp = c.createBiquadFilter();
    o.type = type || "sawtooth";
    o.frequency.value = fq;
    lp.type = "lowpass";
    lp.frequency.value = 2600;
    g.gain.setValueAtTime(0, t + s);
    g.gain.linearRampToValueAtTime(v || 0.1, t + s + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + s + d);
    o.connect(lp);
    lp.connect(g);
    g.connect(c.destination);
    o.start(t + s);
    o.stop(t + s + d + 0.05);
  });
}
const ding = () =>
  tone([
    [660, 0, 0.35, 0.08],
    [990, 0.08, 0.4, 0.06],
  ]);
const fanfare = () =>
  tone([
    [523, 0, 0.2],
    [659, 0.18, 0.2],
    [784, 0.36, 0.2],
    [1047, 0.56, 1.4, 0.12],
    [784, 0.56, 1.4, 0.08],
    [659, 0.56, 1.4, 0.08],
    [523, 0.56, 1.4, 0.06],
  ]);
function confetti(ms) {
  const c = $("#conf"),
    x = c.getContext("2d"),
    dpr = Math.min(2, devicePixelRatio || 1),
    Wd = (c.width = innerWidth * dpr),
    H = (c.height = innerHeight * dpr),
    cs = ["#f5a300", "#ffcf4a", "#d7301f", "#fff6e0", "#d08b4c"],
    run = finRun;
  const P = Array.from({ length: 170 }, () => ({
    x: Math.random() * Wd,
    y: -Math.random() * H * 0.7,
    vx: (Math.random() - 0.5) * 3 * dpr,
    vy: (2 + Math.random() * 4) * dpr,
    r: Math.random() * 6.3,
    vr: (Math.random() - 0.5) * 0.3,
    s: (6 + Math.random() * 8) * dpr,
    c: cs[(Math.random() * 5) | 0],
    b: Math.random() < 0.3,
  }));
  const t0 = performance.now();
  (function f(t) {
    const k = t - t0;
    x.clearRect(0, 0, Wd, H);
    for (const p of P) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy = Math.min(p.vy + 0.03 * dpr, 6 * dpr);
      p.r += p.vr;
      if (p.y > H + 20 && k < ms - 1800) {
        p.y = -20;
        p.x = Math.random() * Wd;
      }
      x.save();
      x.translate(p.x, p.y);
      x.rotate(p.r);
      x.fillStyle = p.c;
      if (p.b) {
        x.globalAlpha = 0.75;
        x.beginPath();
        x.arc(0, 0, p.s / 2, 0, 7);
        x.fill();
      } else x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      x.restore();
    }
    if (k < ms && run === finRun && !$("#fin").hidden) requestAnimationFrame(f);
    else x.clearRect(0, 0, Wd, H);
  })(t0);
}
const CROWN =
  '<svg class="crown" viewBox="0 0 120 80" aria-hidden="true"><path d="M10 70L4 18l30 24L60 6l26 36 30-24-6 52z" fill="#f5a300" stroke="#fff6e0" stroke-width="4" stroke-linejoin="round"/><circle cx="60" cy="50" r="7" fill="#d7301f"/><circle cx="30" cy="56" r="5" fill="#fff6e0"/><circle cx="90" cy="56" r="5" fill="#fff6e0"/></svg>';
function checkShow() {
  const sh = ev("m:show");
  if (!sh || typeof sh.id !== "string" || sh.id === showSeen) return;
  showSeen = sh.id;
  if (Date.now() - (+sh.at || 0) < 120000 && $("#fin").hidden) finale();
}
function startShow() {
  if (ev("m:show")) return;
  const id = rnd(6);
  showSeen = id;
  flushNow();
  send("m:show", { id, at: Date.now() });
  finale();
}
async function finale() {
  const { ranked } = stats();
  if (!ranked.length) return;
  const run = ++finRun,
    fi = $("#fi"),
    top = ranked.slice(0, 3),
    alive = () => run === finRun && !$("#fin").hidden;
  $("#fin").hidden = false;
  const T = (ms) => sleep(RM ? Math.min(ms, 500) : ms);
  fi.innerHTML = `<p class="kick">Ruhe bitte … das beste Bier des Abends ist …</p>${GL(0, "fillup")}`;
  drum(2.9);
  await T(3000);
  if (!alive()) return;
  for (const i of [2, 1]) {
    if (!top[i]) continue;
    const b = top[i];
    fi.innerHTML = `<div class="place"><p class="kick">Platz ${i + 1}</p><div class="fp">${pic(b)}</div><h2>${esc(bn(b))}</h2><div class="num s">${f1(b.avg)}</div></div>`;
    ding();
    await T(2200);
    if (!alive()) return;
  }
  fi.innerHTML = `<p class="kick">Noch einmal Trommelwirbel …</p>${GL(0, "fillup")}`;
  drum(2);
  await T(2100);
  if (!alive()) return;
  const w = top[0],
    bc = CATS.map((c, j) => [c[0], w.cat[j]])
      .filter((x) => x[1] != null)
      .sort((a, b) => b[1] - a[1])[0];
  fi.innerHTML = `<div class="place win">${CROWN}<div class="fp">${pic(w)}</div><p class="kick">Bier des Abends</p><h2>${esc(bn(w))}</h2><div class="num s" id="ws">0,0</div>${bc ? `<p class="kick" style="margin-top:8px">stark in ${esc(bc[0])}</p>` : ""}<div class="fb"><button class="btn amber" data-act="finClose">Prost!</button></div></div>`;
  fanfare();
  if (!RM) confetti(7000);
  const t0 = performance.now(),
    ws = $("#ws");
  (function u(t) {
    const k = Math.min(1, (t - t0) / 1400);
    ws.textContent = f1(w.avg * (1 - Math.pow(1 - k, 3)));
    if (k < 1 && alive()) requestAnimationFrame(u);
  })(t0);
}
