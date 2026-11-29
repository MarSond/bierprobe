/* Ablauf: gemeinsamer Modus, Reihenfolge, Sperren */
/* Gemeinsam-Modus: alle auf demselben Bier, weiter erst wenn alle fertig */
const tog = () => sets().flow !== "free";
function rnd0() {
  const B = beers(),
    r = ev("m:round") || {},
    seen = new Set(Array.isArray(r.seen) ? r.seen.filter((x) => typeof x === "string") : []);
  const b = B.find((x) => x.id === r.b) || B.find((x) => !seen.has(x.id)) || B[B.length - 1];
  return { b, seen, ok: (id) => !!b && (id === b.id || seen.has(id)), at: +r.at || 0 };
}
let roundB = null,
  allKey = null,
  stripCur = null,
  catEd = false,
  wD = {};
function announce(b, fresh) {
  const B = beers();
  if (!b) return;
  if (fresh) {
    toast(`Weiter geht's: Bier #${b.nr}${b.name ? " – " + b.name : ""}!`, 4000);
    ding();
    try {
      navigator.vibrate && navigator.vibrate([40, 40, 40]);
    } catch (e) {}
  }
}
function onRound() {
  const st = rnd0();
  if (!st.b || st.b.id === roundB) return;
  roundB = st.b.id;
  if (!tog()) return;
  flushNow();
  cur = st.b.id;
  lsS(LK("cur"), cur);
  allKey = null;
  announce(st.b, Date.now() - st.at < 120000);
}
function nextRound() {
  const st = rnd0(),
    B = beers();
  if (!st.b) return;
  const nx = B.find((x) => !st.seen.has(x.id) && x.id !== st.b.id);
  flushNow();
  if (!nx) {
    tab = "rank";
    tabChosen = true;
    lsS(LK("tab"), "rank");
    toast("Alle Biere durch – Zeit für die Siegerehrung!");
    render(true);
    return;
  }
  roundB = nx.id;
  send("m:round", { b: nx.id, seen: [...st.seen, st.b.id].slice(-60), at: Date.now() });
  cur = nx.id;
  lsS(LK("cur"), cur);
  allKey = null;
  announce(nx, true);
  render(true);
  scrollTo(0, 0);
}
function jumpTo(id) {
  const st = rnd0();
  if (!st.b || id === st.b.id) return;
  flushNow();
  roundB = id;
  send("m:round", { b: id, seen: [...st.seen, st.b.id].filter((x) => x !== id).slice(-60), at: Date.now() });
  cur = id;
  lsS(LK("cur"), cur);
  const b = beers().find((x) => x.id === id);
  announce(b, true);
  render(true);
}
function bStat(b, P, st) {
  const n = P.filter((p) => done(b.id, p.id)).length,
    of = `${n}/${P.length}`;
  if (!tog()) return [n && n === P.length ? "ok" : "", P.length && n ? of : ""];
  if (st.b && b.id === st.b.id) return ["now", "läuft · " + of];
  if (st.seen.has(b.id)) return [n === P.length ? "ok" : "", n === P.length ? "✓ fertig" : of];
  return ["fut", ""];
}
function beerRows(P, B) {
  const T = tog(),
    st = rnd0(),
    fut = (x) => !T || !st.ok(x.id),
    fi = (B.find((x) => T && !st.ok(x.id)) || {}).id,
    nf = B.filter(fut).length;
  return B.map((b, i) => {
    const [c, l] = bStat(b, P, st),
      mv = fut(b) && nf > 1,
      up = mv && i > 0 && fut(B[i - 1]),
      dn = mv && i < B.length - 1;
    return `<div class="bl ${c}"><button class="blm" data-act="edit:${b.id}"><span class="th">${pic(b)}</span><span class="rkm"><b>#${b.nr} ${esc(bn(b))}</b><span class="lbl">${l}</span></span></button><div class="blo"><label class="camb" aria-label="Foto aufnehmen"><svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><input type="file" accept="image/*" capture="environment" data-photo="${b.id}" class="vh"></label>${mv ? `<button data-act="mv:${b.id}:-1" ${up ? "" : "disabled"} aria-label="nach oben">↑</button><button data-act="mv:${b.id}:1" ${dn ? "" : "disabled"} aria-label="nach unten">↓</button>` : ""}</div></div>`;
  }).join("");
}
function moveBeer(id, dir) {
  const B = beers(),
    i = B.findIndex((b) => b.id === id),
    j = i + dir;
  if (i < 0 || j < 0 || j >= B.length) return;
  const T = tog(),
    st = rnd0();
  if (T && (st.ok(id) || st.ok(B[j].id))) {
    toast("Probierte Biere und das laufende bleiben fest.");
    return;
  }
  const a = dir < 0 ? B[j - 1] : B[j],
    b = dir < 0 ? B[j] : B[j + 1],
    key = a && b ? (a.t + b.t) / 2 : dir < 0 ? B[j].t - 1000 : B[j].t + 1000;
  const o = ev("b:" + id);
  if (!o) return;
  send("b:" + id, { ...o, o: key });
}
function pickCur() {
  const B = beers();
  if (tog()) {
    const st = rnd0();
    if (!st.ok(cur)) cur = st.b ? st.b.id : "";
    return;
  }
  if (B.some((b) => b.id === cur)) return;
  const nx = B.find((b) => !done(b.id, me));
  cur = (nx || B[0] || {}).id || "";
}
const canEdit = (bid, st) => !tog() || (st && st.b && bid === st.b.id) || sets().edit === "open";
const reveal = (bid, P, st) =>
  sets().reveal !== false && P.length > 1 && (P.every((p) => done(bid, p.id)) || (tog() && st && st.seen.has(bid)));
