/* Bedienung (ein Klick-Handler über data-act) und Start */
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (!el || el.disabled) return;
  const [a, x, y] = el.dataset.act.split(":");
  if (a === "spClose") spClose();
  else if (a === "sp") {
    if (!me || !spLeft(me)) sendSP();
    else arm("sp", el, sendSP, "Nochmal tippen zum Senden");
  } else if (a === "spb") {
    const c = spCfg();
    send("m:sp", { ...c, base: Math.max(0, Math.min(5, c.base + +x)) });
    toast("Superprosts pro Person geändert");
  } else if (a === "spd") {
    const c = spCfg(),
      d = { ...c.d };
    d[x] = Math.max(-5, Math.min(5, (+d[x] || 0) + +y));
    send("m:sp", { ...c, d });
    const p = players().find((q) => q.id === x);
    toast(`${p ? p.name : "?"}: jetzt ${spLeft(x)} übrig`);
  } else if (a === "fin") {
    if (ev("m:show")) return;
    arm("fin", el, startShow, "Nochmal tippen – startet bei allen");
  } else if (a === "finClose") {
    finRun++;
    $("#fin").hidden = true;
    render(true);
  } else if (a === "tab") {
    flushNow();
    tabChosen = true;
    tab = x;
    lsS(LK("tab"), x);
    render(true);
    scrollTo(0, 0);
  } else if (a === "me") {
    me = x;
    lsS(LK("me"), x);
    cur = "";
    const p = players().find((q) => q.id === x);
    toast(`Du bist ${p ? p.name : "?"} – auf diesem Handy`);
    render(true);
  } else if (a === "go") {
    flushNow();
    cur = x;
    lsS(LK("cur"), x);
    render(true);
  } else if (a === "rate") rate(x, +y, el);
  else if (a === "step" && tog()) {
    flushNow();
    const B = beers(),
      st = rnd0(),
      i = B.findIndex((b) => b.id === cur),
      pv = B.slice(0, i)
        .reverse()
        .find((b) => st.ok(b.id));
    if (pv) {
      cur = pv.id;
      lsS(LK("cur"), cur);
    }
    render(true);
    scrollTo(0, 0);
  } else if (a === "nextRound") nextRound();
  else if (a === "mv") {
    moveBeer(x, +y);
    render(true);
  } else if (a === "forceNext") arm("fn", el, nextRound, "Sicher? Nochmal");
  else if (a === "lock") toast("Kommt noch – erst wenn alle so weit sind. Reihenfolge ändern: oben „Alle“.", 4000);
  else if (a === "pkJump") {
    arm(
      "pj" + x,
      el,
      () => {
        $("#pk").hidden = true;
        jumpTo(x);
      },
      "Nochmal tippen = alle wechseln zu diesem Bier",
    );
  } else if (a === "flow") {
    send("m:settings", { ...sets(), flow: x });
    toast(x === "free" ? "Frei: jeder in seinem Tempo" : "Gemeinsam: alle auf demselben Bier");
  } else if (a === "step") {
    flushNow();
    const B = beers(),
      i = B.findIndex((b) => b.id === cur) + +x;
    if (i >= B.length) {
      tab = "rank";
      lsS(LK("tab"), "rank");
    } else if (i >= 0) {
      cur = B[i].id;
      lsS(LK("cur"), cur);
    }
    render(true);
    scrollTo({ top: 0, behavior: RM ? "auto" : "smooth" });
  } else if (a === "newBeer") {
    tabChosen = true;
    openSheet("b");
  } else if (a === "edit") openSheet("b", x);
  else if (a === "editP") openSheet("p", x);
  else if (a === "closeSheet") closeSheet();
  else if (a === "noPhoto") {
    noPh = true;
    pendFile = null;
    setPick("");
  } else if (a === "sheetAlt") {
    if (editId) {
      const id = editId,
        m = sMode;
      closeSheet();
      if (m === "c") catHide(id, true);
      else hideItem(m + ":" + id, true);
      render(true);
    } else saveSheet(true);
  } else if (a === "unhide") {
    if (x === "c") catHide(y, false);
    else hideItem(x + ":" + y, false);
    render(true);
  } else if (a === "undo") {
    const f = undoFn;
    undoFn = null;
    $("#toast").hidden = true;
    if (f) {
      f();
      render(true);
    }
  } else if (a === "skip") {
    flushNow();
    const was = skipped(cur, me);
    myR(cur, (v) => {
      if (was) delete v.x[cur];
      else v.x[cur] = 1;
    });
    flushNow();
    if (!was) {
      const B = beers(),
        i = B.findIndex((b) => b.id === cur);
      toast(`#${B[i].nr} übersprungen`, 5000, "Rückgängig", () => {
        cur = B[i].id;
        myR(cur, (v) => {
          delete v.x[cur];
        });
        flushNow();
      });
      const nx = B.slice(i + 1).find((b) => !done(b.id, me)) || B.find((b) => !done(b.id, me));
      if (nx) cur = nx.id;
      else {
        tab = "rank";
      }
    }
    render(true);
    scrollTo(0, 0);
  } else if (a === "sug") {
    const [n, hh] = el.dataset.act.slice(4).split("|");
    $("#fN").value = n;
    $("#fH").value = hh || "";
  } else if (a === "sc") {
    statCat = x;
    render(true);
  } else if (a === "catEdit") {
    catEd = true;
    wD = {};
    CATS.forEach((c) => (wD[c[2]] = wRaw(c[2])));
    render(true);
  } else if (a === "catCancel") {
    catEd = false;
    wD = {};
    render(true);
  } else if (a === "wd") {
    wD[x] = Math.max(0, Math.min(100, (wD[x] ?? wRaw(x)) + +y));
    render(true);
  } else if (a === "catSave") {
    const c = catCfg(),
      w = { ...c.w };
    Object.keys(wD).forEach((k) => (w[k] = wD[k]));
    send("m:cats", { l: c.l, w });
    catEd = false;
    wD = {};
    toast("Gewichtung gespeichert");
  } else if (a === "editp") {
    send("m:settings", { ...sets(), edit: x });
    toast(x === "open" ? "Frühere Biere dürfen geändert werden" : "Frühere Biere gesperrt");
  } else if (a === "scale") {
    send("m:settings", { ...sets(), scale: +x });
    toast(`Wertung jetzt 1–${x} – bisherige werden umgerechnet`);
  } else if (a === "reveal") {
    send("m:settings", { ...sets(), reveal: x === "1" });
    toast(x === "1" ? "Nach jeder Runde siehst du alle Wertungen" : "Wertungen bleiben bis zum Schluss geheim");
  } else if (a === "reconn") {
    reconnect();
    toast("Verbinde neu …");
    setTimeout(() => render(true), 1500);
  } else if (a === "resync") {
    lastId = "";
    lsS(LK("lid"), "");
    reconnect();
    toast("Lade alles neu …");
    setTimeout(() => render(true), 2500);
  } else if (a === "addC") {
    if (cats(true).length >= 12) {
      toast("Maximal 12 Kategorien.");
      return;
    }
    openSheet("c");
  } else if (a === "editC") openSheet("c", x);
  else if (a === "eqW") {
    CATS.forEach((k) => (wD[k[2]] = 50));
    render(true);
  } else if (a === "pick") openPick();
  else if (a === "pkClose") $("#pk").hidden = true;
  else if (a === "pkGo" || a === "rateB") {
    flushNow();
    $("#pk").hidden = true;
    cur = x;
    lsS(LK("cur"), x);
    tab = "rate";
    tabChosen = true;
    lsS(LK("tab"), "rate");
    render(true);
    scrollTo(0, 0);
  } else if (a === "live") {
    send("m:settings", { ...sets(), live: x === "1" });
    toast(x === "1" ? "Zwischenstand sichtbar" : "Ergebnisse erst bei der Siegerehrung");
  } else if (a === "reset")
    arm("reset", el, () => {
      flushNow();
      location.hash = "bp-" + rnd(12);
    });
  else if (a === "share") shareIt("Komm an den Tisch – bewerte mit! 🍺", link());
  else if (a === "result") shareIt(resultText());
  else if (a === "copyRes") copyIt(resultText(), "Ergebnis kopiert – in die Gruppe einfügen");
  else if (a === "copyLink") copyIt(link(), "Link kopiert");
});
document.addEventListener("submit", (e) => {
  if (e.target.id === "addP") {
    e.preventDefault();
    tabChosen = true;
    const i = $("#pN");
    if (!i.value.trim()) return;
    const one = !/[,;]/.test(i.value),
      meOk = players().some((p) => p.id === me);
    const val = i.value;
    i.value = "";
    addPlayers(val, one && !meOk);
    render(true);
    $("#pN")?.focus();
  }
  if (e.target.id === "addB") {
    e.preventDefault();
    tabChosen = true;
    const i = $("#bN"),
      nm = i.value.trim().slice(0, 50);
    if (!nm) return;
    i.value = "";
    send("b:" + rnd(8), { name: nm, t: Date.now() });
    render(true);
    $("#bN")?.focus();
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id !== "note" || !me || !cur) return;
  const t = e.target.value.slice(0, 80);
  myR(cur, (v) => {
    if (t) v.n[cur] = t;
    else delete v.n[cur];
  });
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("#sp").hidden) {
    spClose();
    return;
  }
  if (e.key === "Escape") {
    if (!$("#sheet").hidden) closeSheet();
    else if (!$("#fin").hidden) {
      finRun++;
      $("#fin").hidden = true;
    }
  }
});
document.addEventListener("pointerdown", () => ac(), { once: true });
addEventListener("online", () => {
  if (out.size) flush();
});
showSeen = (ev("m:show") || {}).id || null;
roundB = (rnd0().b || {}).id || null;
render();
connect();
if (out.size) flush();
