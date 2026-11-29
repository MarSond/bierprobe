/* Ansicht „Runde“: Einladen, Tester, Biere, Einstellungen */
function setupV() {
  const P = players(),
    B = beers();
  let h = `<div class="card inv"><div class="qr" id="qr">${GL(0.6)}</div><div><h3>Alle an den Tisch</h3><div class="link">${esc(link())}</div><div class="quick" style="margin-top:0"><button class="btn amber" data-act="share">Teilen</button><button class="btn ghost" data-act="copyLink">Kopieren</button></div></div></div>`;
  h += `<h2 class="sec">Wer trinkt mit? <span class="lbl" style="font:500 14px Rubik,sans-serif">tipp auf dich</span></h2><form id="addP" class="row"><input type="text" id="pN" placeholder="Name – oder mehrere mit Komma" autocomplete="off" maxlength="80" enterkeyhint="send"><button class="btn amber">Dazu</button></form>`;
  h += `<div class="chips" style="margin-top:10px">${P.map((p) => `<span class="chipw ${p.id === me ? "me" : ""}"><button class="chip" data-act="me:${p.id}" aria-pressed="${p.id === me}">${dot(p.c)}${esc(p.name)}${p.id === me ? " <small>· du</small>" : ""}</button><button class="chipe" data-act="editP:${p.id}" aria-label="${esc(p.name)} bearbeiten">✎</button></span>`).join("")}</div>`;
  h += `<h2 class="sec">Die Biere</h2><form id="addB" class="row"><input type="text" id="bN" placeholder="Biername" autocomplete="off" maxlength="50" enterkeyhint="send"><button class="btn amber">Dazu</button></form>`;
  h += B.length ? `<div class="blist" style="margin-top:12px">${beerRows(P, B)}</div>` : "";
  if (P.length && B.length)
    h += `<button class="btn big" style="margin-top:18px" data-act="tab:rate">Los geht's – bewerten</button>`;
  const HP = players(true).filter((x) => x.hid),
    HB = beers(true).filter((x) => x.hid);
  const S0 = sets(),
    seg = (act, cur, opts) =>
      `<div class="seg">${opts.map(([v, l]) => `<button data-act="${act}:${v}" aria-pressed="${cur === v}">${l}</button>`).join("")}</div>`;
  h += `<h2 class="sec">Einstellungen</h2>
  <div class="card set">
  <div class="wrow"><b>Ablauf</b>${seg("flow", S0.flow === "free" ? "free" : "together", [
    ["together", "gemeinsam"],
    ["free", "frei"],
  ])}</div>
  <div class="wrow"><b>Kronkorken</b>${seg("scale", SM() === 10 ? "10" : "5", [
    ["5", "1–5"],
    ["10", "1–10"],
  ])}</div>
  <div class="wrow"><b>Frühere Biere</b>${seg("editp", S0.edit === "open" ? "open" : "lock", [
    ["lock", "sperren"],
    ["open", "ändern ok"],
  ])}</div>
  <div class="wrow"><b>Nach jeder Runde<br><span class="lbl">alle Wertungen zeigen</span></b>${seg(
    "reveal",
    S0.reveal === false ? "0" : "1",
    [
      ["1", "an"],
      ["0", "aus"],
    ],
  )}</div>
  <div class="wrow"><b>Ranking vorab<br><span class="lbl">sonst erst zur Ehrung</span></b>${seg(
    "live",
    S0.live === true ? "1" : "0",
    [
      ["1", "an"],
      ["0", "aus"],
    ],
  )}</div>
  </div>`;
  if (!catEd)
    h += `<div class="card" style="margin-top:10px"><div class="cardh"><h3>Kategorien</h3><button class="ed" data-act="catEdit">Ändern</button></div>
  ${CATS.map((c) => {
    const v = wRaw(c[2]);
    return `<div class="wv"><span>${esc(c[0])}</span><span class="bar"><i style="width:${v}%"></i></span><b>${v ? v + " %" : "aus"}</b></div>`;
  }).join("")}</div>`;
  else
    h += `<div class="card catEd" style="margin-top:10px"><div class="cardh"><h3>Kategorien ändern</h3></div>
  ${CATS.map((c) => {
    const v = wD[c[2]] ?? wRaw(c[2]);
    return `<div class="wrow"><button class="linkbtn wn" data-act="editC:${c[2]}">${esc(c[0])}</button><div class="ctr"><button data-act="wd:${c[2]}:-10" aria-label="weniger">−</button><span style="min-width:52px">${v ? v + " %" : "aus"}</span><button data-act="wd:${c[2]}:10" aria-label="mehr">+</button></div></div>`;
  }).join("")}
  <div class="quick" style="margin-top:12px"><button class="btn ghost" data-act="addC">+ Kategorie</button><button class="btn ghost" data-act="eqW">Alle gleich</button></div>
  <div class="quick" style="margin-top:8px"><button class="btn ghost" data-act="catCancel">Abbrechen</button><button class="btn amber" data-act="catSave">Speichern</button></div></div>`;
  const spc = spCfg();
  h += `<div class="card" style="margin-top:10px"><div class="cardh"><h3>Superprosts</h3><span class="lbl">übrig</span></div>
  <div class="wrow"><b>Pro Person</b><div class="ctr"><button data-act="spb:-1" aria-label="weniger">−</button><span>${spc.base}</span><button data-act="spb:1" aria-label="mehr">+</button></div></div>
  ${P.map((p) => `<div class="wrow"><span>${dot(p.c)} ${esc(p.name)} <span class="lbl">· ${spUsed(p.id)} benutzt</span></span><div class="ctr"><button data-act="spd:${p.id}:-1" aria-label="einen weg">−</button><span>${spLeft(p.id)}</span><button data-act="spd:${p.id}:1" aria-label="einen dazu">+</button></div></div>`).join("")}</div>`;
  const HC = cats(true).filter((c) => c[3]);
  if (HP.length || HB.length || HC.length)
    h += `<details class="opt" data-k="hid"><summary>Ausgeblendet (${HP.length + HB.length + HC.length}) – zurückholen</summary>${[...HB.map((x) => ["b", x.id, "#" + x.nr + " " + bn(x)]), ...HP.map((x) => ["p", x.id, x.name]), ...HC.map((c) => ["c", c[2], "Kategorie: " + c[0]])].map(([k, id, nm]) => `<div class="hidl"><span>${esc(nm)}</span><button class="btn ghost" style="min-height:44px" data-act="unhide:${k}:${id}">Zurückholen</button></div>`).join("")}</details>`;
  const ago = (t) =>
    !t
      ? "–"
      : Date.now() - t < 60000
        ? `vor ${Math.round((Date.now() - t) / 1000)} s`
        : `vor ${Math.round((Date.now() - t) / 60000)} min`;
  h += `<details class="opt" data-k="diag"><summary>Verbindung prüfen</summary><div class="diag">
  <div><span>Status</span><b>${{ live: "live", conn: "verbindet …", off: "offline", slow: "gebremst", quota: "Tageslimit erreicht" }[net] || net}</b></div>
  <div><span>Letztes Lebenszeichen</span><b>${ago(DG.lastEvt)}</b></div><div><span>Letzte Nachricht</span><b>${ago(DG.lastMsg)}</b></div>
  <div><span>Empfangen / gesendet</span><b>${DG.recv} / ${DG.sent}</b></div><div><span>Wartet auf Senden</span><b>${out.size + Object.keys(tm).length}</b></div>
  <div><span>Neu verbunden</span><b>${DG.reconn}×</b></div>${DG.n429 ? `<div><span>Gebremst (429)</span><b>${DG.n429}×</b></div>` : ""}
  ${DG.err ? `<div><span>Letzter Fehler</span><b>${esc(DG.err)} · ${ago(DG.errAt)}</b></div>` : ""}</div>
  <div class="quick" style="margin-top:10px"><button class="btn ghost" data-act="reconn">Neu verbinden</button><button class="btn ghost" data-act="resync">Alles neu laden</button></div></details>`;
  h += `<details class="opt" data-k="new"><summary>Neue Runde starten</summary><p class="hint">Neuer, leerer Link – nur auf diesem Handy. Die aktuelle Runde bleibt erhalten.</p><button class="btn ghost" style="margin-top:8px;width:100%" data-act="reset">Neue Runde mit neuem Link</button></details>`;
  return h;
}
