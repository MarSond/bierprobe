/* Abgeleiteter Zustand: Tester, Biere, Kategorien, Skala, Wertungen, Punkte */
const KRE = /^(p|b|r|s|i):[a-z0-9]{4,30}$|^m:(settings|show|sp|cats|round)$/;
const ev = (k) => (E[k] && E[k].v && typeof E[k].v === "object" ? E[k].v : null);
const byT = (a, b) => a.t - b.t || (a.id < b.id ? -1 : 1);
function players(all) {
  return Object.keys(E)
    .filter((k) => k[0] === "p" && ev(k) && typeof E[k].v.name === "string")
    .map((k) => {
      const v = E[k].v;
      return { id: k.slice(2), name: v.name.slice(0, 40), c: v.c, t: +v.t || E[k].t, hid: !!v.hid };
    })
    .sort(byT)
    .filter((p) => all || !p.hid);
}
/* Nummer = Position in der Anlege-Reihenfolge (inkl. ausgeblendeter) – überall gleich, keine Doppelten */
function beers(all) {
  return Object.keys(E)
    .filter((k) => k[0] === "b" && ev(k))
    .map((k) => {
      const v = E[k].v;
      return {
        id: k.slice(2),
        name: typeof v.name === "string" ? v.name.slice(0, 50) : "",
        t: Number.isFinite(+v.o) && v.o != null ? +v.o : +v.t || +v.nr || E[k].t,
        img: E["i:" + k.slice(2)] ? (ev("i:" + k.slice(2)) || {}).img : v.img,
        hid: !!v.hid,
      };
    })
    .sort(byT)
    .map((b, i) => ({ ...b, nr: i + 1 }))
    .filter((b) => all || !b.hid);
}
const RV = (pid) => ev("r:" + pid) || {};
function rating(bid, pid) {
  const v = RV(pid),
    s = v.m && v.m[bid] && typeof v.m[bid] === "object" ? v.m[bid] : null,
    n = v.n && typeof v.n[bid] === "string" ? v.n[bid] : "";
  return s || n ? { s, note: n } : null;
}
const sets = () => ev("m:settings") || {};
/* Kategorien: [Name, Erklärung, id] – frei anlegbar, Gewichte als Anteile (werden auf 100 % normiert) */
const catCfg = () => {
  const v = ev("m:cats");
  const l =
    v && Array.isArray(v.l) ? v.l.filter((c) => c && /^c[a-z0-9]{1,8}$/.test(c.id) && typeof c.n === "string") : null;
  return { l: l && l.length ? l : DEFC, w: v && v.w && typeof v.w === "object" ? v.w : {} };
};
const cats = (all) =>
  catCfg()
    .l.filter((c) => all || !c.x)
    .map((c) => [c.n.slice(0, 30), typeof c.h === "string" ? c.h.slice(0, 50) : "", c.id, !!c.x]);
let CATS = cats();
const toObj = (a) => {
  if (Array.isArray(a)) {
    const o = {};
    a.forEach((v, i) => (o["c" + i] = v));
    return o;
  }
  return a && typeof a === "object" ? a : {};
};
const wRaw = (id) => {
  const x = +catCfg().w[id];
  return Number.isFinite(x) && x >= 0 ? Math.min(100, Math.round(x / 10) * 10) : 50;
};
const W = () => {
  const r = CATS.map((c) => wRaw(c[2]));
  return r.some((x) => x > 0) ? r : CATS.map(() => 1);
};

const SM = () => (sets().scale === 10 ? 10 : 5);
/* Werte werden mit ihrer Skala gespeichert (_) und in die aktuelle Skala umgerechnet */
const nv = (o, cid) => {
  const v = +o[cid],
    sc = +o._ === 10 ? 10 : 5;
  return v >= 1 && v <= sc ? (v / sc) * SM() : 0;
};
const sArr = (r) => {
  const o = toObj(r && r.s);
  return CATS.map((c) => nv(o, c[2]));
};
const word = (v) => (v ? WORDS[Math.min(5, Math.max(1, Math.ceil((v * 5) / SM() - 1e-9)))] : WORDS[0]);
const fv = (v) => (v == null ? "–" : Number.isInteger(v) ? String(v) : f1(v));
function rScore(r) {
  if (!r) return null;
  const w = W(),
    s = sArr(r);
  let a = 0,
    b = 0;
  s.forEach((v, i) => {
    if (v) {
      a += v * w[i];
      b += w[i];
    }
  });
  return b ? a / b : null;
}
const full = (r) => !!r && sArr(r).every(Boolean);
const skipped = (bid, pid) => {
  const x = RV(pid).x;
  return !!(x && x[bid]);
};
const done = (bid, pid) => full(rating(bid, pid)) || skipped(bid, pid);
function stats() {
  const P = players(),
    B = beers();
  const rows = B.map((b) => {
    const per = P.map((p) => ({ p, r: rating(b.id, p.id) })).filter((x) => rScore(x.r) != null);
    const sc = per.map((x) => rScore(x.r)),
      avg = sc.length ? sc.reduce((a, c) => a + c, 0) / sc.length : null;
    const cat = CATS.map((_, i) => {
      const v = per.map((x) => sArr(x.r)[i]).filter(Boolean);
      return v.length ? v.reduce((a, c) => a + c, 0) / v.length : null;
    });
    const sd = sc.length > 1 ? Math.sqrt(sc.reduce((a, v) => a + (v - avg) ** 2, 0) / sc.length) : null;
    return { ...b, per, avg, cat, sd, cnt: sc.length };
  });
  return { P, B, rows, ranked: rows.filter((r) => r.avg != null).sort((a, b) => b.avg - a.avg || b.cnt - a.cnt) };
}
