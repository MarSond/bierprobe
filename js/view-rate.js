/* Ansicht „Bewerten“ */
function rateV() {
  const P = players(),
    B = beers();
  if (!B.length) return emptyV("Noch keine Biere", "Unter „Runde“ anlegen.", "tab:setup", "Zur Runde");
  const mp = P.find((p) => p.id === me);
  if (!mp) return emptyV("Wer bist du?", "Unter „Runde“ auf deinen Namen tippen.", "tab:setup", "Zur Runde");
  let h = `<div class="meline">Du bist ${dot(mp.c)} <b>${esc(mp.name)}</b><button class="linkbtn" data-act="tab:setup">wechseln</button></div>`;
  pickCur();
  const now = Date.now(),
    others = P.filter((p) => p.id !== me && E["r:" + p.id] && now - E["r:" + p.id].t < 20 * 60000).map((p) => ({
      p,
      b: B.find((b) => b.id === RV(p.id).at),
    }));
  if (others.length && !tog())
    h += `<p class="hint" data-k="oth" style="margin:-4px 0 12px">${others.map((x) => `<span style="white-space:nowrap">${dot(x.p.c)} ${esc(x.p.name)}${x.b ? ` bei #${x.b.nr}` : ""}</span>`).join(" · ")}</p>`;
  const b = B.find((x) => x.id === cur),
    r = rating(cur, me),
    s = sArr(r),
    sc = rScore(r),
    idx = B.indexOf(b),
    last = idx === B.length - 1,
    sk = skipped(cur, me),
    T = tog(),
    st = rnd0();
  h += `<div class="stripbar"><span class="lbl"><b>${T ? `Runde ${Math.min(st.seen.size + 1, B.length)} von ${B.length}` : "Frei wählen"}</b></span><button class="ed" data-act="pick"><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg>Alle</button></div><div class="strip">${B.map((x) => `<button data-act="${T && !st.ok(x.id) ? "lock" : "go"}:${x.id}" aria-current="${x.id === cur}" class="${T && !st.ok(x.id) ? "lock" : full(rating(x.id, me)) ? "done" : skipped(x.id, me) ? "skip" : ""}" aria-label="Bier ${x.nr}">${pic(x)}<span class="ok"></span><span class="n">#${x.nr}</span></button>`).join("")}</div>`;
  const ce = canEdit(cur, st),
    rv = reveal(cur, P, st),
    pick = (cid, v) => P.filter((p) => Math.round(nv(toObj((rating(cur, p.id) || {}).s), cid)) === v);
  h += `<div class="card rc ${ce ? "" : "ro"}"><div class="rh2"><button class="ph" data-act="edit:${b.id}" aria-label="Bier bearbeiten">${pic(b)}<span class="nr">#${b.nr}</span></button><div class="rmid"><h2 class="bname">${esc(bn(b))}</h2><button class="linkbtn" data-act="edit:${b.id}">${b.name ? "bearbeiten" : "Namen geben"}</button></div><div class="gbox">${GL((sc || 0) / SM())}<div class="score num">${f1(sc)}</div><span class="lbl">von ${SM()}</span></div></div>
  ${
    rv
      ? `<div class="rvsum" data-k="rv">${P.map((p) => {
          const x = rScore(rating(cur, p.id));
          return `<span class="rvp">${dot(p.c)}${esc(p.name)} <b>${skipped(cur, p.id) ? "–" : f1(x)}</b></span>`;
        }).join("")}<span class="rvp avg">Ø <b>${f1(avgOf(cur, P))}</b></span></div>`
      : ""
  }
  ${sk ? `<div class="skipbox" data-k="sk">Übersprungen.${ce ? ' <button class="linkbtn" data-act="skip">Doch bewerten</button>' : ""}</div>` : ""}
  ${CATS.map(
    (c, i) =>
      `<div class="crit" data-k="${c[2]}"><div class="ct"><span><b>${esc(c[0])}</b> <span class="lbl">${esc(c[1])}</span></span><span class="vw">${word(s[i])}</span></div><div class="caps ${rv ? "rv" : ""}">${Array.from(
        { length: SM() },
        (_, k) => k + 1,
      )
        .map(
          (v) =>
            `<button data-act="rate:${c[2]}:${v}" class="${v <= Math.round(s[i]) ? "on" : ""} ${v === Math.round(s[i]) ? "sel" : ""}" aria-pressed="${v === Math.round(s[i])}" aria-label="${esc(c[0])}: ${v} von 5" ${ce ? "" : "disabled"}>${capSvg(v)}${
              rv
                ? `<span class="cdots">${pick(c[2], v)
                    .map((p) => `<i style="background:${col(p.c)}"></i>`)
                    .join("")}</span>`
                : ""
            }</button>`,
        )
        .join("")}</div></div>`,
  ).join("")}
  ${ce ? `<label class="note" data-k="note"><span class="lbl">Dein Senf dazu</span><textarea id="note" maxlength="80" placeholder="Schmeckt nach …">${esc(r && r.note)}</textarea></label>` : r && r.note ? `<p class="hint">Dein Senf: „${esc(r.note)}“</p>` : ""}
  ${
    rv
      ? (() => {
          const n = P.filter((p) => p.id !== me && (rating(cur, p.id) || {}).note);
          return n.length
            ? `<ul class="tl" data-k="nl">${n.map((p) => `<li>${dot(p.c)} <b>${esc(p.name)}</b><q>${esc(rating(cur, p.id).note)}</q></li>`).join("")}</ul>`
            : "";
        })()
      : ""
  }
  ${T ? togNav(P, B, st, r) : `<div class="nav2"><button class="btn ghost" data-act="step:-1" ${idx === 0 ? "disabled" : ""} aria-label="Vorheriges Bier">‹</button><button class="btn amber big nx ${full(r) ? "pulse" : ""}" data-act="step:1">${last ? "Fertig – zum Ranking" : "Nächstes Bier ›"}</button></div>`}
  ${sk || full(r) || !ce ? "" : `<button class="linkbtn skipb" data-act="skip">Nicht probiert? Überspringen</button>`}</div>`;
  return h;
}
function togNav(P, B, st, r) {
  const hasPrev = B.slice(
      0,
      B.findIndex((x) => x.id === cur),
    ).some((x) => st.ok(x.id)),
    prev = `<button class="btn ghost" data-act="step:-1" ${hasPrev ? "" : "disabled"} aria-label="Vorheriges Bier">‹</button>`;
  if (cur !== st.b.id)
    return `<div class="nav2">${prev}<button class="btn amber big" data-act="go:${st.b.id}">Zur aktuellen Runde (#${st.b.nr}) ›</button></div>`;
  const all = P.every((p) => done(cur, p.id)),
    lastB = !B.some((x) => !st.seen.has(x.id) && x.id !== cur),
    mine = done(cur, me);
  return `<div class="waitbox" data-k="wb">${!all && mine ? `<button class="fnb" data-act="forceNext">Nicht warten ›</button>` : ""}<div class="wl">${P.map((p) => `<span class="wch ${done(cur, p.id) ? "ok" : ""}">${dot(p.c)} ${esc(p.name)}${done(cur, p.id) ? " ✓" : ""}</span>`).join("")}</div></div>
  <div class="nav2">${prev}<button class="btn amber big nx ${all ? "pulse" : ""}" data-act="nextRound" ${all ? "" : "disabled"}>${lastB ? "Alle durch – zum Ranking" : all ? "Nächstes Bier ›" : "Warten …"}</button></div>`;
}
function avgOf(bid, P) {
  const v = P.map((p) => rScore(rating(bid, p.id))).filter((x) => x != null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}
function myR(bid, fn) {
  const o = RV(me),
    v = { at: bid, m: { ...(o.m || {}) }, n: { ...(o.n || {}) }, x: { ...(o.x || {}) } };
  fn(v);
  let j = JSON.stringify(v);
  while (j.length > 3600) {
    const ks = Object.keys(v.n);
    if (!ks.length) break;
    const k = ks.sort((a, b) => v.n[b].length - v.n[a].length)[0];
    v.n[k] = v.n[k].slice(0, Math.floor(v.n[k].length / 2));
    if (!v.n[k]) delete v.n[k];
    j = JSON.stringify(v);
  }
  sendSoon("r:" + me, v);
}
function rate(i, val, el) {
  if (!me || !cur || !canEdit(cur, rnd0())) return;
  const was = full(rating(cur, me));
  myR(cur, (v) => {
    const o = { ...toObj(v.m[cur]) },
      S = SM(),
      old = +o._ === 10 ? 10 : 5;
    if (old !== S)
      Object.keys(o).forEach((k) => {
        if (k !== "_" && +o[k]) o[k] = Math.max(1, Math.round((+o[k] / old) * S));
      });
    o[i] = val;
    o._ = S;
    v.m[cur] = o;
  });
  const r = rating(cur, me),
    sc = rScore(r);
  if (!was && full(r))
    setTimeout(
      () =>
        toast(
          [
            "Prost! Abgehakt.",
            "Läuft. Nächstes Bier?",
            "Zack, bewertet. Senf dazu?",
            "Ein Kronkorken mehr fürs Protokoll.",
          ][(Math.random() * 4) | 0],
        ),
      250,
    );
  try {
    navigator.vibrate && navigator.vibrate(12);
  } catch (e) {}
  el.closest(".caps")
    .querySelectorAll("button")
    .forEach((b, j) => {
      b.classList.toggle("on", j < val);
      b.classList.toggle("sel", j === val - 1);
      b.classList.remove("pop");
      b.setAttribute("aria-pressed", j === val - 1);
    });
  void el.offsetWidth;
  el.classList.add("pop");
  el.closest(".crit").querySelector(".vw").textContent = word(val);
  const l = $(".rc .lvl");
  if (l) {
    l.style.transform = `translateY(${(170 * (1 - (sc || 0) / SM())).toFixed(1)}px)`;
    l.style.opacity = sc ? 1 : 0;
  }
  $(".rc .score").firstChild.textContent = f1(sc);
  $(".rc .nx").classList.toggle("pulse", full(r));
  if (tog() && was !== full(r)) {
    flushNow();
    setTimeout(() => render(), 400);
  }
  $(".strip [aria-current=true]")?.classList.toggle("done", full(r));
  head();
}
