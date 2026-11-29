/* Superprost */
const spCfg = () => {
  const v = ev("m:sp") || {};
  return {
    base: Math.max(0, Math.min(5, Number.isFinite(+v.base) ? +v.base : 1)),
    d: v.d && typeof v.d === "object" ? v.d : {},
  };
};
const spUsed = (pid) => Object.keys(E).filter((k) => k[0] === "s" && ev(k) && E[k].v.p === pid).length;
const spAllowed = (pid) => {
  const c = spCfg();
  return Math.max(0, c.base + Math.max(-5, Math.min(5, +c.d[pid] || 0)));
};
const spLeft = (pid) => (pid ? Math.max(0, spAllowed(pid) - spUsed(pid)) : 0);
const spSeen = new Set(Object.keys(E).filter((k) => k[0] === "s"));
const SPR = [
  "Gläser hoch, Niveau runter!",
  "Hopfen und Malz – Gott erhalt's!",
  "Auf die Leber – sie hat's verdient!",
  "Wer Bier trinkt, unterstützt die Landwirtschaft.",
  "Augenkontakt beim Anstoßen! Ihr kennt die Regel.",
  "Einer geht noch. Einer geht immer.",
  "Kölsch, Alt, egal – Hauptsache zusammen!",
  "Durst ist schlimmer als Heimweh!",
  "Ein Hoch auf uns – und auf den Kühlschrank!",
  "Bier formte diesen wunderschönen Körper.",
  "Hydration ist wichtig. Also: Prost!",
  "Prost, ihr Schaumschläger!",
  "Das Leben ist zu kurz für schlechtes Bier.",
  "Ab jetzt zählt jede Bewertung doppelt. (Nein.)",
  "Alle aufstehen, anstoßen, hinsetzen!",
  "Wer zuletzt anstößt, holt die nächste Runde!",
  "Zum Wohl – die Pfalz! Äh … Prost!",
  "Heute ist Feiertag. Steht nirgends, ist aber so.",
  "Ein Kronkorken für die Ewigkeit!",
  "Sorry Wasser, heute nicht.",
];
const SPV = [
  { bg: "v-amber", p: "bubbles", t: "SUPERPROST!" },
  { bg: "v-disco", p: "confetti", t: "PROST-ALARM!" },
  { bg: "v-night", p: "caps", t: "SUPERPROST!" },
  { bg: "v-red", p: "glasses", t: "ANSTOSSEN!" },
  { bg: "v-foam", p: "bubbles", t: "SCHAUM-PARTY!" },
  { bg: "v-amber", p: "caps", t: "KRONKORKEN-REGEN!" },
  { bg: "v-night", p: "glasses", t: "ZUM WOHL!" },
  { bg: "v-disco", p: "caps", t: "SUPERPROST!" },
];
const ANI = ["a-zoom", "a-drop", "a-shake", "a-swing"];
const MUG = (c) =>
  `<svg viewBox="0 0 100 120" aria-hidden="true"><path d="M70 40h12a12 12 0 0 1 12 12v22a12 12 0 0 1-12 12H70" fill="none" stroke="#2a170a" stroke-width="9"/><rect x="8" y="30" width="66" height="84" rx="10" fill="${c}" stroke="#2a170a" stroke-width="5"/><path d="M20 44v56M34 44v56M48 44v56M62 44v56" stroke="rgba(255,255,255,.35)" stroke-width="4"/><path d="M4 34c0-14 10-22 22-18 6-10 22-10 28 0 12-4 24 4 22 18z" fill="#fff6e0" stroke="#2a170a" stroke-width="5" stroke-linejoin="round"/></svg>`;
const SPARK =
  '<svg class="spark" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 0l8 36 36-14-26 28 26 28-36-14-8 36-8-36-36 14 26-28L6 22l36 14z" fill="#fff6e0"/></svg>';
const spQ = [];
let spOn = 0;
function spIn(k) {
  if (spSeen.has(k)) return;
  spSeen.add(k);
  const v = ev(k);
  if (!v || Date.now() - (+v.at || 0) > 90000) return;
  spQ.push({ k, ...v });
  if (!spOn) spNext();
}
function spNext() {
  const x = spQ.shift();
  if (!x) {
    spOn = 0;
    return;
  }
  spOn = 1;
  superprost(x);
}
function sendSP() {
  if (!me) {
    toast("Erst oben bei „Bewerten“ deinen Namen wählen.");
    return;
  }
  if (!spLeft(me)) {
    toast("Superprost aufgebraucht");
    return;
  }
  const k = "s:" + rnd(8);
  spSeen.add(k);
  const v = { p: me, at: Date.now(), seed: Math.floor(Math.random() * 1e9) };
  send(k, v);
  spQ.unshift({ k, ...v });
  if (!spOn) spNext();
}
function superprost(x) {
  const rnd2 = (() => {
    let a = (+x.seed || 1) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })();
  const V = SPV[Math.floor(rnd2() * SPV.length)],
    q = SPR[Math.floor(rnd2() * SPR.length)],
    an = ANI[Math.floor(rnd2() * ANI.length)],
    pl = players(true).find((p) => p.id === x.p),
    nm = pl ? pl.name : "Jemand",
    c1 = col(pl && pl.c),
    c2 = ["#f5a300", "#ffcf4a", "#d98200"][Math.floor(rnd2() * 3)];
  const el = $("#sp");
  el.className = V.bg;
  el.hidden = false;
  el.innerHTML = `<canvas></canvas><div class="spin"><div class="mugs"><div class="mug l">${MUG(c2)}</div><div class="mug r">${MUG(c1)}</div>${SPARK}</div><h2 class="spt ${an}">${V.t}</h2><p class="spfrom">${esc(nm)} prostet allen zu!</p><p class="spq">${esc(q)}</p><p class="sphint">Antippen zum Schließen</p></div>`;
  try {
    navigator.vibrate && navigator.vibrate([30, 60, 30, 60, 120]);
  } catch (e) {}
  setTimeout(() => {
    tone(
      [
        [2637, 0, 0.5, 0.07],
        [3520, 0.015, 0.6, 0.05],
        [1975, 0.03, 0.7, 0.05],
      ],
      "sine",
    );
    if (rnd2() < 0.5)
      setTimeout(
        () =>
          tone([
            [392, 0, 0.15],
            [523, 0.13, 0.15],
            [659, 0.26, 0.15],
            [784, 0.39, 0.6, 0.12],
          ]),
        300,
      );
  }, 780);
  const id = ++spRun;
  if (!RM) spFx(el.querySelector("canvas"), V.p, rnd2);
  setTimeout(() => {
    if (id === spRun) spClose();
  }, 9000);
}
let spRun = 0;
function spClose() {
  spRun++;
  $("#sp").hidden = true;
  $("#sp").innerHTML = "";
  setTimeout(spNext, 250);
}
function spFx(c, mode, r) {
  const x = c.getContext("2d"),
    d = Math.min(2, devicePixelRatio || 1),
    Wd = (c.width = innerWidth * d),
    H = (c.height = innerHeight * d),
    cap = new Path2D(CAP),
    run = spRun,
    P = [];
  const add = (o) =>
    P.push({
      x: Wd / 2,
      y: H / 2,
      vx: 0,
      vy: 0,
      g: 0,
      r: r() * 6.3,
      vr: (r() - 0.5) * 0.3,
      s: (10 + r() * 16) * d,
      a: 1,
      ...o,
    });
  const n = mode === "glasses" ? 40 : 90;
  for (let i = 0; i < n; i++) {
    if (mode === "bubbles")
      add({ x: r() * Wd, y: H + r() * H * 0.6, vx: 0, vy: -(1.5 + r() * 3) * d, s: (6 + r() * 22) * d, sw: r() * 6 });
    else if (mode === "caps")
      add({ x: r() * Wd, y: -r() * H * 0.8, vy: (2 + r() * 4) * d, g: 0.04 * d, s: (18 + r() * 18) * d });
    else if (mode === "glasses")
      add({
        x: Wd * (0.3 + r() * 0.4),
        y: H + 20 * d,
        vx: (r() - 0.5) * 9 * d,
        vy: -(10 + r() * 9) * d,
        g: 0.22 * d,
        s: (22 + r() * 18) * d,
        dl: r() * 60,
      });
    else
      add({
        x: r() * Wd,
        y: -r() * H * 0.7,
        vx: (r() - 0.5) * 3 * d,
        vy: (2 + r() * 4) * d,
        g: 0.03 * d,
        c: ["#f5a300", "#ffcf4a", "#d7301f", "#fff6e0", "#2f6fd6"][(r() * 5) | 0],
      });
  }
  let t0 = performance.now(),
    burst = false;
  (function f(t) {
    const k = t - t0;
    x.clearRect(0, 0, Wd, H);
    if (!burst && k > 780) {
      burst = true;
      const cy = H * 0.3;
      for (let i = 0; i < 46; i++) {
        const a = r() * 6.3,
          v = (3 + r() * 9) * d;
        P.push({
          x: Wd / 2,
          y: cy,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          g: 0.15 * d,
          r: 0,
          vr: 0,
          s: (4 + r() * 10) * d,
          a: 1,
          foam: 1,
        });
      }
    }
    for (const p of P) {
      if (p.dl && k < p.dl * 16) continue;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.g;
      p.r += p.vr;
      if (p.foam) p.a = Math.max(0, p.a - 0.012);
      x.save();
      x.globalAlpha = p.a;
      x.translate(p.x + (p.sw ? Math.sin(k / 300 + p.sw) * 8 * d : 0), p.y);
      x.rotate(p.r);
      if (p.foam || (mode === "bubbles" && !p.c)) {
        x.beginPath();
        x.arc(0, 0, p.s / 2, 0, 7);
        if (p.foam) {
          x.fillStyle = "#fff6e0";
          x.fill();
        } else {
          x.strokeStyle = "rgba(255,246,224,.9)";
          x.lineWidth = 2 * d;
          x.stroke();
          x.fillStyle = "rgba(255,246,224,.18)";
          x.fill();
        }
      } else if (mode === "caps") {
        const sc = p.s / 100;
        x.scale(sc, sc);
        x.translate(-50, -50);
        x.fillStyle = "#c27a0c";
        x.fill(cap);
        x.lineWidth = 3;
        x.strokeStyle = "#8a4f00";
        x.stroke(cap);
        x.beginPath();
        x.ellipse(50, 45, 38, 28, 0, 0, 7);
        x.fillStyle = "#f6b73c";
        x.fill();
        x.strokeStyle = "#c8840f";
        x.stroke();
      } else if (mode === "glasses") {
        const s = p.s;
        x.fillStyle = "#ffc53d";
        x.strokeStyle = "#2a170a";
        x.lineWidth = 2 * d;
        x.beginPath();
        x.moveTo(-s * 0.4, -s * 0.5);
        x.lineTo(s * 0.4, -s * 0.5);
        x.lineTo(s * 0.3, s * 0.5);
        x.lineTo(-s * 0.3, s * 0.5);
        x.closePath();
        x.fill();
        x.stroke();
        x.fillStyle = "#fff6e0";
        x.fillRect(-s * 0.42, -s * 0.62, s * 0.84, s * 0.2);
      } else {
        x.fillStyle = p.c;
        x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      }
      x.restore();
    }
    if (k < 9000 && run === spRun && !$("#sp").hidden) requestAnimationFrame(f);
    else x.clearRect(0, 0, Wd, H);
  })(t0);
}
