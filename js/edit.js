/* Bearbeiten: Biere, Fotos, Tester, Kategorien */
function loadImg(file) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file),
      im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = u;
  });
}
function thumb(im) {
  /* ganzes Bild, kein Ausschnitt – nur kleiner, damit es in eine Sync-Nachricht passt */
  const iw = im.naturalWidth,
    ih = im.naturalHeight;
  for (const [mx, q] of [
    [340, 0.55],
    [300, 0.5],
    [260, 0.46],
    [220, 0.42],
    [190, 0.38],
    [160, 0.34],
    [130, 0.3],
  ]) {
    const k = Math.min(1, mx / Math.max(iw, ih)),
      c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(iw * k));
    c.height = Math.max(1, Math.round(ih * k));
    const x = c.getContext("2d");
    x.fillStyle = "#fff";
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(im, 0, 0, c.width, c.height);
    const d = c.toDataURL("image/jpeg", q);
    if (d.length <= 3000 && d.startsWith("data:image/jpeg")) return d;
  }
  return "";
}
let sMode = "b",
  noPh = false;
function openSheet(mode, id) {
  sMode = mode;
  editId = id || null;
  pendFile = null;
  noPh = false;
  const isB = mode === "b",
    isC = mode === "c",
    o = id
      ? (isC ? cats(true).map((c) => ({ id: c[2], name: c[0], h: c[1] })) : isB ? beers(true) : players(true)).find(
          (x) => x.id === id,
        )
      : null;
  $("#sT").textContent = isC
    ? o
      ? "Kategorie"
      : "Neue Kategorie"
    : isB
      ? o
        ? `Bier #${o.nr}`
        : "Neues Bier"
      : "Tester";
  $("#sT").style.marginBottom = "0";
  $("#pickW").hidden = !isB;
  $("#hW").style.display = isC ? "block" : "none";
  const SUG = [
    ["Geruch", "Aroma in der Nase"],
    ["Abgang", "Nachgeschmack"],
    ["Süffigkeit", "trinkt sich weg?"],
    ["Bitterkeit", "Hopfen-Power"],
    ["Preis-Leistung", "was kostet der Spaß"],
  ].filter((x) => !cats(true).some((c) => c[0].toLowerCase() === x[0].toLowerCase()));
  $("#sugW").innerHTML =
    isC && !o
      ? SUG.map((x) => `<button type="button" class="chip" data-act="sug:${x[0]}|${x[1]}">${x[0]}</button>`).join("")
      : "";
  $("#nL").textContent = "Name";
  $("#fN").value = o ? o.name : "";
  $("#fN").placeholder = isB ? "z. B. Früh Kölsch" : isC ? "z. B. Geruch, Preis-Leistung" : "";
  $("#fH").value = (o && o.h) || "";
  $("#altB").textContent = o ? (isB ? "Aus der Runde nehmen" : "Ausblenden") : "+ Noch eins";
  $("#saveB").textContent = o ? "Speichern" : "Fertig";
  setPick(isB && o && imgSrc(o.img));
  $("#sheet").hidden = false;
  if (!o) setTimeout(() => $("#fN").focus(), 80);
}
function setPick(src) {
  $("#pickIn").innerHTML = src ? `<img src="${esc(src)}" alt="">` : "";
  $("#pickIn").hidden = !src;
  $("#noPh").hidden = !src;
}
function closeSheet() {
  $("#sheet").hidden = true;
  editId = null;
  pendFile = null;
}
["#f1", "#f2"].forEach((q) =>
  $(q).addEventListener("change", (e) => {
    const f = e.target.files[0];
    if (f) {
      pendFile = f;
      noPh = false;
      setPick(URL.createObjectURL(f));
    }
    e.target.value = "";
  }),
);
/* Foto direkt am Bier in der Liste (öffnet die Kamera) */
document.addEventListener("change", async (e) => {
  const id = e.target.dataset && e.target.dataset.photo;
  if (!id) return;
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  try {
    const img = thumb(await loadImg(f));
    if (img) {
      send("i:" + id, { img });
      toast("Foto drin!");
    } else toast("Foto ging nicht.");
  } catch (x) {
    toast("Foto ging nicht.");
  }
  render(true);
});
async function saveSheet(again) {
  if (saving) return;
  saving = true;
  const nm = $("#fN").value.trim();
  try {
    if (sMode === "p") {
      const o = ev("p:" + editId);
      if (o && nm && nm !== o.name) send("p:" + editId, { ...o, name: nm.slice(0, 40) });
    } else if (sMode === "c") {
      const hint = $("#fH").value.trim().slice(0, 50),
        c = catCfg(),
        l = c.l.map((x) => ({ ...x })),
        w = { ...c.w };
      if (editId) {
        const k = l.find((x) => x.id === editId);
        if (k && nm) {
          k.n = nm.slice(0, 30);
          k.h = hint;
          send("m:cats", { l, w });
        }
      } else if (nm) {
        const id = "c" + rnd(5);
        CATS.forEach((k) => (w[k[2]] = wRaw(k[2])));
        w[id] = 50;
        l.push({ id, n: nm.slice(0, 30), h: hint });
        send("m:cats", { l, w });
        toast(`„${nm}“ ist neu`);
        if (again) {
          saving = false;
          openSheet("c");
          render(true);
          return;
        }
      }
    } else {
      if (!editId && !nm && !pendFile) {
        closeSheet();
        render(true);
        return;
      }
      const id = editId || rnd(8),
        o = ev("b:" + id);
      const v = { ...(o || { t: Date.now() }), name: nm.slice(0, 50) };
      delete v.nr;
      if (pendFile || noPh) delete v.img;
      if (!o || JSON.stringify(v) !== JSON.stringify(o)) send("b:" + id, v);
      if (pendFile) {
        try {
          const img = thumb(await loadImg(pendFile));
          if (img) send("i:" + id, { img });
          else toast("Foto ging nicht – probiert ein anderes.");
        } catch (err) {
          toast("Foto ging nicht – probiert ein anderes.");
        }
      } else if (noPh) send("i:" + id, { img: "" });
      if (again) {
        saving = false;
        openSheet("b");
        toast("Drin! Nächstes Bier …");
        render(true);
        return;
      }
    }
  } finally {
    saving = false;
  }
  closeSheet();
  render(true);
}
$("#bf").addEventListener("submit", (e) => {
  e.preventDefault();
  saveSheet(false);
});
function hideItem(k, hid) {
  const o = ev(k);
  if (!o) return;
  send(k, { ...o, hid });
  if (hid) {
    const nm = k[0] === "b" ? bn(beers(true).find((b) => "b:" + b.id === k) || { nr: "?" }) : o.name;
    toast(`„${nm}“ ausgeblendet`, 6000, "Rückgängig", () => hideItem(k, false));
  } else toast("Wieder da!");
}
function addPlayers(txt, self) {
  let n = players().length,
    first = "";
  for (const nm of [
    ...new Set(
      txt
        .split(/[,;\n]+/)
        .map((s) => s.trim().slice(0, 40))
        .filter(Boolean),
    ),
  ]) {
    const ex = players(true).find((p) => p.name.toLowerCase() === nm.toLowerCase());
    if (ex) {
      if (ex.hid) hideItem("p:" + ex.id, false);
      first = first || ex.id;
      continue;
    }
    const id = rnd(8);
    first = first || id;
    n++;
    send("p:" + id, { name: nm, c: COLORS[players(true).length % COLORS.length], t: Date.now() + n });
  }
  if (self && first) {
    me = first;
    lsS(LK("me"), me);
    cur = "";
    toast("Du bist jetzt dabei – los geht's unter „Bewerten“.");
  }
}

function catHide(id, hid) {
  const c = catCfg();
  if (hid && CATS.length <= 1) {
    toast("Eine Kategorie muss bleiben.");
    return;
  }
  const l = c.l.map((x) => (x.id === id ? { ...x, x: hid } : x));
  send("m:cats", { l, w: c.w });
  const k = l.find((x) => x.id === id);
  if (hid) toast(`„${k ? k.n : "?"}“ ausgeblendet – Wertungen bleiben`, 6000, "Rückgängig", () => catHide(id, false));
  else toast("Kategorie wieder da!");
}
function openPick() {
  const B = beers();
  $("#pkL").innerHTML = B.map((b) => {
    const r = rating(b.id, me),
      sc = rScore(r),
      st = skipped(b.id, me)
        ? "übersprungen"
        : sc == null
          ? "offen"
          : full(r)
            ? `deine ${f1(sc)}`
            : `angefangen · ${f1(sc)}`;
    const T = tog(),
      st0 = rnd0(),
      fut = T && !st0.ok(b.id),
      st2 = fut
        ? "kommt noch · antippen = als Nächstes"
        : T && st0.b && b.id === st0.b.id
          ? "aktuelle Runde · " + st
          : st;
    return `<button class="pkr ${fut ? "fut" : ""}" data-act="${fut ? "pkJump" : "pkGo"}:${b.id}" aria-current="${b.id === cur}"><span class="th">${pic(b)}</span><span class="rkm"><b>#${b.nr} ${esc(bn(b))}</b><span class="lbl">${st2}</span></span><span class="num">${sc == null ? "" : f1(sc)}</span></button>`;
  }).join("");
  $("#pk").hidden = false;
}
