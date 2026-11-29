/* Kopfzeile und Neuzeichnen */
function head() {
  const P = players(),
    B = beers();
  let dn = 0;
  for (const b of B) for (const p of P) if (done(b.id, p.id)) dn++;
  const wait = out.size + Object.keys(tm).length;
  const st = {
    live: ["", "Live"],
    conn: ["", "Verbinde …"],
    off: ["warn", "Offline – wird nachgeschickt"],
    slow: ["warn", "Kurz gebremst …"],
    quota: ["warn", "Sync-Tageslimit erreicht"],
  }[net] || ["", ""];
  if (tog() && me && P.length && B.length) {
    const st = rnd0();
    if (st.b && P.every((p) => done(st.b.id, p.id)) && allKey !== st.b.id) {
      if (allKey !== null || Date.now() - st.at < 600000) {
        toast(`Alle haben #${st.b.nr} bewertet – weiter geht's!`, 3500);
        ding();
      }
      allKey = st.b.id;
    } else if (st.b && !P.every((p) => done(st.b.id, p.id)) && allKey === null) allKey = "";
  }
  const sb = $("#spb"),
    left = spLeft(me);
  sb.classList.toggle("empty", !me || !left);
  if (!sb.classList.contains("armed")) $("#spn").textContent = me ? left : "?";
  $("#sub").innerHTML =
    `<span class="pill">${B.length} ${B.length === 1 ? "Bier" : "Biere"}</span><span class="pill">${P.length} Tester</span>${B.length && P.length ? `<span class="pill">${dn}/${B.length * P.length} durch</span>` : ""}<span class="pill ${st[0]}"><i></i>${st[1]}${wait && net === "live" ? " · sendet …" : ""}</span>`;
}
let lastTab = null;
function render(force) {
  CATS = cats();
  head();
  if (!tabChosen) tab = players().length && beers().length ? "rate" : "setup";
  document
    .querySelectorAll(".tabs button")
    .forEach((b) => b.setAttribute("aria-current", b.dataset.act === "tab:" + tab));
  const sl = $(".strip")?.scrollLeft,
    y = scrollY,
    html = tab === "rate" ? rateV() : tab === "rank" ? rankV() : setupV();
  if (lastTab !== tab) {
    main.innerHTML = html;
    lastTab = tab;
  } else {
    const t = document.createElement("main");
    t.innerHTML = html;
    morph(main, t);
  }
  if (Math.abs(scrollY - y) > 1) scrollTo(0, y);
  /* Leiste nur waagerecht mitführen – die Seite selbst springt nie */
  const st = $(".strip");
  if (st) {
    if (sl != null) st.scrollLeft = sl;
    const cb = st.querySelector("[aria-current=true]");
    if (cb && cur !== stripCur) {
      stripCur = cur;
      st.scrollLeft = cb.offsetLeft - st.clientWidth / 2 + cb.offsetWidth / 2;
    }
  }
  drawQR();
}
function drawQR() {
  const q = $("#qr");
  if (!q || q.dataset.done) return;
  try {
    if (typeof qrcode !== "function") return;
    const r = qrcode(0, "M");
    r.addData(link());
    r.make();
    q.innerHTML = `<img alt="QR-Code zum Mitmachen" src="${r.createDataURL(8, 0)}">`;
    q.dataset.done = 1;
  } catch (e) {}
}
$("#qrlib").addEventListener("load", drawQR);
